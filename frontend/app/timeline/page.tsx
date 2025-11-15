"use client"

import { useState, useEffect, useMemo, Suspense, memo } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Home, Calendar, ExternalLink } from "lucide-react"
import { fetchTimelines, ProgramTimeline, Phase } from "@/lib/api"
import Header from "@/components/Header"

// Program colors
const getProgramColor = (program: string) => {
  switch (program) {
    case "GSoC":
      return {
        bg: "bg-blue-100 dark:bg-blue-900/30",
        text: "text-blue-800 dark:text-blue-200",
        border: "border-blue-300 dark:border-blue-700",
        solid: "bg-blue-600",
      }
    case "LFX":
      return {
        bg: "bg-purple-100 dark:bg-purple-900/30",
        text: "text-purple-800 dark:text-purple-200",
        border: "border-purple-300 dark:border-purple-700",
        solid: "bg-purple-600",
      }
    case "SoB":
      return {
        bg: "bg-orange-100 dark:bg-orange-900/30",
        text: "text-orange-800 dark:text-orange-200",
        border: "border-orange-300 dark:border-orange-700",
        solid: "bg-orange-600",
      }
    case "ESoC":
      return {
        bg: "bg-green-100 dark:bg-green-900/30",
        text: "text-green-800 dark:text-green-200",
        border: "border-green-300 dark:border-green-700",
        solid: "bg-green-600",
      }
    default:
      return {
        bg: "bg-gray-100 dark:bg-gray-900/30",
        text: "text-gray-800 dark:text-gray-200",
        border: "border-gray-300 dark:border-gray-700",
        solid: "bg-gray-600",
      }
  }
}

// Calculate days between dates (preserving direction)
function daysBetween(date1: Date, date2: Date): number {
  const oneDay = 24 * 60 * 60 * 1000
  return Math.round((date2.getTime() - date1.getTime()) / oneDay)
}

// Get phase status
function getPhaseStatus(phase: Phase): "upcoming" | "active" | "past" {
  const now = new Date()
  const start = new Date(phase.start_date)
  const end = new Date(phase.end_date)

  // Normalize dates to start of day for accurate comparison
  now.setHours(0, 0, 0, 0)
  start.setHours(0, 0, 0, 0)
  end.setHours(23, 59, 59, 999) // End of day for end date

  if (now < start) return "upcoming"
  if (now >= start && now <= end) return "active"
  return "past"
}

// Check if timeline has any currently active phase
function isTimelineActive(timeline: ProgramTimeline): boolean {
  return timeline.phases.some((phase) => getPhaseStatus(phase) === "active")
}

// Gantt Chart Component (memoized for performance)
const GanttChart = memo(function GanttChart({ timelines }: { timelines: ProgramTimeline[] }) {
  const currentYear = new Date().getFullYear()
  const [selectedYear, setSelectedYear] = useState<number>(currentYear)

  // Get all unique years from timelines
  const years = useMemo(() => {
    const yearSet = new Set<number>()
    timelines.forEach((timeline) => yearSet.add(timeline.year))
    return Array.from(yearSet).sort((a, b) => b - a)
  }, [timelines])

  // Filter timelines by selected year
  const filteredTimelines = useMemo(() => {
    return timelines.filter((t) => t.year === selectedYear)
  }, [timelines, selectedYear])

  // Calculate date range for the chart
  const dateRange = useMemo(() => {
    if (filteredTimelines.length === 0) {
      const start = new Date(selectedYear, 0, 1)
      const end = new Date(selectedYear, 11, 31)
      return { start, end, totalDays: 365 }
    }

    let earliest = new Date(
      filteredTimelines[0].phases[0]?.start_date || `${selectedYear}-01-01`
    )
    let latest = new Date(
      filteredTimelines[0].phases[0]?.end_date || `${selectedYear}-12-31`
    )

    filteredTimelines.forEach((timeline) => {
      timeline.phases.forEach((phase) => {
        const start = new Date(phase.start_date)
        const end = new Date(phase.end_date)
        if (start < earliest) earliest = start
        if (end > latest) latest = end
      })
    })

    // Always ensure we include the current date (November) in the range
    const today = new Date()
    const currentYear = today.getFullYear()
    const currentMonth = today.getMonth()

    // If viewing current year, ensure range extends to at least end of current month
    if (selectedYear === currentYear) {
      const endOfCurrentMonth = new Date(currentYear, currentMonth + 1, 0) // Last day of current month
      if (endOfCurrentMonth > latest) {
        latest = endOfCurrentMonth
      }
    }

    // Add minimal padding (reduced from 7 days to 3 days)
    earliest.setDate(earliest.getDate() - 3)
    latest.setDate(latest.getDate() + 3)

    const totalDays = daysBetween(earliest, latest)
    return { start: earliest, end: latest, totalDays }
  }, [filteredTimelines, selectedYear])

  // Calculate position and width for a phase
  const getPhaseStyle = (phase: Phase) => {
    const phaseStart = new Date(phase.start_date)
    const phaseEnd = new Date(phase.end_date)

    const daysFromStart = daysBetween(dateRange.start, phaseStart)
    const phaseDuration = daysBetween(phaseStart, phaseEnd)

    const leftPercent = (daysFromStart / dateRange.totalDays) * 100
    const widthPercent = (phaseDuration / dateRange.totalDays) * 100

    return {
      left: `${Math.max(0, leftPercent)}%`,
      width: `${Math.min(100, widthPercent)}%`,
    }
  }

  // Format date for display
  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }

  // Generate month markers - more frequent for better visibility
  const monthMarkers = useMemo(() => {
    const markers: Array<{ month: string; position: number; year?: number }> =
      []
    const current = new Date(dateRange.start)
    const end = new Date(dateRange.end)

    // Set to first day of month for cleaner markers
    current.setDate(1)
    end.setDate(1)

    while (current <= end) {
      const daysFromStart = daysBetween(dateRange.start, current)
      const position = (daysFromStart / dateRange.totalDays) * 100

      const monthName = current.toLocaleDateString("en-US", { month: "short" })
      const year = current.getFullYear()

      // Add year if it's January or if it's a new year
      const displayMonth =
        markers.length === 0 || current.getMonth() === 0
          ? `${monthName} ${year}`
          : monthName

      markers.push({
        month: displayMonth,
        position: Math.max(0, Math.min(100, position)),
      })

      current.setMonth(current.getMonth() + 1)
    }

    return markers
  }, [dateRange])

  return (
    <div className="space-y-6">
      {/* Year Selector */}
      <div className="flex flex-wrap gap-2">
        {years.map((year) => (
          <button
            key={year}
            onClick={() => setSelectedYear(year)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              selectedYear === year
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-foreground hover:bg-accent"
            }`}
          >
            {year}
          </button>
        ))}
      </div>

      {filteredTimelines.length === 0 ? (
        <div className="text-center py-12 bg-muted rounded-lg">
          <p className="text-muted-foreground">
            No timeline data available for {selectedYear}
          </p>
        </div>
      ) : (
        <div className="bg-background border border-border rounded-lg p-6">
          {/* Timeline bars */}
          <div className="space-y-10">
            {filteredTimelines.map((timeline) => {
              const colors = getProgramColor(timeline.program)
              return (
                <div
                  key={`${timeline.program}-${timeline.year}`}
                  className="space-y-6 pb-8 border-b-2 border-border/50 last:border-b-0"
                >
                  {/* Program Header */}
                  <div className="flex items-center gap-4 flex-wrap">
                    <div
                      className={`px-5 py-2.5 rounded-full text-base font-bold ${colors.bg} ${colors.text} ${colors.border} border-2 shadow-sm`}
                    >
                      {timeline.program} {timeline.year}
                    </div>
                    {(timeline.is_active || isTimelineActive(timeline)) && (
                      <span className="px-4 py-1.5 bg-green-500 text-white text-sm rounded-full font-semibold shadow-sm">
                        ● Active
                      </span>
                    )}
                    {timeline.application_url && (
                      <a
                        href={timeline.application_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-1.5 text-sm text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors flex items-center gap-2 border border-blue-200 dark:border-blue-800 font-medium shadow-sm hover:shadow-md"
                      >
                        Apply <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>

                  {/* Gantt Chart with Swimlanes - Matching Reference Design */}
                  <div className="relative bg-white dark:bg-gray-900 rounded-lg border-2 border-gray-300 dark:border-gray-700 shadow-xl overflow-hidden">
                    {/* Timeline Header */}
                    <div className="relative bg-gray-100 dark:bg-gray-800 border-b-2 border-gray-300 dark:border-gray-700">
                      <div className="flex">
                        {/* Empty space for swimlane labels */}
                        <div className="w-56 flex-shrink-0 border-r-2 border-gray-300 dark:border-gray-700 bg-gray-100 dark:bg-gray-800"></div>
                        {/* Month markers - Compact */}
                        <div className="flex-1 relative h-12 bg-white dark:bg-gray-900 overflow-x-auto">
                          {monthMarkers.map((marker, idx) => (
                            <div
                              key={idx}
                              className="absolute top-0 bottom-0 border-l-2 border-gray-300 dark:border-gray-600"
                              style={{ left: `${marker.position}%` }}
                            >
                              <div className="absolute top-1.5 left-0.5 text-[10px] font-bold text-gray-800 dark:text-gray-200 whitespace-nowrap">
                                {marker.month}
                              </div>
                            </div>
                          ))}
                          {/* Today marker - Red triangle pointing down */}
                          {(() => {
                            const today = new Date()
                            // Normalize to start of day
                            const todayNormalized = new Date(
                              today.getFullYear(),
                              today.getMonth(),
                              today.getDate()
                            )
                            const rangeStart = new Date(dateRange.start)
                            rangeStart.setHours(0, 0, 0, 0)
                            const rangeEnd = new Date(dateRange.end)
                            rangeEnd.setHours(23, 59, 59, 999)

                            // Always show today marker if it's in the year range
                            const isInRange =
                              todayNormalized >= rangeStart &&
                              todayNormalized <= rangeEnd

                            if (isInRange) {
                              // Calculate position more accurately
                              const daysFromStart = daysBetween(
                                rangeStart,
                                todayNormalized
                              )
                              const todayPosition = Math.max(
                                0,
                                Math.min(
                                  100,
                                  (daysFromStart / dateRange.totalDays) * 100
                                )
                              )

                              return (
                                <div
                                  className="absolute top-0 bottom-0 w-0.5 bg-red-600 z-30"
                                  style={{ left: `${todayPosition}%` }}
                                >
                                  {/* Red triangle pointing down */}
                                  <div className="absolute -top-1.5 left-1/2 transform -translate-x-1/2">
                                    <div className="w-0 h-0 border-l-[4px] border-r-[4px] border-t-[6px] border-transparent border-t-red-600"></div>
                                  </div>
                                  {/* "Today" label */}
                                  <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded whitespace-nowrap shadow-md">
                                    Today
                                  </div>
                                </div>
                              )
                            }
                            return null
                          })()}
                        </div>
                      </div>
                    </div>

                    {/* Swimlanes - Each phase is a swimlane */}
                    <div className="divide-y divide-gray-300 dark:divide-gray-700">
                      {timeline.phases.map((phase, phaseIdx) => {
                        const status = getPhaseStatus(phase)
                        const style = getPhaseStyle(phase)
                        const isActive = status === "active"
                        const isPast = status === "past"
                        const widthPercent = parseFloat(
                          style.width.replace("%", "")
                        )
                        const minWidth = Math.max(widthPercent, 1.5) // Minimum width

                        // Determine bar color based on phase type and status
                        let barColor = ""
                        if (isActive) {
                          // Use program color for active phases
                          barColor = colors.solid
                        } else if (isPast) {
                          // Past phases - darker gray
                          barColor = "bg-gray-500 dark:bg-gray-600"
                        } else {
                          // Upcoming phases - lighter gray
                          barColor = "bg-gray-300 dark:bg-gray-700"
                        }

                        return (
                          <div
                            key={phaseIdx}
                            className="relative h-12 flex items-center hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors bg-white dark:bg-gray-900"
                          >
                            {/* Swimlane Label with Colored Box (like reference) */}
                            <div className="w-56 flex-shrink-0 border-r-2 border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 px-2 py-1.5 h-full flex items-center">
                              <div
                                className={`w-2.5 h-8 rounded mr-2 flex-shrink-0 ${
                                  isActive
                                    ? colors.solid
                                    : "bg-gray-400 dark:bg-gray-600"
                                }`}
                              ></div>
                              <div className="flex-1 min-w-0">
                                <div className="font-semibold text-[10px] text-gray-900 dark:text-gray-100 leading-tight">
                                  {phase.name}
                                </div>
                                <div className="text-[9px] text-gray-600 dark:text-gray-400 mt-0.5">
                                  {formatDate(new Date(phase.start_date))} -{" "}
                                  {formatDate(new Date(phase.end_date))}
                                </div>
                              </div>
                            </div>

                            {/* Timeline Bar Area */}
                            <div className="flex-1 relative h-full bg-white dark:bg-gray-900">
                              {/* Background grid lines */}
                              {monthMarkers.map((marker, idx) => (
                                <div
                                  key={idx}
                                  className="absolute top-0 bottom-0 border-l border-gray-200 dark:border-gray-700"
                                  style={{ left: `${marker.position}%` }}
                                />
                              ))}

                              {/* Phase Bar - Very compact with tiny text to show full name */}
                              <div
                                className={`absolute top-1.5 bottom-1.5 rounded flex items-center justify-center px-0.5 text-[8px] font-medium text-white transition-all cursor-pointer hover:shadow-lg ${
                                  isActive
                                    ? `${colors.solid} shadow-md z-10`
                                    : isPast
                                      ? `${barColor} opacity-80`
                                      : `${barColor}`
                                }`}
                                style={{
                                  left: style.left,
                                  width: `${minWidth}%`,
                                  minWidth: "40px",
                                }}
                                title={`${phase.name}: ${formatDate(new Date(phase.start_date))} - ${formatDate(new Date(phase.end_date))}${phase.description ? `\n${phase.description}` : ""}`}
                              >
                                <span className="whitespace-nowrap overflow-hidden text-ellipsis block w-full text-center leading-[1.1]">
                                  {phase.name}
                                </span>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Phase details - Collapsible */}
                  <details className="mt-6">
                    <summary className="cursor-pointer text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors mb-4 py-2 px-3 rounded-md hover:bg-muted inline-block">
                      ▼ View detailed phase information (
                      {timeline.phases.length} phases)
                    </summary>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                      {timeline.phases.map((phase, phaseIdx) => {
                        const status = getPhaseStatus(phase)
                        return (
                          <div
                            key={phaseIdx}
                            className={`p-4 rounded-lg border-2 transition-all hover:shadow-md ${
                              status === "active"
                                ? `${colors.border} ${colors.bg} border-2 shadow-md`
                                : "border-border bg-card hover:border-foreground/30"
                            }`}
                          >
                            <div className="font-bold text-foreground text-sm mb-2 flex items-center gap-2">
                              {phase.name}
                              {status === "active" && (
                                <span className="px-2 py-0.5 bg-green-500 text-white text-xs rounded-full font-semibold">
                                  Active
                                </span>
                              )}
                            </div>
                            <div className="text-muted-foreground text-xs mb-3 font-medium">
                              📅 {formatDate(new Date(phase.start_date))} -{" "}
                              {formatDate(new Date(phase.end_date))}
                            </div>
                            {phase.description && (
                              <div className="text-muted-foreground text-xs leading-relaxed">
                                {phase.description}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </details>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
})

function TimelinePageContent() {
  const searchParams = useSearchParams()
  const [timelines, setTimelines] = useState<ProgramTimeline[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadTimelines = async () => {
      try {
        setLoading(true)
        setError(null)
        const yearParam = searchParams.get("year")
        const programParam = searchParams.get("program")

        const params: {
          year?: number
          program?: "GSoC" | "LFX" | "SoB" | "ESoC"
        } = {}
        if (yearParam) {
          const year = parseInt(yearParam)
          if (!isNaN(year)) params.year = year
        }
        if (
          programParam &&
          ["GSoC", "LFX", "SoB", "ESoC"].includes(programParam)
        ) {
          params.program = programParam as "GSoC" | "LFX" | "SoB" | "ESoC"
        }

        const data = await fetchTimelines(params)
        console.log("Timeline data loaded:", data.timelines.length, "timelines")
        setTimelines(data.timelines || [])
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to load timelines"
        setError(errorMessage)
        console.error("Error loading timelines:", err)
        setTimelines([])
      } finally {
        setLoading(false)
      }
    }

    loadTimelines()
  }, [searchParams])

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Breadcrumb Navigation */}
      <div className="bg-muted/50 border-b border-border py-3 px-4">
        <div className="max-w-7xl mx-auto">
          <nav className="flex items-center gap-2 text-sm">
            <Link
              href="/"
              className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </Link>
            <span className="text-muted-foreground">/</span>
            <span className="text-foreground font-medium">
              Program Timeline
            </span>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-2">
            <Calendar className="w-8 h-8" />
            Program Timeline
          </h1>
          <p className="text-muted-foreground">
            View application periods, proposal deadlines, and coding phases for
            all mentorship programs
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-800 dark:text-red-200">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
            <p className="mt-4 text-muted-foreground">Loading timelines...</p>
          </div>
        ) : (
          <GanttChart timelines={timelines} />
        )}
      </div>
    </div>
  )
}

export default function TimelinePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background">
          <Header />
          <div className="max-w-7xl mx-auto px-4 py-8">
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
              <p className="mt-4 text-muted-foreground">Loading timelines...</p>
            </div>
          </div>
        </div>
      }
    >
      <TimelinePageContent />
    </Suspense>
  )
}
