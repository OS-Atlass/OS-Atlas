"use client"

import { useState, useEffect, useMemo, Suspense, memo } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Home, Calendar, ExternalLink } from "lucide-react"
import { fetchTimelines, ProgramTimeline, Phase } from "@/lib/api"
import Header from "@/components/Header"
import NavigationSidebar from "@/components/NavigationSidebar"

// Program colors - Purple theme with glassmorphism (all programs use purple theme)
const getProgramColor = (program: string) => {
  // All programs use the same purple theme glassmorphism for consistency
  const purpleGlass = "bg-[#8A6FA0]/30 backdrop-blur-md"
  const purpleBorder = "border-[#8A6FA0]/50"
  const purpleText = "text-white"
  // All programs use purple for active phase bars
  const purpleSolid = "bg-[#8A6FA0]"

  switch (program) {
    case "GSoC":
      return {
        bg: purpleGlass,
        text: purpleText,
        border: purpleBorder,
        solid: purpleSolid,
        glass: `${purpleGlass} ${purpleBorder}`,
      }
    case "LFX":
      return {
        bg: purpleGlass,
        text: purpleText,
        border: purpleBorder,
        solid: purpleSolid,
        glass: `${purpleGlass} ${purpleBorder}`,
      }
    case "SoB":
      return {
        bg: purpleGlass,
        text: purpleText,
        border: purpleBorder,
        solid: purpleSolid,
        glass: `${purpleGlass} ${purpleBorder}`,
      }
    case "ESoC":
      return {
        bg: purpleGlass,
        text: purpleText,
        border: purpleBorder,
        solid: purpleSolid,
        glass: `${purpleGlass} ${purpleBorder}`,
      }
    default:
      return {
        bg: purpleGlass,
        text: purpleText,
        border: purpleBorder,
        solid: purpleSolid,
        glass: `${purpleGlass} ${purpleBorder}`,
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
const GanttChart = memo(function GanttChart({
  timelines,
}: {
  timelines: ProgramTimeline[]
}) {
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
                ? "bg-[#8A6FA0] text-white shadow-md"
                : "bg-[#271E37]/60 text-white/70 hover:bg-[#533F67]/60 border border-[#8A6FA0]/30"
            }`}
          >
            {year}
          </button>
        ))}
      </div>

      {filteredTimelines.length === 0 ? (
        <div className="text-center py-12 bg-[#271E37]/40 backdrop-blur-sm border border-[#8A6FA0]/30 rounded-lg">
          <p className="text-white/70">
            No timeline data available for {selectedYear}
          </p>
        </div>
      ) : (
        <div className="bg-[#271E37]/40 backdrop-blur-sm border border-[#8A6FA0]/30 rounded-lg p-6">
          {/* Timeline bars */}
          <div className="space-y-10">
            {filteredTimelines.map((timeline) => {
              const colors = getProgramColor(timeline.program)
              return (
                <div
                  key={`${timeline.program}-${timeline.year}`}
                  className="space-y-6 pb-8 border-b-2 border-[#8A6FA0]/30 last:border-b-0"
                >
                  {/* Program Header */}
                  <div className="flex items-center gap-4 flex-wrap">
                    <div
                      className={`px-5 py-2.5 rounded-full text-base font-bold ${colors.glass} ${colors.text} ${colors.border} border-2 shadow-lg hover:shadow-xl transition-all duration-300`}
                    >
                      {timeline.program} {timeline.year}
                    </div>
                    {(timeline.is_active || isTimelineActive(timeline)) && (
                      <span className="px-4 py-1.5 bg-[#8A6FA0]/30 backdrop-blur-md text-white text-sm rounded-full font-semibold shadow-lg border border-[#8A6FA0]/50 hover:bg-[#8A6FA0]/40 transition-all duration-300">
                        ● Active
                      </span>
                    )}
                    {timeline.application_url && (
                      <a
                        href={timeline.application_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-1.5 text-sm text-white hover:text-white bg-[#8A6FA0]/30 backdrop-blur-md hover:bg-[#8A6FA0]/40 rounded-lg transition-all duration-300 flex items-center gap-2 border border-[#8A6FA0]/50 font-medium shadow-lg hover:shadow-xl"
                      >
                        Apply <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>

                  {/* Gantt Chart with Swimlanes - Matching Reference Design */}
                  <div className="relative bg-[#1A1528]/80 backdrop-blur-sm rounded-lg border-2 border-[#8A6FA0]/40 shadow-xl overflow-hidden">
                    {/* Timeline Header */}
                    <div className="relative bg-[#271E37]/60 border-b-2 border-[#8A6FA0]/40">
                      <div className="flex overflow-x-auto">
                        {/* Empty space for swimlane labels */}
                        <div className="w-56 flex-shrink-0 border-r-2 border-[#8A6FA0]/40 bg-[#271E37]/60 sticky left-0 z-20"></div>
                        {/* Month markers - Scrollable */}
                        <div
                          className="flex-1 relative h-12 bg-[#1A1528]/60"
                          style={{ minWidth: `${dateRange.totalDays * 2}px` }}
                        >
                          {monthMarkers.map((marker, idx) => (
                            <div
                              key={idx}
                              className="absolute top-0 bottom-0 border-l-2 border-[#8A6FA0]/30"
                              style={{
                                left: `${marker.position}%`,
                                minWidth: "60px",
                              }}
                            >
                              <div className="absolute top-1.5 left-1 text-[10px] font-bold text-white/80 whitespace-nowrap px-1">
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
                    <div className="divide-y divide-[#8A6FA0]/30 overflow-x-auto">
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
                          // Past phases - darker purple
                          barColor = "bg-[#533F67]"
                        } else {
                          // Upcoming phases - lighter purple
                          barColor = "bg-[#271E37]"
                        }

                        return (
                          <div
                            key={phaseIdx}
                            className="relative h-12 flex items-center hover:bg-[#271E37]/40 transition-colors bg-[#1A1528]/40"
                          >
                            {/* Swimlane Label with Colored Box (like reference) */}
                            <div className="w-56 flex-shrink-0 border-r-2 border-[#8A6FA0]/40 bg-[#271E37]/40 px-2 py-1.5 h-full flex items-center sticky left-0 z-10">
                              <div
                                className={`w-2.5 h-8 rounded mr-2 flex-shrink-0 ${
                                  isActive ? "bg-[#8A6FA0]" : "bg-[#533F67]"
                                }`}
                              ></div>
                              <div className="flex-1 min-w-0">
                                <div className="font-semibold text-[10px] text-white leading-tight">
                                  {phase.name}
                                </div>
                                <div className="text-[9px] text-white/70 mt-0.5">
                                  {formatDate(new Date(phase.start_date))} -{" "}
                                  {formatDate(new Date(phase.end_date))}
                                </div>
                              </div>
                            </div>

                            {/* Timeline Bar Area */}
                            <div
                              className="flex-1 relative h-full bg-[#1A1528]/40"
                              style={{
                                minWidth: `${dateRange.totalDays * 2}px`,
                              }}
                            >
                              {/* Background grid lines */}
                              {monthMarkers.map((marker, idx) => (
                                <div
                                  key={idx}
                                  className="absolute top-0 bottom-0 border-l border-[#8A6FA0]/20"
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
                    <summary className="cursor-pointer text-sm font-semibold text-white/70 hover:text-white transition-colors mb-4 py-2 px-3 rounded-md hover:bg-[#271E37]/60 border border-[#8A6FA0]/30 inline-block">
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
                                : "border-[#8A6FA0]/30 bg-[#271E37]/40 hover:border-[#8A6FA0]/50"
                            }`}
                          >
                            <div className="font-bold text-white text-sm mb-2 flex items-center gap-2">
                              {phase.name}
                              {status === "active" && (
                                <span className="px-2 py-0.5 bg-[#8A6FA0]/30 backdrop-blur-sm text-white text-xs rounded-full font-semibold border border-[#8A6FA0]/40">
                                  Active
                                </span>
                              )}
                            </div>
                            <div className="text-white/70 text-xs mb-3 font-medium">
                              📅 {formatDate(new Date(phase.start_date))} -{" "}
                              {formatDate(new Date(phase.end_date))}
                            </div>
                            {phase.description && (
                              <div className="text-white/70 text-xs leading-relaxed">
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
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
    <div className="relative min-h-screen">
      {/* Background matching landing page */}
      <div className="fixed inset-0 bg-gradient-to-b from-[#0F0B18] via-[#1A1528] to-[#271E37] -z-10" />

      {/* Flowing Organic Shapes - Purple */}
      <div className="fixed top-0 left-0 w-full h-1/2 bg-gradient-to-br from-[#533F67]/20 via-[#8A6FA0]/15 to-transparent rounded-b-[50%] blur-3xl -z-10" />
      <div className="fixed bottom-0 right-0 w-full h-1/2 bg-gradient-to-tl from-[#8A6FA0]/20 via-[#533F67]/15 to-transparent rounded-t-[50%] blur-3xl -z-10" />

      {/* Radial Gradients for Depth */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_20%_30%,rgba(138,111,160,0.15),transparent_60%)] -z-10" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_80%_70%,rgba(83,63,103,0.15),transparent_60%)] -z-10" />

      <div className="relative z-0">
        <Header />
        <NavigationSidebar onCollapseChange={setSidebarCollapsed} />

        {/* Breadcrumb Navigation */}
        <div
          className={`bg-[#271E37]/40 backdrop-blur-sm border-b border-[#8A6FA0]/30 py-3 px-4 pt-20 transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}
        >
          <div className="max-w-7xl mx-auto">
            <nav className="flex items-center gap-2 text-sm">
              <Link
                href="/"
                className="flex items-center gap-1 text-white/70 hover:text-white transition-colors"
              >
                <Home className="w-4 h-4" />
                <span>Home</span>
              </Link>
              <span className="text-white/50">/</span>
              <Link
                href="/organizations"
                className="text-white/70 hover:text-white transition-colors"
              >
                Organizations
              </Link>
              <span className="text-white/50">/</span>
              <span className="text-white font-medium">Program Timeline</span>
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <div
          className={`max-w-7xl mx-auto px-4 py-8 transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}
        >
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
              <Calendar className="w-8 h-8 text-[#B899D6]" />
              <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
                Program Timeline
              </span>
            </h1>
            <p className="text-white/70">
              View application periods, proposal deadlines, and coding phases
              for all mentorship programs
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-900/20 backdrop-blur-sm border border-red-800/50 rounded-lg text-red-200">
              {error}
            </div>
          )}

          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#8A6FA0]"></div>
              <p className="mt-4 text-white/70">Loading timelines...</p>
            </div>
          ) : (
            <GanttChart timelines={timelines} />
          )}
        </div>
      </div>
    </div>
  )
}

export default function TimelinePage() {
  return (
    <Suspense
      fallback={
        <div className="relative min-h-screen">
          <div className="fixed inset-0 bg-gradient-to-b from-[#0F0B18] via-[#1A1528] to-[#271E37] -z-10" />
          <div className="relative z-0">
            <Header />
            <div className="max-w-7xl mx-auto px-4 py-8">
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#8A6FA0]"></div>
                <p className="mt-4 text-white/70">Loading timelines...</p>
              </div>
            </div>
          </div>
        </div>
      }
    >
      <TimelinePageContent />
    </Suspense>
  )
}
