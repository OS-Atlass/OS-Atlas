import { useMemo, memo } from "react"
import Image from "next/image"
import { motion } from "framer-motion"
import {
  ExternalLink,
  Clock,
  CheckCircle2,
  Circle,
  ChevronDown,
  Calendar,
} from "lucide-react"
import { ProgramTimeline, Phase } from "@/lib/api"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

// Program logos mapping
const getProgramLogo = (program: string): string => {
  switch (program) {
    case "GSoC":
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Google_Summer_of_Code_sun_logo_2022.svg/1200px-Google_Summer_of_Code_sun_logo_2022.svg.png"
    case "LFX":
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Linux_Foundation_logo_2013.svg/1200px-Linux_Foundation_logo_2013.svg.png"
    case "SoB":
      return "https://assets.softr-files.com/applications/5abf9a13-d06f-44d6-b50c-187328a34a81/assets/c44fe3ae-957b-45e6-b30f-37986cc291f3.png"
    case "ESoC":
      return "https://www.esoc.dev/logo.png"
    default:
      return ""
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

  now.setHours(0, 0, 0, 0)
  start.setHours(0, 0, 0, 0)
  end.setHours(23, 59, 59, 999)

  if (now < start) return "upcoming"
  if (now >= start && now <= end) return "active"
  return "past"
}

// Check if timeline has any currently active phase
function isTimelineActive(timeline: ProgramTimeline): boolean {
  return timeline.phases.some((phase) => getPhaseStatus(phase) === "active")
}

// Get program specific styles
const getProgramStyles = (program: string) => {
  switch (program) {
    case "GSoC": // Cyan
      return {
        gradient: "bg-gradient-to-r from-cyan-500 to-cyan-400",
        border: "border-cyan-500/30",
        text: "text-cyan-400",
        bg: "bg-cyan-500/10",
        dot: "bg-cyan-500",
        shadow: "shadow-cyan-500/20",
      }
    case "LFX": // Blue
      return {
        gradient: "bg-gradient-to-r from-blue-500 to-blue-400",
        border: "border-blue-500/30",
        text: "text-blue-400",
        bg: "bg-blue-500/10",
        dot: "bg-blue-500",
        shadow: "shadow-blue-500/20",
      }
    case "SoB": // Purple
      return {
        gradient: "bg-gradient-to-r from-purple-500 to-purple-400",
        border: "border-purple-500/30",
        text: "text-purple-400",
        bg: "bg-purple-500/10",
        dot: "bg-purple-500",
        shadow: "shadow-purple-500/20",
      }
    case "ESoC": // Pink
      return {
        gradient: "bg-gradient-to-r from-pink-500 to-pink-400",
        border: "border-pink-500/30",
        text: "text-pink-400",
        bg: "bg-pink-500/10",
        dot: "bg-pink-500",
        shadow: "shadow-pink-500/20",
      }
    default:
      return {
        gradient: "bg-gradient-to-r from-white/20 to-white/10",
        border: "border-white/20",
        text: "text-white/60",
        bg: "bg-white/5",
        dot: "bg-white/40",
        shadow: "shadow-white/10",
      }
  }
}

export const GanttView = memo(function GanttView({
  timelines,
}: {
  timelines: ProgramTimeline[]
}) {
  const currentYear = new Date().getFullYear()

  // Select best timeline for each program (latest available)
  const filteredTimelines = useMemo(() => {
    const byProgram: Record<string, ProgramTimeline> = {}

    timelines.forEach((t) => {
      const existing = byProgram[t.program]
      if (!existing || t.year > existing.year) {
        byProgram[t.program] = t
      }
    })

    return Object.values(byProgram).sort((a, b) =>
      a.program.localeCompare(b.program)
    )
  }, [timelines])

  const dateRange = useMemo(() => {
    const start = new Date(currentYear, 0, 1)
    start.setHours(0, 0, 0, 0)
    const end = new Date(currentYear, 11, 31)
    end.setHours(23, 59, 59, 999)

    const totalDays = daysBetween(start, end)
    return { start, end, totalDays }
  }, [currentYear])

  // Normalizes phase dates to the current year for visualization
  const getPhaseStyle = (phase: Phase) => {
    const realStart = new Date(phase.start_date)
    const realEnd = new Date(phase.end_date)

    // Project to current year
    const phaseStart = new Date(
      currentYear,
      realStart.getMonth(),
      realStart.getDate()
    )
    phaseStart.setHours(0, 0, 0, 0)

    const phaseEnd = new Date(
      currentYear,
      realEnd.getMonth(),
      realEnd.getDate()
    )
    phaseEnd.setHours(0, 0, 0, 0)

    // Handle year crossover
    if (phaseEnd < phaseStart) {
      phaseEnd.setFullYear(currentYear + 1)
    }
    // Also handle case where original dates spanned years
    if (realEnd.getFullYear() > realStart.getFullYear()) {
      if (phaseEnd.getFullYear() === currentYear && phaseEnd < phaseStart) {
        phaseEnd.setFullYear(currentYear + 1)
      }
    }

    const daysFromStart = daysBetween(dateRange.start, phaseStart)
    const phaseDuration = daysBetween(phaseStart, phaseEnd) + 1

    const leftPercent = (daysFromStart / dateRange.totalDays) * 100
    const widthPercent = (phaseDuration / dateRange.totalDays) * 100

    return {
      left: `${Math.max(0, Math.min(100, leftPercent))}%`,
      width: `${Math.max(0.5, Math.min(100, widthPercent))}%`,
    }
  }

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }

  const monthMarkers = useMemo(() => {
    const markers: Array<{
      month: string
      position: number
      width: number
      showLabel: boolean
      startDate: Date
      endDate: Date
    }> = []

    const startDate = new Date(dateRange.start)
    startDate.setHours(0, 0, 0, 0)

    const endDate = new Date(dateRange.end)
    endDate.setHours(23, 59, 59, 999)
    const endMonth = new Date(endDate.getFullYear(), endDate.getMonth() + 1, 1)
    endMonth.setHours(0, 0, 0, 0)

    let current = new Date(startDate)

    while (current < endMonth) {
      const daysFromStart = daysBetween(dateRange.start, current)
      const position = Math.max(
        0,
        Math.min(100, (daysFromStart / dateRange.totalDays) * 100)
      )

      const nextMonth = new Date(
        current.getFullYear(),
        current.getMonth() + 1,
        1
      )
      nextMonth.setHours(0, 0, 0, 0)

      const monthEndDays = daysBetween(dateRange.start, nextMonth)
      const monthEndPosition = Math.min(
        100,
        (monthEndDays / dateRange.totalDays) * 100
      )
      const width = Math.max(0, monthEndPosition - position)

      const monthLastDay = new Date(
        current.getFullYear(),
        current.getMonth() + 1,
        0
      )
      monthLastDay.setHours(23, 59, 59, 999)

      const monthName = current.toLocaleDateString("en-US", { month: "short" })
      const year = current.getFullYear()

      const displayMonth =
        markers.length === 0 || current.getMonth() === 0
          ? `${monthName} ${year}`
          : monthName

      markers.push({
        month: displayMonth,
        position: position,
        width: width,
        showLabel: true,
        startDate: new Date(current),
        endDate: monthLastDay,
      })

      current = new Date(nextMonth)
    }

    markers.forEach((marker, idx) => {
      if (marker.width >= 7) {
        marker.showLabel = true
      } else if (idx === 0 || idx === markers.length - 1) {
        marker.showLabel = true
      } else {
        const prevMarker = markers[idx - 1]
        const spacing =
          marker.position - (prevMarker.position + prevMarker.width)
        marker.showLabel = spacing >= 1
      }
    })

    return markers
  }, [dateRange])

  return (
    <div className="space-y-6 md:space-y-8">
      {filteredTimelines.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center py-20 md:py-32 bg-black/40 backdrop-blur-xl rounded-3xl border border-white/5"
        >
          <div className="flex flex-col items-center gap-5">
            <Calendar className="w-20 h-20 md:w-24 md:h-24 text-white/20" />
            <div>
              <p className="text-white text-xl md:text-2xl font-bold mb-2">
                No Timeline Data Available
              </p>
              <p className="text-white/40 text-sm md:text-base">
                No timeline data available for {currentYear}
              </p>
            </div>
          </div>
        </motion.div>
      ) : (
        <div className="space-y-6 md:space-y-8">
          {filteredTimelines.map((timeline, index) => {
            const isActive = timeline.is_active || isTimelineActive(timeline)
            return (
              <motion.div
                key={`${timeline.program}-${timeline.year}`}
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  type: "tween",
                  ease: "linear",
                  duration: 0.4,
                  delay: index * 0.05,
                }}
                className="group bg-zinc-900/40 backdrop-blur-3xl rounded-2xl md:rounded-3xl border border-white/10 overflow-hidden transition-colors duration-300 hover:border-white/20 hover:bg-zinc-900/60 hover:shadow-2xl shadow-xl"
              >
                {/* Program Header */}
                <div className="relative bg-black/60 backdrop-blur-xl border-b border-white/5 p-5 md:p-6">
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <div className="flex items-center gap-4 flex-wrap">
                      <div className="relative">
                        <div className="relative px-4 md:px-5 py-2 md:py-2.5 rounded-lg text-sm md:text-base font-semibold bg-black text-white border border-white/5 flex items-center gap-3 hover:border-white/10 transition-all duration-200">
                          {getProgramLogo(timeline.program) && (
                            <div className="relative w-7 h-7 md:w-8 md:h-8 flex-shrink-0 flex items-center justify-center bg-white/5 rounded p-1 border border-white/10">
                              <Image
                                src={getProgramLogo(timeline.program)}
                                alt={`${timeline.program} logo`}
                                width={32}
                                height={32}
                                className="object-contain"
                                unoptimized
                                onError={(e) => {
                                  e.currentTarget.style.display = "none"
                                }}
                              />
                            </div>
                          )}
                          <span className="tracking-tight">
                            {timeline.program} {timeline.year}
                          </span>
                        </div>
                        {isActive && (
                          <div
                            className={`absolute -top-1 -right-1 w-3 h-3 rounded-full animate-pulse border-2 border-white/20 ${getProgramStyles(timeline.program).dot}`}
                          ></div>
                        )}
                      </div>
                      {isActive && (
                        <div
                          className={`flex items-center gap-2 px-3 md:px-4 py-1.5 text-xs rounded-lg font-semibold border ${getProgramStyles(timeline.program).bg} ${getProgramStyles(timeline.program).text} ${getProgramStyles(timeline.program).border}`}
                        >
                          <div
                            className={`w-2 h-2 rounded-full animate-pulse ${getProgramStyles(timeline.program).dot}`}
                          ></div>
                          <span>Active</span>
                        </div>
                      )}
                    </div>
                    {timeline.application_url && (
                      <a
                        href={timeline.application_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group/btn px-4 md:px-5 py-2 md:py-2.5 bg-cyan-600 text-white text-sm rounded-lg transition-all duration-200 flex items-center gap-2 font-semibold border border-cyan-500/50 shadow-md shadow-cyan-600/20 hover:shadow-lg hover:shadow-cyan-600/30 hover:scale-105"
                      >
                        <span>Apply Now</span>
                        <ExternalLink className="w-4 h-4 text-white/90 group-hover/btn:text-white transition-colors" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Gantt Chart with Swimlanes */}
                <div className="p-4 md:p-6">
                  <div className="relative bg-black/40 backdrop-blur-xl rounded-xl md:rounded-2xl border border-white/5 overflow-hidden hover:border-white/10 transition-all">
                    {/* Timeline Header */}
                    <div className="relative bg-black/60 border-b border-white/5">
                      <div className="flex overflow-x-auto scrollbar-thin scrollbar-thumb-cyan-500/30 scrollbar-track-black/50">
                        {/* Empty space for swimlane labels */}
                        <div className="w-72 flex-shrink-0 border-r border-white/5 bg-black/60 sticky left-0 z-20 flex items-center px-4">
                          <span className="text-xs font-bold text-white/50 uppercase tracking-wider">
                            Phase
                          </span>
                        </div>
                        {/* Month markers - Scrollable */}
                        <div
                          className="flex-1 relative h-12 bg-black/20"
                          style={{ minWidth: `${dateRange.totalDays * 2}px` }}
                        >
                          {/* Month blocks */}
                          {(() => {
                            const today = new Date()
                            today.setHours(0, 0, 0, 0)
                            const rangeStart = new Date(dateRange.start)
                            rangeStart.setHours(0, 0, 0, 0)
                            const rangeEnd = new Date(dateRange.end)
                            rangeEnd.setHours(23, 59, 59, 999)

                            const isTodayInRange =
                              today >= rangeStart && today <= rangeEnd

                            let todayPosition = -1
                            if (isTodayInRange) {
                              const daysFromStart = daysBetween(
                                rangeStart,
                                today
                              )
                              todayPosition = Math.max(
                                0,
                                Math.min(
                                  100,
                                  (daysFromStart / dateRange.totalDays) * 100
                                )
                              )
                            }

                            return monthMarkers.map((marker, idx) => {
                              const isEven = idx % 2 === 0
                              const todayInThisBlock =
                                isTodayInRange &&
                                todayPosition >= marker.position &&
                                todayPosition <= marker.position + marker.width

                              return (
                                <div
                                  key={`block-${idx}`}
                                  className="absolute top-0 bottom-0"
                                  style={{
                                    left: `${marker.position}%`,
                                    width: `${marker.width}%`,
                                  }}
                                >
                                  {/* Month block background */}
                                  <div
                                    className={`absolute top-0 bottom-0 w-full ${
                                      isEven ? "bg-white/5" : "bg-black/20"
                                    } border-r border-cyan-500/10`}
                                  />

                                  {/* Month label */}
                                  {marker.showLabel && !todayInThisBlock && (
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-xs font-bold text-white/70 whitespace-nowrap px-3 py-1 bg-black backdrop-blur-sm rounded-lg border border-white/5 z-10">
                                      {marker.month}
                                    </div>
                                  )}
                                </div>
                              )
                            })
                          })()}

                          {/* Month boundary lines */}
                          {monthMarkers.map((marker, idx) => {
                            return (
                              <div
                                key={`marker-${idx}`}
                                className="absolute top-0 bottom-0 z-5"
                                style={{
                                  left: `${marker.position}%`,
                                }}
                              >
                                <div
                                  className="absolute top-0 bottom-0 w-px bg-cyan-500/20"
                                  style={{
                                    left: "0",
                                  }}
                                />
                              </div>
                            )
                          })}
                          {/* Today marker */}
                          {(() => {
                            const today = new Date()
                            today.setHours(0, 0, 0, 0)
                            const rangeStart = new Date(dateRange.start)
                            rangeStart.setHours(0, 0, 0, 0)
                            const rangeEnd = new Date(dateRange.end)
                            rangeEnd.setHours(23, 59, 59, 999)

                            const isInRange =
                              today >= rangeStart && today <= rangeEnd

                            if (isInRange) {
                              const daysFromStart = daysBetween(
                                rangeStart,
                                today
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
                                  className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-40"
                                  style={{ left: `${todayPosition}%` }}
                                >
                                  {/* Triangle pointing down */}
                                  <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 z-40">
                                    <div className="w-0 h-0 border-l-[4px] border-r-[4px] border-t-[6px] border-transparent border-t-red-500"></div>
                                  </div>
                                  {/* "Today" button - filled red */}
                                  <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 bg-red-500 text-white text-[10px] font-semibold px-2.5 py-1 rounded whitespace-nowrap z-40 shadow-lg shadow-red-500/50">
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

                    {/* Swimlanes */}
                    <div className="divide-y divide-cyan-500/20 overflow-x-auto scrollbar-thin scrollbar-thumb-cyan-500/30 scrollbar-track-black/50">
                      {timeline.phases.map((phase, phaseIdx) => {
                        const status = getPhaseStatus(phase)
                        const style = getPhaseStyle(phase)
                        const isActive = status === "active"
                        const isPast = status === "past"
                        const widthPercent = parseFloat(
                          style.width.replace("%", "")
                        )
                        const displayWidth = Math.max(widthPercent, 0.5)

                        const styles = getProgramStyles(timeline.program)
                        let barColor = ""

                        if (isActive) {
                          barColor = styles.gradient
                        } else if (isPast) {
                          barColor = "bg-white/5"
                        } else {
                          barColor = "bg-white/5"
                        }

                        return (
                          <div
                            key={phaseIdx}
                            className="relative h-16 flex items-center hover:bg-white/5 transition-all duration-200 bg-black/20"
                          >
                            {/* Swimlane Label */}
                            <div className="w-72 flex-shrink-0 border-r border-white/5 bg-black/60 px-4 py-2 h-full flex items-center sticky left-0 z-10">
                              <div className="flex items-center gap-3 w-full">
                                <div
                                  className={`w-3 h-10 rounded-full flex-shrink-0 ${
                                    isActive
                                      ? styles.dot
                                      : isPast
                                        ? "bg-white/10"
                                        : "bg-white/5"
                                  }`}
                                ></div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-semibold text-xs md:text-sm text-white leading-tight flex items-center gap-2">
                                    <span className="truncate">
                                      {phase.name}
                                    </span>
                                    {isActive && (
                                      <span
                                        className={`w-2 h-2 rounded-full animate-pulse flex-shrink-0 ${styles.dot}`}
                                      ></span>
                                    )}
                                  </div>
                                  <div className="text-[10px] md:text-xs text-white/50 mt-1 flex items-center gap-1.5">
                                    <Clock className="w-3 h-3 text-cyan-500/60" />
                                    <span className="font-mono">
                                      {formatDate(new Date(phase.start_date))} -{" "}
                                      {formatDate(new Date(phase.end_date))}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Timeline Bar Area */}
                            <div
                              className="flex-1 relative h-full bg-black/10"
                              style={{
                                minWidth: `${dateRange.totalDays * 2}px`,
                              }}
                            >
                              {/* Month blocks in swimlanes */}
                              {monthMarkers.map((marker, idx) => {
                                const isEven = idx % 2 === 0

                                return (
                                  <div
                                    key={`swimlane-block-${idx}`}
                                    className="absolute top-0 bottom-0"
                                    style={{
                                      left: `${marker.position}%`,
                                      width: `${marker.width}%`,
                                    }}
                                  >
                                    <div
                                      className={`absolute top-0 bottom-0 w-full ${
                                        isEven ? "bg-white/5" : "bg-black/10"
                                      } border-r border-cyan-500/10`}
                                    />
                                  </div>
                                )
                              })}

                              {/* Background grid lines */}
                              {monthMarkers.map((marker, idx) => (
                                <div
                                  key={`grid-${idx}`}
                                  className="absolute top-0 bottom-0 z-5"
                                  style={{
                                    left: `${marker.position}%`,
                                  }}
                                >
                                  <div className="absolute top-0 bottom-0 w-px bg-cyan-500/15" />
                                </div>
                              ))}

                              {/* Phase Bar */}
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div
                                    className={`absolute top-2 bottom-2 rounded-lg flex items-center justify-center px-2 text-[9px] md:text-[10px] font-semibold text-white transition-all duration-200 cursor-pointer border shadow-lg ${
                                      isActive
                                        ? `${barColor} ${styles.border} z-10 ${styles.shadow}`
                                        : isPast
                                          ? `${barColor} border-white/5 hover:border-white/10 grayscale opacity-40 hover:opacity-100 transition-opacity`
                                          : `${barColor} border-white/5 hover:border-white/10 opacity-70 hover:opacity-100`
                                    }`}
                                    style={{
                                      left: style.left,
                                      width: `${displayWidth}%`,
                                      minWidth:
                                        displayWidth < 1 ? "30px" : "auto",
                                    }}
                                  >
                                    <span className="whitespace-nowrap overflow-hidden text-ellipsis block w-full text-center leading-tight">
                                      {phase.name}
                                    </span>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent
                                  className="max-w-sm bg-black border border-white/10 text-white p-4 z-50 shadow-xl backdrop-blur-sm"
                                  side="top"
                                >
                                  <div className="space-y-3">
                                    <div className="font-semibold text-sm text-white flex items-center gap-2">
                                      {phase.name}
                                      {isActive && (
                                        <span className="px-2 py-0.5 bg-green-500/10 text-green-400 text-[10px] rounded border border-green-500/20">
                                          Active
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-xs text-white/60 font-mono bg-black/40 px-3 py-2 rounded border border-white/5">
                                      {formatDate(new Date(phase.start_date))} -{" "}
                                      {formatDate(new Date(phase.end_date))}
                                    </div>
                                    {phase.description && (
                                      <div className="text-xs text-white/50 leading-relaxed pt-2 border-t border-white/10">
                                        {phase.description}
                                      </div>
                                    )}
                                  </div>
                                </TooltipContent>
                              </Tooltip>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>

                {/* Phase details */}
                <div className="px-4 md:px-6 pb-4 md:pb-6">
                  <details className="group">
                    <summary className="cursor-pointer text-sm font-semibold text-white/80 hover:text-white transition-all duration-200 mb-4 py-3 px-4 rounded-lg hover:bg-white/5 border border-white/5 hover:border-white/10 inline-flex items-center gap-2 bg-black/40">
                      <ChevronDown className="w-4 h-4 text-white/40 group-open:rotate-180 transition-transform duration-200" />
                      <span>View Detailed Phase Information</span>
                      <span className="ml-2 px-2 py-0.5 bg-white/5 text-white/60 text-xs rounded border border-white/5 font-semibold">
                        {timeline.phases.length} phases
                      </span>
                    </summary>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                      {timeline.phases.map((phase, phaseIdx) => {
                        const status = getPhaseStatus(phase)
                        const isActive = status === "active"
                        const isPast = status === "past"
                        return (
                          <div
                            key={phaseIdx}
                            className={`p-4 md:p-5 rounded-lg border transition-all duration-200 hover:bg-white/5 group/card ${
                              isActive
                                ? `bg-black ${getProgramStyles(timeline.program).border}`
                                : "bg-black/20 border-white/5 hover:border-white/10"
                            }`}
                          >
                            <div className="flex items-start justify-between mb-3">
                              <div className="font-semibold text-white text-sm flex-1 pr-2">
                                {phase.name}
                              </div>
                              {isActive && (
                                <div
                                  className={`flex items-center gap-1.5 px-2 py-1 text-xs rounded border flex-shrink-0 ${getProgramStyles(timeline.program).bg} ${getProgramStyles(timeline.program).text} ${getProgramStyles(timeline.program).border}`}
                                >
                                  <div
                                    className={`w-1.5 h-1.5 rounded-full animate-pulse ${getProgramStyles(timeline.program).dot}`}
                                  ></div>
                                  <span>Active</span>
                                </div>
                              )}
                              {isPast && (
                                <CheckCircle2 className="w-4 h-4 text-white/30 flex-shrink-0" />
                              )}
                              {status === "upcoming" && (
                                <Circle className="w-4 h-4 text-white/30 flex-shrink-0" />
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-white/50 text-xs mb-3 font-mono bg-black/40 px-3 py-1.5 rounded border border-white/5">
                              <Calendar className="w-3.5 h-3.5 text-white/30" />
                              <span>
                                {formatDate(new Date(phase.start_date))} -{" "}
                                {formatDate(new Date(phase.end_date))}
                              </span>
                            </div>
                            {phase.description && (
                              <div className="text-white/50 text-xs leading-relaxed bg-black/40 p-3 rounded border border-white/10">
                                {phase.description}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </details>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
})
