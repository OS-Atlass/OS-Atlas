"use client"

import { useState, useEffect, useRef, useMemo, useCallback } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import {
  TrendingUp,
  BarChart3,
  Code,
  Download,
  PieChart as PieChartIcon,
  Activity,
  ChevronDown,
  Search,
  X,
  Sparkles,
  Info,
} from "lucide-react"
import { CompassLoader } from "@/components/ui/compass-loader"
import { motion } from "framer-motion"
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts"
import { TreemapChart } from "@/components/statistics/TreemapChart"
import { fetchStatistics, StatisticsResponse } from "@/lib/api"
import {
  prefetchStatistics as utilPrefetchStatistics,
  loadStatisticsCache,
} from "@/lib/statisticsPrefetch"

// Cache for statistics data
let allStatisticsCache: {
  stats: StatisticsResponse
  timestamp: number
} | null = null

let isPreFetchingStats = false
let preFetchStatsPromise: Promise<void> | null = null

const STATS_CACHE_DURATION = 30 * 60 * 1000 // 30 minutes
const STATS_CACHE_KEY = "statistics_cache"

// Load statistics cache from localStorage
const loadStatsCacheFromStorage = (): void => {
  if (typeof window === "undefined") return

  try {
    const stored = localStorage.getItem(STATS_CACHE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as {
        stats: StatisticsResponse
        timestamp: number
      }
      const now = Date.now()

      // Only load if still valid
      if (now - parsed.timestamp < STATS_CACHE_DURATION) {
        allStatisticsCache = parsed
      }
    }
  } catch (error) {
    console.error("Failed to load statistics cache from localStorage:", error)
  }
}

// Save statistics cache to localStorage
const saveStatsCacheToStorage = (): void => {
  if (typeof window === "undefined" || !allStatisticsCache) return

  try {
    localStorage.setItem(STATS_CACHE_KEY, JSON.stringify(allStatisticsCache))
  } catch (error) {
    console.error("Failed to save statistics cache to localStorage:", error)
  }
}

// Pre-fetch all statistics (no filters)
const preFetchAllStatistics = async (): Promise<void> => {
  // If already fetching, wait for it
  if (preFetchStatsPromise) {
    return preFetchStatsPromise
  }

  // If cache is still valid, don't fetch
  if (allStatisticsCache) {
    const cacheAge = Date.now() - allStatisticsCache.timestamp
    if (cacheAge < STATS_CACHE_DURATION) {
      return Promise.resolve()
    }
  }

  // If already fetching, return the promise
  if (isPreFetchingStats) {
    return preFetchStatsPromise || Promise.resolve()
  }

  isPreFetchingStats = true
  preFetchStatsPromise = (async () => {
    try {
      console.log("Pre-fetching all statistics...")
      const response = await fetchStatistics({ limit: 10000 }) // Fetch all without filters

      allStatisticsCache = {
        stats: response,
        timestamp: Date.now(),
      }

      saveStatsCacheToStorage()
      console.log("✅ Pre-fetched all statistics")
    } catch (error) {
      console.error("Failed to pre-fetch statistics:", error)
    } finally {
      isPreFetchingStats = false
      preFetchStatsPromise = null
    }
  })()

  return preFetchStatsPromise
}

// Filter statistics client-side
const filterStatistics = (
  stats: StatisticsResponse,
  program?: string,
  year?: number | null,
  technology?: string
): StatisticsResponse => {
  const filtered = { ...stats }

  // Filter by program
  if (program) {
    filtered.programParticipationByYear =
      filtered.programParticipationByYear.map((item) => ({
        ...item,
        programs: {
          GSoC: program === "GSoC" ? item.programs.GSoC : 0,
          LFX: program === "LFX" ? item.programs.LFX : 0,
          SoB: program === "SoB" ? item.programs.SoB : 0,
          ESoC: program === "ESoC" ? item.programs.ESoC : 0,
        },
      }))

    filtered.mostActiveOrganizations = filtered.mostActiveOrganizations.filter(
      (org) => org.programs.includes(program)
    )
  }

  // Filter by year
  if (year) {
    filtered.programParticipationByYear =
      filtered.programParticipationByYear.filter((item) => item.year === year)
  }

  // Filter by technology
  if (technology && technology.trim()) {
    const techLower = technology.toLowerCase().trim()
    filtered.popularTechnologies = filtered.popularTechnologies.filter((item) =>
      item.technology.toLowerCase().includes(techLower)
    )
  }

  return filtered
}

// Initialize cache from localStorage
if (typeof window !== "undefined") {
  loadStatsCacheFromStorage()
}

// Vibrant theme colors matching Analytics page (kept for future use)
// const THEME = {
//   primary: "#b026ff", // Neon Purple
//   secondary: "#26efff", // Neon Cyan
//   success: "#22c55e", // Emerald
//   danger: "#ef4444", // Red
//   warning: "#f59e0b", // Amber
//   info: "#3b82f6", // Blue
//   dark: "#0A0416", // Background
//   card: "#1A1528", // Card BG
//   text: "#ffffff",
//   muted: "rgba(255,255,255,0.4)",
// }

// Chart color palette
const CHART_COLORS = {
  gsoc: "#4285F4", // Google Blue
  lfx: "#00A3E0", // LFX Blue
  sob: "#F7931A", // Bitcoin Orange
  esoc: "#8B5CF6", // Purple
  total: "#00b9da", // Cyan
  gradient: {
    start: "#00b9da",
    end: "#005f70",
  },
}

// Technology colors for multi-line chart
const TECH_COLORS = [
  "#00b9da",
  "#22c55e",
  "#f59e0b",
  "#ef4444",
  "#ec4899",
  "#8b5cf6",
  "#6366f1",
  "#3b82f6",
  "#06b6d4",
  "#14b8a6",
]

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
}

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      type: "spring" as const,
      stiffness: 100,
      damping: 10,
    },
  },
}

import { useAuth } from "@/contexts/AuthContext"
import { hasFeatureAccess } from "@/lib/featureAccess"
import { FeatureLocked } from "@/components/shared/FeatureLocked"

export default function StatisticsPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()

  if (!authLoading && !hasFeatureAccess(user, "statistics")) {
    return (
      <div className="pt-20 px-6">
        <FeatureLocked featureName="Statistics" />
      </div>
    )
  }

  // Get initial state from URL params
  const [selectedProgram, setSelectedProgram] = useState<string>(
    searchParams.get("program") || ""
  )
  const [selectedYear, setSelectedYear] = useState<number | null>(
    searchParams.get("year") ? parseInt(searchParams.get("year")!) : null
  )
  const [selectedTechnology, setSelectedTechnology] = useState<string>(
    searchParams.get("tech") || ""
  )
  const [chartType, setChartType] = useState<"line" | "area">("area")
  const [techChartType, setTechChartType] = useState<"pie" | "treemap">("pie")
  const [drillDownTech, setDrillDownTech] = useState<string | null>(null)

  const [stats, setStats] = useState<StatisticsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null)
  const handledSynchronouslyRef = useRef(false)

  // Update URL params when filters change
  const updateURLParams = useCallback(
    (updates: { program?: string; year?: number | null; tech?: string }) => {
      const params = new URLSearchParams()
      if (updates.program) params.set("program", updates.program)
      if (updates.year) params.set("year", updates.year.toString())
      if (updates.tech) params.set("tech", updates.tech)
      router.replace(`/dashboard/statistics?${params.toString()}`, {
        scroll: false,
      })
    },
    [router]
  )

  // Load cache and pre-fetch all statistics on mount
  useEffect(() => {
    // Load cache from localStorage first using the new utility
    const cached = loadStatisticsCache()

    // If we have cached data, use it immediately for instant loading
    if (cached) {
      const filtered = filterStatistics(
        cached.stats,
        selectedProgram || undefined,
        selectedYear || undefined,
        selectedTechnology.trim() || undefined
      )
      setStats(filtered)
      setLoading(false)
      setError(null)
      handledSynchronouslyRef.current = true
      console.log("✅ Instant load from cached statistics data")

      // Update the global cache for other functions
      allStatisticsCache = cached
    }

    // Always prefetch in background to keep cache fresh
    utilPrefetchStatistics().catch(() => {
      // Fallback to old method if new utility fails
      preFetchAllStatistics().catch(console.error)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Fetch statistics
  useEffect(() => {
    // Skip if we already handled it synchronously
    if (handledSynchronouslyRef.current) {
      handledSynchronouslyRef.current = false
      return
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }

    // Check cache first - show instantly if available (synchronous, no debounce)
    if (allStatisticsCache) {
      const filtered = filterStatistics(
        allStatisticsCache.stats,
        selectedProgram || undefined,
        selectedYear || undefined,
        selectedTechnology.trim() || undefined
      )

      // Show cached data instantly - no loading, no delay
      setStats(filtered)
      setLoading(false)
      setError(null)

      // Refresh in background if cache is stale
      const cacheAge = Date.now() - allStatisticsCache.timestamp
      if (cacheAge > STATS_CACHE_DURATION) {
        preFetchAllStatistics().catch(console.error)
      }

      // Update in background for fresh data (but don't show loading or block UI)
      // Only debounce for technology search, not for program/year changes
      const debounceDelay = selectedTechnology.trim() ? 500 : 0
      debounceTimerRef.current = setTimeout(async () => {
        try {
          const data = await fetchStatistics({
            program: selectedProgram || undefined,
            year: selectedYear || undefined,
            technology: selectedTechnology.trim() || undefined,
            limit: 1000,
          })
          // Only update if data changed (avoid unnecessary re-renders)
          setStats((prev) => {
            if (JSON.stringify(prev) !== JSON.stringify(data)) {
              return data
            }
            return prev
          })

          // Update cache with all data
          if (!allStatisticsCache) {
            const allData = await fetchStatistics({ limit: 10000 })
            allStatisticsCache = {
              stats: allData,
              timestamp: Date.now(),
            }
            saveStatsCacheToStorage()
          }
        } catch (err) {
          // Only set error if we don't have cached data
          if (!allStatisticsCache) {
            setError(
              err instanceof Error ? err.message : "Failed to load statistics"
            )
          }
          console.error("Statistics fetch error:", err)
        }
      }, debounceDelay)

      return
    }

    // If no cache, fetch from API
    debounceTimerRef.current = setTimeout(
      async () => {
        try {
          setLoading(true)
          setError(null)
          const data = await fetchStatistics({
            program: selectedProgram || undefined,
            year: selectedYear || undefined,
            technology: selectedTechnology.trim() || undefined,
            limit: 1000,
          })
          setStats(data)

          // Update cache with all data
          if (!allStatisticsCache) {
            const allData = await fetchStatistics({ limit: 10000 })
            allStatisticsCache = {
              stats: allData,
              timestamp: Date.now(),
            }
            saveStatsCacheToStorage()
          }
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Failed to load statistics"
          )
          console.error("Statistics fetch error:", err)
        } finally {
          setLoading(false)
        }
      },
      selectedTechnology ? 500 : 100
    )

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [selectedProgram, selectedYear, selectedTechnology])

  // Update URL when filters change
  useEffect(() => {
    updateURLParams({
      program: selectedProgram,
      year: selectedYear,
      tech: selectedTechnology,
    })
  }, [selectedProgram, selectedYear, selectedTechnology, updateURLParams])

  // Prepare chart data
  const chartData = useMemo(() => {
    if (!stats) return []

    return stats.programParticipationByYear.map((item) => {
      const total =
        item.programs.GSoC +
        item.programs.LFX +
        item.programs.SoB +
        item.programs.ESoC
      return {
        year: item.year.toString(),
        GSoC: item.programs.GSoC,
        LFX: item.programs.LFX,
        SoB: item.programs.SoB,
        ESoC: item.programs.ESoC,
        Total: total,
      }
    })
  }, [stats])

  // Technology pie chart data
  const techPieData = useMemo(() => {
    if (!stats) return []
    return stats.popularTechnologies.slice(0, 10).map((item) => ({
      name: item.technology,
      value: item.count,
    }))
  }, [stats])

  // Technology treemap data
  const techTreemapData = useMemo(() => {
    if (!stats) return []
    return stats.popularTechnologies.slice(0, 20).map((item) => ({
      name: item.technology,
      value: item.count,
    }))
  }, [stats])

  // Download CSV function
  const downloadCSV = useCallback(
    (data: Record<string, unknown>[], filename: string) => {
      if (!data || data.length === 0) return

      const headers = Object.keys(data[0])
      const csvContent = [
        headers.join(","),
        ...data.map((row) =>
          headers
            .map((header) => {
              const value = row[header]
              return typeof value === "string" && value.includes(",")
                ? `"${value}"`
                : value
            })
            .join(",")
        ),
      ].join("\n")

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
      const link = document.createElement("a")
      const url = URL.createObjectURL(blob)
      link.setAttribute("href", url)
      link.setAttribute("download", filename)
      link.style.visibility = "hidden"
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    },
    []
  )

  // Handle chart click to filter
  const handleChartClick = useCallback(
    (
      data: {
        activePayload?: Array<{ payload?: { year?: string | number } }>
      } | null
    ) => {
      if (data?.activePayload?.[0]?.payload) {
        const payload = data.activePayload[0].payload
        if (payload.year) {
          const yearValue =
            typeof payload.year === "number"
              ? payload.year
              : parseInt(payload.year)
          setSelectedYear(yearValue)
        }
      }
    },
    []
  )

  // Handle technology click to filter
  const handleTechClick = useCallback(
    (data: { name?: string } | null) => {
      if (data?.name) {
        setSelectedTechnology(data.name)
        updateURLParams({
          program: selectedProgram,
          year: selectedYear,
          tech: data.name,
        })
      }
    },
    [selectedProgram, selectedYear, updateURLParams]
  )

  return (
    <div className="min-h-screen bg-black relative selection:bg-cyan-500/30 overflow-x-hidden font-sans">
      {/* Background Elements */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_800px_at_100%_200px,#00b9da15,transparent)]" />
        <div className="absolute top-0 left-0 w-full h-[500px] bg-gradient-to-b from-cyan-500/5 to-transparent" />
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="w-full max-w-none p-4 md:p-6 space-y-8 relative z-10"
      >
        {/* Header Section */}
        <motion.div variants={itemVariants} className="relative mb-6">
          <div className="w-full bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-2 flex flex-col lg:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 px-2">
              <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/5">
                <Sparkles className="w-5 h-5 text-cyan-500" />
              </div>
              <p className="text-zinc-400 text-sm font-medium">
                Explore analytics, trends, and insights across all open source
                programs.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative group">
                <select
                  value={selectedProgram}
                  onChange={(e) => setSelectedProgram(e.target.value)}
                  className="appearance-none bg-transparent text-white text-sm font-medium px-4 py-2 pr-8 rounded-xl outline-none cursor-pointer hover:bg-white/5 transition-colors"
                >
                  <option value="" className="bg-black">
                    All Programs
                  </option>
                  <option value="GSoC" className="bg-black">
                    GSoC
                  </option>
                  <option value="LFX" className="bg-black">
                    LFX
                  </option>
                  <option value="SoB" className="bg-black">
                    SoB
                  </option>
                  <option value="ESoC" className="bg-black">
                    ESoC
                  </option>
                </select>
                <ChevronDown className="w-3 h-3 text-white/40 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <div className="w-px h-6 bg-white/10" />

              <div className="relative group">
                <select
                  value={selectedYear || ""}
                  onChange={(e) =>
                    setSelectedYear(
                      e.target.value ? parseInt(e.target.value) : null
                    )
                  }
                  className="appearance-none bg-transparent text-white text-sm font-medium px-4 py-2 pr-8 rounded-xl outline-none cursor-pointer hover:bg-white/5 transition-colors"
                >
                  <option value="" className="bg-black">
                    All Years
                  </option>
                  {[2025, 2024, 2023, 2022, 2021, 2020].map((year) => (
                    <option key={year} value={year} className="bg-black">
                      {year}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3 h-3 text-white/40 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <div className="w-px h-6 bg-white/10" />

              <div className="relative flex items-center">
                <Search className="w-3 h-3 text-white/40 absolute left-3" />
                <input
                  type="text"
                  value={selectedTechnology}
                  onChange={(e) => setSelectedTechnology(e.target.value)}
                  placeholder="Filter technology"
                  className="bg-transparent text-white text-sm px-8 py-2 w-48 transition-all outline-none placeholder-white/30"
                />
                {selectedTechnology && (
                  <button
                    onClick={() => setSelectedTechnology("")}
                    className="absolute right-2 p-1 hover:bg-white/10 rounded-full"
                  >
                    <X className="w-3 h-3 text-white/40" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.div>

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-400 animate-in fade-in slide-in-from-top-2">
            <Activity className="w-5 h-5 flex-shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {loading && !stats ? (
          <div className="flex flex-col items-center justify-center py-20">
            <CompassLoader size={48} className="mb-4" />
            <p className="text-white/60">Loading statistics...</p>
          </div>
        ) : stats ? (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-12 gap-6"
          >
            {/* Total Participation Chart */}
            <div className="col-span-12 lg:col-span-8">
              <div className="bg-black/40 backdrop-blur-xl border border-white/5 rounded-3xl p-6 h-[450px] relative overflow-hidden group hover:border-white/10 transition-all">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-cyan-500" />
                      Total Participation
                    </h2>
                    <p className="text-sm text-white/40">
                      Overall trend in open-source program availability
                    </p>
                  </div>
                  <div className="flex items-center gap-2 bg-black p-1 rounded-lg border border-white/10">
                    <button
                      onClick={() => setChartType("line")}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${chartType === "line" ? "bg-white/10 text-white" : "text-white/40 hover:text-white"}`}
                    >
                      Line
                    </button>
                    <button
                      onClick={() => setChartType("area")}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${chartType === "area" ? "bg-white/10 text-white" : "text-white/40 hover:text-white"}`}
                    >
                      Area
                    </button>
                    <button
                      onClick={() =>
                        downloadCSV(chartData, "total-participation.csv")
                      }
                      className="px-2 py-1 text-white/40 hover:text-white transition-colors"
                    >
                      <Download className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="h-[320px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    {chartType === "line" ? (
                      <LineChart
                        data={chartData}
                        onClick={handleChartClick}
                        margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#ffffff"
                          opacity={0.05}
                          vertical={false}
                        />
                        <XAxis
                          dataKey="year"
                          stroke="#ffffff"
                          opacity={0.2}
                          tick={{ fill: "#ffffff", opacity: 0.5, fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          stroke="#ffffff"
                          opacity={0.2}
                          tick={{ fill: "#ffffff", opacity: 0.5, fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#000000",
                            border: "1px solid rgba(255,255,255,0.1)",
                            borderRadius: "12px",
                            boxShadow: "0 10px 40px rgba(0,0,0,0.5)",
                          }}
                          itemStyle={{ color: "#fff" }}
                          cursor={{ stroke: "rgba(255,255,255,0.1)" }}
                        />
                        <Line
                          type="monotone"
                          dataKey="Total"
                          stroke={CHART_COLORS.total}
                          strokeWidth={3}
                          dot={{
                            fill: CHART_COLORS.total,
                            r: 4,
                            strokeWidth: 0,
                          }}
                          activeDot={{ r: 6, strokeWidth: 0 }}
                        />
                      </LineChart>
                    ) : (
                      <AreaChart
                        data={chartData}
                        onClick={handleChartClick}
                        margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="totalGradient"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor={CHART_COLORS.gradient.start}
                              stopOpacity={0.4}
                            />
                            <stop
                              offset="95%"
                              stopColor={CHART_COLORS.gradient.end}
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#ffffff"
                          opacity={0.05}
                          vertical={false}
                        />
                        <XAxis
                          dataKey="year"
                          stroke="#ffffff"
                          opacity={0.2}
                          tick={{ fill: "#ffffff", opacity: 0.5, fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          stroke="#ffffff"
                          opacity={0.2}
                          tick={{ fill: "#ffffff", opacity: 0.5, fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#000000",
                            border: "1px solid rgba(255,255,255,0.1)",
                            borderRadius: "12px",
                            boxShadow: "0 10px 40px rgba(0,0,0,0.5)",
                          }}
                          itemStyle={{ color: "#fff" }}
                          cursor={{ stroke: "rgba(255,255,255,0.1)" }}
                        />
                        <Area
                          type="monotone"
                          dataKey="Total"
                          stroke={CHART_COLORS.total}
                          fill="url(#totalGradient)"
                          strokeWidth={2}
                        />
                      </AreaChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Program Breakdown Chart */}
            <div className="col-span-12 lg:col-span-4">
              <div className="bg-black/40 backdrop-blur-xl border border-white/5 rounded-3xl p-6 h-[450px] relative overflow-hidden group hover:border-white/10 transition-all">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-cyan-500" />
                      Program Breakdown
                    </h2>
                    <p className="text-sm text-white/40">Composition by year</p>
                  </div>
                  <button
                    onClick={() =>
                      downloadCSV(chartData, "program-breakdown.csv")
                    }
                    className="p-2 rounded-lg bg-black border border-white/10 text-white/40 hover:text-white transition-colors"
                  >
                    <Download className="w-3 h-3" />
                  </button>
                </div>
                <div className="h-[320px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      onClick={handleChartClick}
                      margin={{ top: 10, right: 0, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#ffffff"
                        opacity={0.05}
                        vertical={false}
                      />
                      <XAxis
                        dataKey="year"
                        stroke="#ffffff"
                        opacity={0.2}
                        tick={{ fill: "#ffffff", opacity: 0.5, fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        stroke="#ffffff"
                        opacity={0.2}
                        tick={{ fill: "#ffffff", opacity: 0.5, fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#000000",
                          border: "1px solid rgba(255,255,255,0.1)",
                          borderRadius: "12px",
                          boxShadow: "0 10px 40px rgba(0,0,0,0.5)",
                        }}
                        cursor={{ fill: "rgba(255,255,255,0.05)" }}
                      />
                      <Legend
                        wrapperStyle={{
                          paddingTop: "20px",
                          fontSize: "12px",
                          opacity: 0.7,
                        }}
                      />
                      <Bar
                        dataKey="GSoC"
                        stackId="a"
                        fill={CHART_COLORS.gsoc}
                        radius={[0, 0, 0, 0]}
                      />
                      <Bar
                        dataKey="LFX"
                        stackId="a"
                        fill={CHART_COLORS.lfx}
                        radius={[0, 0, 0, 0]}
                      />
                      <Bar
                        dataKey="SoB"
                        stackId="a"
                        fill={CHART_COLORS.sob}
                        radius={[0, 0, 0, 0]}
                      />
                      <Bar
                        dataKey="ESoC"
                        stackId="a"
                        fill={CHART_COLORS.esoc}
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Technology Composition */}
            <div className="col-span-12 lg:col-span-6">
              <div className="bg-black/40 backdrop-blur-xl border border-white/5 rounded-3xl p-6 h-[500px] relative overflow-hidden group hover:border-white/10 transition-all">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      <PieChartIcon className="w-5 h-5 text-cyan-500" />
                      Tech Composition
                      {selectedYear && (
                        <span className="text-white/40 text-sm font-normal ml-2">
                          ({selectedYear})
                        </span>
                      )}
                    </h2>
                    <p className="text-sm text-white/40">
                      Proportion of technologies
                    </p>
                  </div>
                  <div className="flex items-center gap-2 bg-black p-1 rounded-lg border border-white/10">
                    <button
                      onClick={() => setTechChartType("pie")}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${techChartType === "pie" ? "bg-white/10 text-white" : "text-white/40 hover:text-white"}`}
                    >
                      Pie
                    </button>
                    <button
                      onClick={() => setTechChartType("treemap")}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${techChartType === "treemap" ? "bg-white/10 text-white" : "text-white/40 hover:text-white"}`}
                    >
                      Treemap
                    </button>
                    {drillDownTech && (
                      <button
                        onClick={() => setDrillDownTech(null)}
                        className="px-2 py-1 text-white/60 hover:text-white transition-colors text-xs"
                      >
                        Back
                      </button>
                    )}
                  </div>
                </div>
                <div className="h-[340px] w-full flex items-center justify-center">
                  {techChartType === "pie" ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={techPieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={80}
                          outerRadius={120}
                          paddingAngle={2}
                          dataKey="value"
                          onClick={handleTechClick}
                          stroke="none"
                        >
                          {techPieData.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={TECH_COLORS[index % TECH_COLORS.length]}
                              style={{
                                filter: "drop-shadow(0 0 10px rgba(0,0,0,0.2))",
                              }}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#000000",
                            border: "1px solid rgba(255,255,255,0.1)",
                            borderRadius: "12px",
                            boxShadow: "0 10px 40px rgba(0,0,0,0.5)",
                          }}
                          itemStyle={{ color: "#fff" }}
                        />
                        <Legend
                          layout="vertical"
                          verticalAlign="middle"
                          align="right"
                          wrapperStyle={{ fontSize: "12px", opacity: 0.7 }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <TreemapChart
                      data={techTreemapData}
                      onItemClick={(item: { name: string }) => {
                        setDrillDownTech(item.name)
                        setSelectedTechnology(item.name)
                        updateURLParams({
                          program: selectedProgram,
                          year: selectedYear,
                          tech: item.name,
                        })
                      }}
                      width={600}
                      height={380}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Popular Technologies List */}
            <div className="col-span-12 lg:col-span-6">
              <div className="bg-black/40 backdrop-blur-xl border border-white/5 rounded-3xl p-6 h-[500px] relative overflow-hidden group hover:border-white/10 transition-all flex flex-col">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      <Code className="w-5 h-5 text-cyan-500" />
                      Popular Technologies
                    </h2>
                    <p className="text-sm text-white/40">Top ranked by usage</p>
                  </div>
                  <button
                    onClick={() =>
                      downloadCSV(
                        stats.popularTechnologies.map((t, i) => ({
                          rank: i + 1,
                          technology: t.technology,
                          count: t.count,
                        })),
                        "popular-technologies.csv"
                      )
                    }
                    className="p-2 rounded-lg bg-black border border-white/10 text-white/40 hover:text-white transition-colors"
                  >
                    <Download className="w-3 h-3" />
                  </button>
                </div>

                <div className="flex items-center gap-2 mb-4 bg-cyan-500/5 border border-cyan-500/10 rounded-lg p-2 mx-1">
                  <Info className="w-4 h-4 text-cyan-500" />
                  <p className="text-xs text-cyan-400/80">
                    Click on any technology below to view its growth trend over
                    time
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-3">
                  {stats.popularTechnologies.slice(0, 20).map((item, idx) => (
                    <div
                      key={item.technology}
                      onClick={() => {
                        setSelectedTechnology(item.technology)
                        updateURLParams({
                          program: selectedProgram,
                          year: selectedYear,
                          tech: item.technology,
                        })
                      }}
                      className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-cyan-500/30 transition-all cursor-pointer group/item"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold text-white/60 group-hover/item:bg-cyan-500 group-hover/item:text-white transition-colors">
                          {idx + 1}
                        </div>
                        <span className="font-medium text-white group-hover/item:text-cyan-500 transition-colors">
                          {item.technology}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 bg-white/10 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-cyan-500"
                            style={{
                              width: `${(item.count / stats.popularTechnologies[0].count) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="text-xs font-mono text-white/40 w-8 text-right">
                          {item.count}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Technology Growth Chart (Conditional) */}
            {selectedTechnology && stats.technologyGrowth && (
              <div className="col-span-12">
                <div className="bg-black/40 backdrop-blur-xl border border-white/5 rounded-3xl p-6 h-[400px] relative overflow-hidden group hover:border-white/10 transition-all">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-cyan-500" />
                        Growth of &quot;{selectedTechnology}&quot;
                      </h2>
                      <p className="text-sm text-white/40">
                        Adoption trend over time
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        downloadCSV(
                          stats.technologyGrowth!.map((t) => ({
                            year: t.year,
                            count: t.count,
                          })),
                          `growth-${selectedTechnology}.csv`
                        )
                      }
                      className="p-2 rounded-lg bg-black border border-white/10 text-white/40 hover:text-white transition-colors"
                    >
                      <Download className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="h-[300px] w-full">
                    {stats.technologyGrowth.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={stats.technologyGrowth}
                          margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient
                              id="techGradient"
                              x1="0"
                              y1="0"
                              x2="0"
                              y2="1"
                            >
                              <stop
                                offset="5%"
                                stopColor={CHART_COLORS.total}
                                stopOpacity={0.4}
                              />
                              <stop
                                offset="95%"
                                stopColor={CHART_COLORS.total}
                                stopOpacity={0}
                              />
                            </linearGradient>
                          </defs>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#ffffff"
                            opacity={0.05}
                            vertical={false}
                          />
                          <XAxis
                            dataKey="year"
                            stroke="#ffffff"
                            opacity={0.2}
                            tick={{
                              fill: "#ffffff",
                              opacity: 0.5,
                              fontSize: 10,
                            }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            stroke="#ffffff"
                            opacity={0.2}
                            tick={{
                              fill: "#ffffff",
                              opacity: 0.5,
                              fontSize: 10,
                            }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#000000",
                              border: "1px solid rgba(255,255,255,0.1)",
                              borderRadius: "12px",
                              boxShadow: "0 10px 40px rgba(0,0,0,0.5)",
                            }}
                            itemStyle={{ color: "#fff" }}
                            cursor={{ stroke: "rgba(255,255,255,0.1)" }}
                          />
                          <Area
                            type="monotone"
                            dataKey="count"
                            stroke={CHART_COLORS.total}
                            fill="url(#techGradient)"
                            strokeWidth={2}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-white/40">
                        No data available
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        ) : null}
      </motion.div>
    </div>
  )
}
