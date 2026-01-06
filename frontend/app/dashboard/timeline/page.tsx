"use client"

import { useState, useEffect, Suspense, useRef } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { AlertCircle, Calendar, GanttChart } from "lucide-react"
import { motion } from "framer-motion"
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
    const [viewMode, setViewMode] = useState<"gantt" | "calendar">("calendar")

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
        <div className="min-h-screen bg-black relative overflow-hidden selection:bg-cyan-500/30">
            {/* Background Elements */}
            <div className="absolute inset-0 z-0 pointer-events-none">
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-cyan-500/10 blur-[120px] rounded-full opacity-50" />
                <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-500/5 blur-[100px] rounded-full opacity-30" />
            </div>

            <div className="relative z-10 w-full max-w-none px-4 sm:px-6 lg:px-8 py-12">
                {/* Header Section */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    className="relative mb-8"
                >
                    <div className="w-full bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-3 flex flex-col lg:flex-row items-center justify-between gap-4">
                        {/* Left: Icon + Description */}
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="relative flex-shrink-0">
                                <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center border border-cyan-500/30">
                                    <svg className="w-5 h-5 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                </div>
                                <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-cyan-500 rounded-full animate-pulse" />
                            </div>
                            <p className="text-zinc-400 text-sm font-medium hidden lg:block">
                                Track application periods, proposal deadlines, and coding phases
                            </p>
                        </div>

                        <div className="flex items-center gap-3 flex-shrink-0">

                            {/* Program Filter */}
                            <div className="flex items-center gap-2">

                                <div className="flex gap-2">
                                    <button
                                        onClick={() => handleProgramFilter("all")}
                                        className={`px-6 py-2 rounded-full text-sm font-medium transition-all duration-300 border ${selectedProgram === "all"
                                            ? "bg-cyan-500/10 border-cyan-500 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.15)]"
                                            : "bg-zinc-900/50 border-white/5 text-zinc-500 hover:text-zinc-300 hover:border-white/10"
                                            }`}
                                    >
                                        ALL
                                    </button>
                                    {(["GSoC", "LFX", "SoB", "ESoC"] as const).map((program) => (
                                        <button
                                            key={program}
                                            onClick={() => handleProgramFilter(program)}
                                            className={`px-6 py-2 rounded-full text-sm font-medium transition-all duration-300 border ${selectedProgram === program
                                                ? "bg-cyan-500/10 border-cyan-500 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.15)]"
                                                : "bg-zinc-900/50 border-white/5 text-zinc-500 hover:text-zinc-300 hover:border-white/10"
                                                }`}
                                        >
                                            {program}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Divider */}
                            <div className="hidden lg:block w-px h-8 bg-gradient-to-b from-transparent via-white/20 to-transparent" />

                            {/* View Switcher */}
                            <div className="flex items-center gap-2">

                                <div className="relative inline-flex bg-white/5 border border-white/5 p-1 rounded-lg">
                                    <div className="flex gap-1">
                                        {(["gantt", "calendar"] as const).map((mode) => (
                                            <button
                                                key={mode}
                                                onClick={() => setViewMode(mode)}
                                                className={`relative p-2 rounded-md transition-all duration-300 ${viewMode === mode
                                                    ? "bg-cyan-500 text-black shadow-lg shadow-cyan-500/20"
                                                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                                                    }`}
                                                title={mode === "gantt" ? "Timeline View" : "Calendar View"}
                                            >
                                                {mode === "gantt" ? (
                                                    <GanttChart className="w-5 h-5" />
                                                ) : (
                                                    <Calendar className="w-5 h-5" />
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-5 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-400 max-w-2xl mx-auto backdrop-blur-sm shadow-lg mb-8"
                    >
                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                        <p className="text-sm md:text-base">{error}</p>
                    </motion.div>
                )}

                {loading ? (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex flex-col items-center justify-center py-32"
                    >
                        <div className="w-16 h-16 border-4 border-white/10 border-t-cyan-500 rounded-full animate-spin mb-4 shadow-lg shadow-cyan-500/20" />
                        <p className="text-white/60 text-lg font-medium">Loading timelines...</p>
                    </motion.div>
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
