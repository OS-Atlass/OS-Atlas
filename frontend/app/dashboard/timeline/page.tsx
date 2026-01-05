"use client"

import { useState, useEffect, Suspense, useRef } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { AlertCircle } from "lucide-react"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { fetchTimelines, ProgramTimeline } from "@/lib/api"

import { CalendarView } from "@/components/timeline/CalendarView"
import { GanttView } from "@/components/timeline/GanttView"

// Cache for timeline data
let allTimelinesCache: {
  timelines: ProgramTimeline[]
  timestamp: number
} | null = null

let isPreFetchingTimelines = false
let preFetchTimelinesPromise: Promise<void> | null = null

const TIMELINE_CACHE_DURATION = 30 * 60 * 1000 // 30 minutes
const TIMELINE_CACHE_KEY = "timelines_cache_v2"

// Load timeline cache from localStorage
const loadTimelineCacheFromStorage = (): void => {
  if (typeof window === "undefined") return

  try {
    const stored = localStorage.getItem(TIMELINE_CACHE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as {
        timelines: ProgramTimeline[]
        timestamp: number
      }
      const now = Date.now()

      // Only load if still valid
      if (now - parsed.timestamp < TIMELINE_CACHE_DURATION) {
        allTimelinesCache = parsed
      }
    }
  } catch (error) {
    console.error("Failed to load timeline cache from localStorage:", error)
  }
}

// Save timeline cache to localStorage
const saveTimelineCacheToStorage = (): void => {
  if (typeof window === "undefined" || !allTimelinesCache) return

  try {
    localStorage.setItem(TIMELINE_CACHE_KEY, JSON.stringify(allTimelinesCache))
  } catch (error) {
    console.error("Failed to save timeline cache to localStorage:", error)
  }
}

// Pre-fetch all timelines
const preFetchAllTimelines = async (): Promise<void> => {
  // If already fetching, wait for it
  if (preFetchTimelinesPromise) {
    return preFetchTimelinesPromise
  }

  // If cache is still valid, don't fetch
  if (allTimelinesCache) {
    const cacheAge = Date.now() - allTimelinesCache.timestamp
    if (cacheAge < TIMELINE_CACHE_DURATION) {
      return Promise.resolve()
    }
  }

  // If already fetching, return the promise
  if (isPreFetchingTimelines) {
    return preFetchTimelinesPromise || Promise.resolve()
  }

  isPreFetchingTimelines = true
  preFetchTimelinesPromise = (async () => {
    try {
      console.log("Pre-fetching all timelines...")
      const response = await fetchTimelines() // Fetch all timelines without filters

      allTimelinesCache = {
        timelines: response.timelines || [],
        timestamp: Date.now(),
      }

      saveTimelineCacheToStorage()
      console.log(
        "✅ Pre-fetched all timelines:",
        response.timelines?.length || 0
      )
    } catch (error) {
      console.error("Failed to pre-fetch timelines:", error)
    } finally {
      isPreFetchingTimelines = false
      preFetchTimelinesPromise = null
    }
  })()

  return preFetchTimelinesPromise
}

// Initialize cache from localStorage
if (typeof window !== "undefined") {
  loadTimelineCacheFromStorage()
}

function TimelinePageContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [timelines, setTimelines] = useState<ProgramTimeline[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<"gantt" | "calendar">("gantt")

  const selectedProgram = searchParams.get("program") || "all"
  const handledSynchronouslyRef = useRef(false)

  const handleProgramFilter = (program: string) => {
    // IMMEDIATELY filter from cache if available - INSTANT display
    if (allTimelinesCache) {
      let filtered: ProgramTimeline[] = []

      if (program === "all") {
        filtered = allTimelinesCache.timelines
      } else {
        filtered = allTimelinesCache.timelines.filter(
          (timeline) => timeline.program === program
        )
      }

      // Update state immediately - synchronous, no delay
      setTimelines(filtered)
      setLoading(false)
      handledSynchronouslyRef.current = true

      // Refresh in background if cache is stale
      const cacheAge = Date.now() - allTimelinesCache.timestamp
      if (cacheAge > TIMELINE_CACHE_DURATION) {
        preFetchAllTimelines().catch(console.error)
      }

      // Reset flag after a tick
      setTimeout(() => {
        handledSynchronouslyRef.current = false
      }, 0)
    }

    const params = new URLSearchParams(searchParams.toString())
    if (program === "all") {
      params.delete("program")
    } else {
      params.set("program", program)
    }
    router.push(`?${params.toString()}`)
  }

  // Pre-fetch all timelines on mount
  useEffect(() => {
    preFetchAllTimelines().catch(console.error)
  }, [])

  useEffect(() => {
    // Skip if we already handled it synchronously in handleProgramFilter
    if (handledSynchronouslyRef.current) {
      return
    }

    const loadTimelines = async () => {
      try {
        // Check cache first - show instantly if available
        if (allTimelinesCache) {
          const yearParam = searchParams.get("year")
          const programParam = searchParams.get("program") || "all"

          let filtered = allTimelinesCache.timelines

          if (programParam !== "all") {
            filtered = filtered.filter(
              (timeline) => timeline.program === programParam
            )
          }

          if (yearParam) {
            const year = parseInt(yearParam)
            if (!isNaN(year)) {
              filtered = filtered.filter((timeline) => timeline.year === year)
            }
          }

          // Show cached data instantly - no loading
          setTimelines(filtered)
          setLoading(false)
          setError(null)

          // Refresh in background if cache is stale
          const cacheAge = Date.now() - allTimelinesCache.timestamp
          if (cacheAge > TIMELINE_CACHE_DURATION) {
            preFetchAllTimelines().catch(console.error)
          }

          return // Exit early - data shown from cache
        }

        // If no cache, fetch from API
        setLoading(true)
        setError(null)
        const yearParam = searchParams.get("year") // Still allow manual year override
        const programParam = searchParams.get("program")

        // We fetch ALL timelines to determine the "latest" locally if no year is strict
        const data = await fetchTimelines({})
        let allFetchedTimelines = data.timelines || []

        // If year param is present, strictly filter by it
        if (yearParam) {
          const year = parseInt(yearParam)
          if (!isNaN(year)) {
            allFetchedTimelines = allFetchedTimelines.filter(t => t.year === year)
          }
        }

        // If program param is present
        if (programParam && ["GSoC", "LFX", "SoB", "ESoC"].includes(programParam)) {
          allFetchedTimelines = allFetchedTimelines.filter(t => t.program === programParam)
        }

        setTimelines(allFetchedTimelines)

        // Update cache with all timelines (for future instant filtering)
        if (!allTimelinesCache) {
          const allData = await fetchTimelines() // Fetch all without filters
          allTimelinesCache = {
            timelines: allData.timelines || [],
            timestamp: Date.now(),
          }
          saveTimelineCacheToStorage()
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load timelines"
        )
        setTimelines([])
      } finally {
        setLoading(false)
      }
    }

    loadTimelines()
  }, [searchParams])

  return (
    <div className="min-h-screen bg-black p-4 md:p-6 lg:p-8 font-sans text-white selection:bg-cyan-500/30 overflow-x-hidden">
      <div className="max-w-[1800px] mx-auto space-y-6 md:space-y-8">
        {/* Header Section */}
        <div className="relative mb-8 md:mb-12">
          <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 md:gap-6">
            <div className="flex-1 flex items-start gap-4">
              <SidebarTrigger className="mt-1 text-zinc-400 hover:text-white transition-colors" />
              <div>
                <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-3">
                  <span className="bg-gradient-to-r from-white via-cyan-500 to-white bg-clip-text text-transparent">
                    Program Timeline
                  </span>
                </h1>
                <p className="text-white/70 text-sm md:text-base max-w-2xl leading-relaxed">
                  Track application periods, proposal deadlines, and coding phases
                  for all mentorship programs in one place.
                </p>
              </div>
            </div>

            {/* View Switcher */}
            <div className="flex items-center gap-1 bg-black/40 backdrop-blur-xl p-1 rounded-xl border border-cyan-500/20 shadow-lg shadow-cyan-500/10">
              <button
                onClick={() => setViewMode("gantt")}
                className={`px-4 md:px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${viewMode === "gantt"
                  ? "bg-cyan-600 text-white border border-cyan-500/50 shadow-md shadow-cyan-600/20"
                  : "text-white/50 hover:text-white/70 hover:bg-white/5 hover:scale-105 active:scale-95"
                  }`}
              >
                Timeline View
              </button>
              <button
                onClick={() => setViewMode("calendar")}
                className={`px-4 md:px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${viewMode === "calendar"
                  ? "bg-cyan-600 text-white border border-cyan-500/50 shadow-md shadow-cyan-600/20"
                  : "text-white/50 hover:text-white/70 hover:bg-white/5 hover:scale-105 active:scale-95"
                  }`}
              >
                Calendar View
              </button>
            </div>
          </div>
        </div>

        {/* Program Filter */}
        <div className="bg-black/40 backdrop-blur-sm rounded-xl border border-cyan-500/30 p-4 md:p-5 shadow-lg shadow-cyan-500/10">
          <div className="flex flex-wrap items-center gap-4 md:gap-5">
            <div className="flex items-center gap-3">
              <div className="w-0.5 h-7 bg-gradient-to-b from-cyan-500 via-cyan-300 to-cyan-500 rounded-full shadow-[0_0_8px_rgba(6,182,212,0.5)]"></div>
              <span className="text-white/80 text-sm md:text-base font-semibold tracking-wide">
                Filter by Program:
              </span>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                onClick={() => handleProgramFilter("all")}
                className={`px-4 md:px-5 py-2 md:py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${selectedProgram === "all"
                  ? "bg-cyan-600 text-white shadow-lg shadow-cyan-600/30 border border-cyan-500/40 scale-105"
                  : "bg-black/40 backdrop-blur-sm text-white/60 border border-white/20 hover:text-white hover:border-white/40 hover:bg-white/5 hover:scale-105 active:scale-95"
                  }`}
              >
                All Programs
              </button>
              {(["GSoC", "LFX", "SoB", "ESoC"] as const).map((program) => (
                <button
                  key={program}
                  onClick={() => handleProgramFilter(program)}
                  className={`px-4 md:px-5 py-2 md:py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${selectedProgram === program
                    ? "bg-cyan-600 text-white shadow-lg shadow-cyan-600/30 border border-cyan-500/40 scale-105"
                    : "bg-black/40 backdrop-blur-sm text-white/60 border border-white/20 hover:text-white hover:border-white/40 hover:bg-white/5 hover:scale-105 active:scale-95"
                    }`}
                >
                  {program}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <div className="p-4 md:p-5 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-400 animate-in fade-in slide-in-from-top-2 max-w-2xl mx-auto backdrop-blur-sm shadow-lg">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p className="text-sm md:text-base">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 md:py-32">
            <div className="w-12 h-12 border-2 border-white/20 border-t-cyan-500 rounded-full animate-spin mb-4 shadow-lg shadow-cyan-500/20" />
            <p className="text-white/60 text-sm md:text-base font-medium">
              Loading timelines...
            </p>
          </div>
        ) : viewMode === "calendar" ? (
          <CalendarView timelines={timelines} />
        ) : (
          <GanttView timelines={timelines} />
        )}
      </div>
    </div>
  )
}

export default function TimelinePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-black flex items-center justify-center">
          <div className="w-12 h-12 border-2 border-white/20 border-t-white/40 rounded-full animate-spin" />
        </div>
      }
    >
      <TimelinePageContent />
    </Suspense>
  )
}
