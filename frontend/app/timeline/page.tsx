"use client"

import {
  useState,
  useEffect,
  useMemo,
  Suspense,
  memo,
  useCallback,
} from "react"
import { useSearchParams, useRouter, usePathname } from "next/navigation"
import Image from "next/image"
import {
  Calendar,
  ExternalLink,
  Clock,
  CheckCircle2,
  Circle,
  ChevronDown,
} from "lucide-react"
import { fetchTimelines, ProgramTimeline, Phase } from "@/lib/api"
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

  // Calculate date range for the chart - always show full current year
  const dateRange = useMemo(() => {
    const start = new Date(currentYear, 0, 1)
    start.setHours(0, 0, 0, 0)
    const end = new Date(currentYear, 11, 31)
    end.setHours(23, 59, 59, 999)

    const totalDays = daysBetween(start, end)
    return { start, end, totalDays }
  }, [currentYear])

  // Calculate position and width for a phase - with precise date alignment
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

    // Handle year crossover (if end date is earlier than start date in the year, it implies next year)
    if (phaseEnd < phaseStart) {
      phaseEnd.setFullYear(currentYear + 1)
    }
    // Also handle case where original dates spanned years
    if (realEnd.getFullYear() > realStart.getFullYear()) {
      if (phaseEnd.getFullYear() === currentYear && phaseEnd < phaseStart) {
        phaseEnd.setFullYear(currentYear + 1)
      }
    }

    // Check if real duration matches projected duration roughly?
    // Not strictly necessary, just visualizing Start/End dates.

    // Calculate days from range start (which is aligned to month boundary)
    const daysFromStart = daysBetween(dateRange.start, phaseStart)
    // Phase duration includes both start and end day (inclusive semantics)
    const phaseDuration = daysBetween(phaseStart, phaseEnd) + 1

    const leftPercent = (daysFromStart / dateRange.totalDays) * 100
    const widthPercent = (phaseDuration / dateRange.totalDays) * 100

    return {
      left: `${Math.max(0, Math.min(100, leftPercent))}%`,
      width: `${Math.max(0.5, Math.min(100, widthPercent))}%`, // Minimum 0.5% width for visibility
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

  // Generate month markers with block dimensions - perfectly aligned with dateRange boundaries
  const monthMarkers = useMemo(() => {
    const markers: Array<{
      month: string
      position: number
      width: number
      showLabel: boolean
      startDate: Date
      endDate: Date
    }> = []

    // dateRange.start is already aligned to first day of month
    // dateRange.end is aligned to last day of month
    const startDate = new Date(dateRange.start)
    startDate.setHours(0, 0, 0, 0)

    // Calculate end month (first day of month after end date)
    const endDate = new Date(dateRange.end)
    endDate.setHours(23, 59, 59, 999)
    const endMonth = new Date(endDate.getFullYear(), endDate.getMonth() + 1, 1)
    endMonth.setHours(0, 0, 0, 0)

    let current = new Date(startDate)

    while (current < endMonth) {
      // Calculate month block start position
      const daysFromStart = daysBetween(dateRange.start, current)
      const position = Math.max(
        0,
        Math.min(100, (daysFromStart / dateRange.totalDays) * 100)
      )

      // Calculate month block end (first day of next month)
      const nextMonth = new Date(
        current.getFullYear(),
        current.getMonth() + 1,
        1
      )
      nextMonth.setHours(0, 0, 0, 0)

      // Calculate month block width
      const monthEndDays = daysBetween(dateRange.start, nextMonth)
      const monthEndPosition = Math.min(
        100,
        (monthEndDays / dateRange.totalDays) * 100
      )
      const width = Math.max(0, monthEndPosition - position)

      // Get last day of current month for block end
      const monthLastDay = new Date(
        current.getFullYear(),
        current.getMonth() + 1,
        0
      )
      monthLastDay.setHours(23, 59, 59, 999)

      const monthName = current.toLocaleDateString("en-US", { month: "short" })
      const year = current.getFullYear()

      // Add year if it's January or if it's the first marker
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

      // Move to first day of next month
      current = new Date(nextMonth)
    }

    // Smart label visibility - show all labels for full year, only hide if blocks are very narrow
    markers.forEach((marker, idx) => {
      // Always show label if block width is sufficient (at least 7% for a month)
      // For full year view, all months should be ~8.33% wide, so all labels should show
      if (marker.width >= 7) {
        marker.showLabel = true
      } else if (idx === 0 || idx === markers.length - 1) {
        // Always show first and last labels even if narrow
        marker.showLabel = true
      } else {
        // For very narrow blocks (less than 7%), check spacing from previous
        const prevMarker = markers[idx - 1]
        const spacing =
          marker.position - (prevMarker.position + prevMarker.width)

        // Hide label only if very close to previous marker's end
        marker.showLabel = spacing >= 1 // At least 1% spacing needed
      }
    })

    return markers
  }, [dateRange])

  return (
    <div className="space-y-6 sm:space-y-8">
      {filteredTimelines.length === 0 ? (
        <div className="text-center py-12 sm:py-16 bg-card/50 dark:bg-gradient-to-br dark:from-[#271E37]/60 dark:to-[#1A1528]/60 backdrop-blur-md rounded-xl sm:rounded-2xl border border-border dark:border-[#8A6FA0]/30 shadow-xl">
          <div className="flex flex-col items-center gap-2 sm:gap-3">
            <Calendar className="w-10 h-10 sm:w-12 sm:h-12 text-accent/50 dark:text-[#8A6FA0]/50" />
            <p className="text-sm sm:text-base md:text-lg text-muted-foreground dark:text-white/70 font-medium px-4">
              No timeline data available for {currentYear}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-6 sm:space-y-8">
          {filteredTimelines.map((timeline) => {
            const isActive = timeline.is_active || isTimelineActive(timeline)
            return (
              <div
                key={`${timeline.program}-${timeline.year}`}
                className="bg-card/50 dark:bg-gradient-to-br dark:from-[#271E37]/80 dark:via-[#1A1528]/80 dark:to-[#271E37]/80 backdrop-blur-md rounded-xl sm:rounded-2xl border border-border dark:border-[#8A6FA0]/30 shadow-2xl overflow-hidden transition-all duration-300 hover:shadow-accent/20 dark:hover:shadow-[#8A6FA0]/20 hover:border-accent dark:hover:border-[#8A6FA0]/50"
              >
                {/* Program Header - Redesigned */}
                <div className="bg-muted/30 dark:bg-gradient-to-r dark:from-[#8A6FA0]/20 dark:via-[#8A6FA0]/10 dark:to-[#8A6FA0]/20 backdrop-blur-sm border-b border-border dark:border-[#8A6FA0]/30 p-4 sm:p-5 md:p-6">
                  <div className="flex items-center justify-between flex-wrap gap-3 sm:gap-4">
                    <div className="flex items-center gap-2 sm:gap-3 md:gap-4 flex-wrap">
                      <div className="relative">
                        <div
                          className={`px-3 sm:px-4 md:px-6 py-2 sm:py-2.5 md:py-3 rounded-md text-sm sm:text-base md:text-lg font-bold bg-accent dark:bg-[#8A6FA0] text-accent-foreground dark:text-white border-2 border-brand-highlight/30 dark:border-[#B899D6]/30 flex items-center gap-2 sm:gap-3`}
                        >
                          {getProgramLogo(timeline.program) && (
                            <div className="relative w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 flex-shrink-0 flex items-center justify-center">
                              <Image
                                src={getProgramLogo(timeline.program)}
                                alt={`${timeline.program} logo`}
                                width={32}
                                height={32}
                                className="object-contain w-full h-full"
                                loading="lazy"
                                quality={85}
                                onError={(e) => {
                                  // Hide on error
                                  e.currentTarget.style.display = "none"
                                }}
                              />
                            </div>
                          )}
                          <span className="whitespace-nowrap">
                            {timeline.program} {timeline.year}
                          </span>
                        </div>
                        {isActive && (
                          <div className="absolute -top-1 -right-1 w-3 h-3 sm:w-4 sm:h-4 bg-green-500 rounded-full animate-pulse"></div>
                        )}
                      </div>
                      {isActive && (
                        <div className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 bg-green-500/20 text-green-400 text-xs sm:text-sm rounded-md font-semibold border border-green-500/30">
                          <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-green-500 rounded-full animate-pulse"></div>
                          <span className="whitespace-nowrap">Active Now</span>
                        </div>
                      )}
                    </div>
                    {timeline.application_url && (
                      <a
                        href={timeline.application_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group px-3 sm:px-4 md:px-5 py-1.5 sm:py-2 md:py-2.5 bg-accent hover:bg-brand-highlight dark:bg-[#8A6FA0] dark:hover:bg-[#B899D6] text-accent-foreground dark:text-white text-xs sm:text-sm rounded-md transition-all duration-300 flex items-center gap-1.5 sm:gap-2 font-semibold border border-brand-highlight/30 dark:border-[#B899D6]/30 whitespace-nowrap"
                      >
                        Apply Now
                        <ExternalLink className="w-3 h-3 sm:w-4 sm:h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Gantt Chart with Swimlanes - Redesigned */}
                <div className="p-3 sm:p-4 md:p-6 overflow-x-auto">
                  <div className="relative bg-card/50 dark:bg-gradient-to-br dark:from-[#1A1528]/90 dark:to-[#271E37]/90 backdrop-blur-sm rounded-lg sm:rounded-xl border-2 border-border dark:border-[#8A6FA0]/40 shadow-2xl overflow-hidden min-w-[600px]">
                    {/* Timeline Header - Redesigned */}
                    <div className="relative bg-muted/30 dark:bg-gradient-to-r dark:from-[#271E37]/80 dark:via-[#1A1528]/80 dark:to-[#271E37]/80 border-b-2 border-border dark:border-[#8A6FA0]/40">
                      <div className="flex overflow-x-auto scrollbar-thin scrollbar-thumb-accent/50 dark:scrollbar-thumb-[#8A6FA0]/50 scrollbar-track-muted/50 dark:scrollbar-track-[#1A1528]/50">
                        {/* Empty space for swimlane labels */}
                        <div className="w-48 sm:w-56 md:w-64 flex-shrink-0 border-r-2 border-border dark:border-[#8A6FA0]/40 bg-muted/20 dark:bg-gradient-to-r dark:from-[#271E37]/90 dark:to-[#1A1528]/90 sticky left-0 z-20"></div>
                        {/* Month markers - Scrollable */}
                        <div
                          className="flex-1 relative h-12 sm:h-14 bg-muted/20 dark:bg-gradient-to-b dark:from-[#1A1528]/60 dark:to-[#271E37]/60"
                          style={{ minWidth: `${dateRange.totalDays * 2}px` }}
                        >
                          {/* Month blocks - alternating background for clarity */}
                          {(() => {
                            // Calculate today position for overlap detection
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
                              // Check if today marker is in this month block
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
                                      isEven
                                        ? "bg-muted/10 dark:bg-[#1A1528]/30"
                                        : "bg-muted/5 dark:bg-[#271E37]/20"
                                    } border-r border-border dark:border-[#8A6FA0]/30`}
                                  />

                                  {/* Month label - centered within the block, hidden if today marker overlaps */}
                                  {marker.showLabel && !todayInThisBlock && (
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[10px] sm:text-xs font-semibold text-foreground dark:text-white whitespace-nowrap px-2 sm:px-3 py-0.5 sm:py-1 bg-card dark:bg-[#271E37]/95 rounded-sm border border-border dark:border-[#8A6FA0]/50 shadow-sm z-10">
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
                                {/* Month boundary line - always visible */}
                                <div
                                  className="absolute top-0 bottom-0 w-0.5 bg-accent/50 dark:bg-[#8A6FA0]/50"
                                  style={{
                                    left: "0",
                                  }}
                                />
                              </div>
                            )
                          })}
                          {/* Today marker - Enhanced */}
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
                                  className="absolute top-0 bottom-0 w-1 bg-gradient-to-b from-red-500 to-red-600 z-40 shadow-lg shadow-red-500/50"
                                  style={{ left: `${todayPosition}%` }}
                                >
                                  {/* Red triangle pointing down */}
                                  <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 z-40">
                                    <div className="w-0 h-0 border-l-[6px] border-r-[6px] border-t-[8px] border-transparent border-t-red-500 drop-shadow-lg"></div>
                                  </div>
                                  {/* "Today" label - positioned above month label */}
                                  <div className="absolute -top-0.5 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-red-500 to-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded whitespace-nowrap shadow-lg border border-red-400/50 z-40">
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

                    {/* Swimlanes - Redesigned */}
                    <div className="divide-y divide-border dark:divide-[#8A6FA0]/20 overflow-x-auto scrollbar-thin scrollbar-thumb-accent/50 dark:scrollbar-thumb-[#8A6FA0]/50 scrollbar-track-muted/50 dark:scrollbar-track-[#1A1528]/50">
                      {timeline.phases.map((phase, phaseIdx) => {
                        const status = getPhaseStatus(phase)
                        const style = getPhaseStyle(phase)
                        const isActive = status === "active"
                        const isPast = status === "past"
                        const widthPercent = parseFloat(
                          style.width.replace("%", "")
                        )
                        // Ensure minimum width for visibility, but use calculated width for accuracy
                        const displayWidth = Math.max(widthPercent, 0.5) // Minimum 0.5% width

                        // Determine bar color based on phase type and status
                        let barColor = ""
                        let barGradient = ""
                        if (isActive) {
                          barColor = "bg-accent dark:bg-[#8A6FA0]"
                          barGradient = ""
                        } else if (isPast) {
                          barColor =
                            "bg-muted-foreground/70 dark:bg-[#533F67] opacity-70"
                          barGradient = ""
                        } else {
                          barColor = "bg-primary dark:bg-[#271E37] opacity-80"
                          barGradient = ""
                        }

                        return (
                          <div
                            key={phaseIdx}
                            className="relative h-16 flex items-center hover:bg-muted/30 dark:hover:bg-[#271E37]/30 transition-all duration-200 bg-muted/10 dark:bg-gradient-to-r dark:from-[#1A1528]/60 dark:to-[#271E37]/40"
                          >
                            {/* Swimlane Label - Redesigned */}
                            <div className="w-48 sm:w-56 md:w-64 flex-shrink-0 border-r-2 border-border dark:border-[#8A6FA0]/40 bg-muted/20 dark:bg-gradient-to-r dark:from-[#271E37]/80 dark:to-[#1A1528]/80 px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 h-full flex items-center sticky left-0 z-10">
                              <div className="flex items-center gap-2 sm:gap-3 w-full min-w-0">
                                <div
                                  className={`w-2 sm:w-3 h-8 sm:h-10 rounded-full flex-shrink-0 ${
                                    isActive
                                      ? "bg-accent dark:bg-[#8A6FA0]"
                                      : isPast
                                        ? "bg-muted-foreground dark:bg-[#533F67]"
                                        : "bg-primary dark:bg-[#271E37]"
                                  }`}
                                ></div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-bold text-[10px] sm:text-xs text-foreground dark:text-white leading-tight flex items-center gap-1.5 sm:gap-2">
                                    <span className="truncate">
                                      {phase.name}
                                    </span>
                                    {isActive && (
                                      <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-green-400 rounded-full animate-pulse flex-shrink-0"></span>
                                    )}
                                  </div>
                                  <div className="text-[9px] sm:text-[10px] text-muted-foreground dark:text-white/60 mt-0.5 sm:mt-1 flex items-center gap-1">
                                    <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3 flex-shrink-0" />
                                    <span className="truncate">
                                      {formatDate(new Date(phase.start_date))} -{" "}
                                      {formatDate(new Date(phase.end_date))}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Timeline Bar Area - Redesigned */}
                            <div
                              className="flex-1 relative h-full bg-muted/10 dark:bg-gradient-to-b dark:from-[#1A1528]/40 dark:to-[#271E37]/20"
                              style={{
                                minWidth: `${dateRange.totalDays * 2}px`,
                              }}
                            >
                              {/* Month blocks in swimlanes - matching header */}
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
                                        isEven
                                          ? "bg-muted/10 dark:bg-[#1A1528]/20"
                                          : "bg-muted/5 dark:bg-[#271E37]/10"
                                      } border-r border-border dark:border-[#8A6FA0]/20`}
                                    />
                                  </div>
                                )
                              })}

                              {/* Background grid lines - aligned with month boundaries */}
                              {monthMarkers.map((marker, idx) => (
                                <div
                                  key={`grid-${idx}`}
                                  className="absolute top-0 bottom-0 z-5"
                                  style={{
                                    left: `${marker.position}%`,
                                  }}
                                >
                                  <div className="absolute top-0 bottom-0 w-0.5 bg-accent/25 dark:bg-[#8A6FA0]/25" />
                                </div>
                              ))}

                              {/* Phase Bar - Enhanced with Tooltip */}
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div
                                    className={`absolute top-2 bottom-2 rounded-md flex items-center justify-center px-2 text-[9px] font-semibold text-white transition-all duration-300 cursor-pointer border-2 ${
                                      isActive
                                        ? `${barColor} ${barGradient} border-brand-highlight/50 dark:border-[#B899D6]/50 z-10`
                                        : isPast
                                          ? `${barColor} ${barGradient} border-muted-foreground/30 dark:border-[#6B4F7F]/30`
                                          : `${barColor} ${barGradient} border-primary/30 dark:border-[#3A2A4A]/30`
                                    }`}
                                    style={{
                                      left: style.left,
                                      width: `${displayWidth}%`,
                                      minWidth:
                                        displayWidth < 1 ? "30px" : "auto", // Only set minWidth for very small bars
                                    }}
                                  >
                                    <span className="whitespace-nowrap overflow-hidden text-ellipsis block w-full text-center leading-tight drop-shadow-md">
                                      {phase.name}
                                    </span>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent
                                  className="max-w-xs bg-popover dark:bg-[#271E37] border border-border dark:border-[#8A6FA0]/50 text-popover-foreground dark:text-white p-3 z-50"
                                  side="top"
                                >
                                  <div className="space-y-2">
                                    <div className="font-bold text-sm">
                                      {phase.name}
                                    </div>
                                    <div className="text-xs text-muted-foreground dark:text-white/80">
                                      {formatDate(new Date(phase.start_date))} -{" "}
                                      {formatDate(new Date(phase.end_date))}
                                    </div>
                                    {phase.description && (
                                      <div className="text-xs text-muted-foreground dark:text-white/70 leading-relaxed pt-1 border-t border-border dark:border-[#8A6FA0]/30">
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

                {/* Phase details - Redesigned */}
                <div className="px-3 sm:px-4 md:px-6 pb-4 sm:pb-5 md:pb-6">
                  <details className="group">
                    <summary className="cursor-pointer text-xs sm:text-sm font-semibold text-muted-foreground dark:text-white/80 hover:text-foreground dark:hover:text-white transition-all duration-300 mb-3 sm:mb-4 py-2 sm:py-2.5 md:py-3 px-3 sm:px-4 rounded-md hover:bg-muted/50 dark:hover:bg-[#271E37]/60 border border-border dark:border-[#8A6FA0]/30 hover:border-accent dark:hover:border-[#8A6FA0]/50 inline-flex items-center gap-1.5 sm:gap-2">
                      <ChevronDown className="w-3 h-3 sm:w-4 sm:h-4 group-open:rotate-180 transition-transform duration-300 flex-shrink-0" />
                      <span>
                        View detailed phase information (
                        {timeline.phases.length} phases)
                      </span>
                    </summary>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mt-3 sm:mt-4">
                      {timeline.phases.map((phase, phaseIdx) => {
                        const status = getPhaseStatus(phase)
                        const isActive = status === "active"
                        const isPast = status === "past"
                        return (
                          <div
                            key={phaseIdx}
                            className={`p-3 sm:p-4 md:p-5 rounded-md border-2 transition-all duration-300 ${
                              isActive
                                ? "bg-accent/20 dark:bg-[#8A6FA0]/20 border-accent/50 dark:border-[#8A6FA0]/50"
                                : isPast
                                  ? "bg-card/50 dark:bg-[#271E37]/60 border-muted-foreground/40 dark:border-[#533F67]/40 hover:border-muted-foreground/60 dark:hover:border-[#533F67]/60"
                                  : "bg-card/50 dark:bg-[#271E37]/60 border-border dark:border-[#8A6FA0]/30 hover:border-accent dark:hover:border-[#8A6FA0]/50"
                            }`}
                          >
                            <div className="flex items-start justify-between mb-2 sm:mb-3">
                              <div className="font-bold text-foreground dark:text-white text-xs sm:text-sm flex-1 min-w-0 pr-2">
                                {phase.name}
                              </div>
                              {isActive && (
                                <div className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 bg-green-500/20 text-green-400 text-[10px] sm:text-xs rounded-md font-semibold border border-green-500/30 flex-shrink-0">
                                  <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></div>
                                  <span className="whitespace-nowrap">
                                    Active
                                  </span>
                                </div>
                              )}
                              {isPast && (
                                <CheckCircle2 className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground dark:text-[#533F67] flex-shrink-0" />
                              )}
                              {status === "upcoming" && (
                                <Circle className="w-3 h-3 sm:w-4 sm:h-4 text-accent dark:text-[#8A6FA0] flex-shrink-0" />
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 sm:gap-2 text-muted-foreground dark:text-white/70 text-[10px] sm:text-xs mb-2 sm:mb-3 font-medium bg-muted/50 dark:bg-[#1A1528]/40 px-2 sm:px-3 py-1.5 sm:py-2 rounded-md border border-border dark:border-[#8A6FA0]/20">
                              <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-accent dark:text-[#B899D6] flex-shrink-0" />
                              <span className="truncate">
                                {formatDate(new Date(phase.start_date))} -{" "}
                                {formatDate(new Date(phase.end_date))}
                              </span>
                            </div>
                            {phase.description && (
                              <div className="text-muted-foreground dark:text-white/60 hover:text-foreground dark:hover:text-white/80 text-[10px] sm:text-xs leading-relaxed bg-muted/50 dark:bg-[#1A1528]/40 hover:bg-muted dark:hover:bg-[#1A1528]/60 p-2 sm:p-3 rounded-md border border-border dark:border-[#8A6FA0]/10 hover:border-accent dark:hover:border-[#8A6FA0]/30 transition-all duration-300 cursor-default">
                                {phase.description}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </details>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
})

function TimelinePageContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [timelines, setTimelines] = useState<ProgramTimeline[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Get selected program from URL params
  const selectedProgram = searchParams.get("program") || null

  // Available programs (predefined list)
  const availablePrograms = ["GSoC", "LFX", "SoB", "ESoC"]

  // Function to update URL params - memoized for performance
  const updateProgramFilter = useCallback(
    (program: string | null) => {
      const params = new URLSearchParams(searchParams.toString())
      if (program) {
        params.set("program", program)
      } else {
        params.delete("program")
      }
      router.push(`${pathname}?${params.toString()}`)
    },
    [searchParams, router, pathname]
  )

  useEffect(() => {
    let isMounted = true
    const abortController = new AbortController()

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

        // Only update state if component is still mounted and not aborted
        if (isMounted && !abortController.signal.aborted) {
          if (process.env.NODE_ENV === "development") {
            console.log(
              "Timeline data loaded:",
              data.timelines.length,
              "timelines"
            )
          }
          setTimelines(data.timelines || [])
        }
      } catch (err) {
        // Only update state if component is still mounted and not aborted
        if (isMounted && !abortController.signal.aborted) {
          const errorMessage =
            err instanceof Error ? err.message : "Failed to load timelines"
          setError(errorMessage)
          if (process.env.NODE_ENV === "development") {
            console.error("Error loading timelines:", err)
          }
          setTimelines([])
        }
      } finally {
        if (isMounted && !abortController.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadTimelines()

    return () => {
      isMounted = false
      abortController.abort()
    }
  }, [searchParams])

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <div className="mb-6 sm:mb-8 bg-card/50 dark:bg-gradient-to-r dark:from-[#271E37]/40 dark:via-[#1A1528]/40 dark:to-[#271E37]/40 backdrop-blur-md rounded-xl sm:rounded-2xl p-4 sm:p-5 md:p-6 border border-border dark:border-[#8A6FA0]/30 shadow-xl">
        <div className="flex items-center gap-3 sm:gap-4 mb-2 sm:mb-3">
          <div className="p-2 sm:p-3 bg-gradient-to-br from-accent/30 to-brand-highlight/20 dark:from-[#8A6FA0]/30 dark:to-[#B899D6]/20 rounded-lg sm:rounded-xl border border-accent/40 dark:border-[#8A6FA0]/40 shadow-lg flex-shrink-0">
            <Calendar className="w-6 h-6 sm:w-8 sm:h-8 text-accent dark:text-[#B899D6]" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-1">
              <span className="bg-gradient-to-r from-foreground via-[#8A6FA0] to-foreground dark:from-white dark:via-[#B899D6] dark:to-white bg-clip-text text-transparent">
                Program Timeline
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground dark:text-white/70">
              View application periods, proposal deadlines, and coding phases
              for all mentorship programs
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-red-50 dark:bg-red-900/20 backdrop-blur-sm border border-red-200 dark:border-red-800/50 rounded-lg text-xs sm:text-sm text-red-700 dark:text-red-200">
          {error}
        </div>
      )}

      {/* Program Selector - Redesigned */}
      {!loading && (
        <div className="mb-4 sm:mb-6 bg-card/50 dark:bg-gradient-to-r dark:from-[#271E37]/60 dark:via-[#1A1528]/60 dark:to-[#271E37]/60 backdrop-blur-md rounded-lg sm:rounded-xl p-3 sm:p-4 border border-border dark:border-[#8A6FA0]/30 shadow-xl">
          <div className="flex flex-wrap gap-2 sm:gap-3 items-center">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <div className="w-1 h-4 sm:h-6 bg-gradient-to-b from-accent to-brand-highlight dark:from-[#8A6FA0] dark:to-[#B899D6] rounded-full"></div>
              <span className="text-foreground dark:text-white/80 text-xs sm:text-sm font-semibold">
                Filter by Program:
              </span>
            </div>
            <button
              onClick={() => updateProgramFilter(null)}
              className={`px-3 sm:px-4 md:px-5 py-1.5 sm:py-2 md:py-2.5 rounded-md font-semibold text-xs sm:text-sm transition-all duration-300 ${
                !selectedProgram
                  ? "bg-accent dark:bg-[#8A6FA0] text-accent-foreground dark:text-white"
                  : "bg-muted/50 dark:bg-[#1A1528]/80 text-foreground dark:text-white/70 hover:bg-muted dark:hover:bg-[#271E37]/80 hover:text-foreground dark:hover:text-white border border-border dark:border-[#8A6FA0]/20 hover:border-accent dark:hover:border-[#8A6FA0]/40"
              }`}
            >
              All Programs
            </button>
            {availablePrograms.map((program) => (
              <button
                key={program}
                onClick={() => updateProgramFilter(program)}
                className={`px-3 sm:px-4 md:px-5 py-1.5 sm:py-2 md:py-2.5 rounded-md font-semibold text-xs sm:text-sm transition-all duration-300 ${
                  selectedProgram === program
                    ? "bg-accent dark:bg-[#8A6FA0] text-accent-foreground dark:text-white"
                    : "bg-muted/50 dark:bg-[#1A1528]/80 text-foreground dark:text-white/70 hover:bg-muted dark:hover:bg-[#271E37]/80 hover:text-foreground dark:hover:text-white border border-border dark:border-[#8A6FA0]/20 hover:border-accent dark:hover:border-[#8A6FA0]/40"
                }`}
              >
                {program}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-8 sm:py-12">
          <div className="inline-block animate-spin rounded-full h-6 w-6 sm:h-8 sm:w-8 border-b-2 border-accent dark:border-[#8A6FA0]"></div>
          <p className="mt-3 sm:mt-4 text-sm sm:text-base text-muted-foreground dark:text-white/70">
            Loading timelines...
          </p>
        </div>
      ) : (
        <GanttChart timelines={timelines} />
      )}
    </div>
  )
}

export default function TimelinePage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-accent dark:border-[#8A6FA0]"></div>
            <p className="mt-4 text-muted-foreground dark:text-white/70">
              Loading timelines...
            </p>
          </div>
        </div>
      }
    >
      <TimelinePageContent />
    </Suspense>
  )
}
