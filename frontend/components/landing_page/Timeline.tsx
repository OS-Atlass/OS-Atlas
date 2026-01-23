"use client"

import { useState, useEffect, useMemo, memo } from "react"
import Image from "next/image"
import {
  Calendar,
  ChevronDown,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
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

// Calculate days between dates
function daysBetween(date1: Date, date2: Date): number {
  const oneDay = 24 * 60 * 60 * 1000
  return Math.round((date2.getTime() - date1.getTime()) / oneDay)
}

// Get phase status
function getPhaseStatus(phase: Phase): "upcoming" | "active" | "past" {
  const now = new Date()
  now.setHours(0, 0, 0, 0)

  const start = new Date(phase.start_date)
  start.setHours(0, 0, 0, 0)

  const end = new Date(phase.end_date)
  end.setHours(23, 59, 59, 999)

  if (now.getTime() < start.getTime()) return "upcoming"
  if (now.getTime() >= start.getTime() && now.getTime() <= end.getTime())
    return "active"
  return "past"
}

// Check if timeline has any currently active phase
function isTimelineActive(timeline: ProgramTimeline): boolean {
  return timeline.phases.some((phase) => getPhaseStatus(phase) === "active")
}

// Gantt Chart Component
const GanttChart = memo(function GanttChart({
  timelines,
  year,
}: {
  timelines: ProgramTimeline[]
  year: number
}) {
  const filteredTimelines = useMemo(() => {
    return timelines.filter((t) => t.year === year)
  }, [timelines, year])

  // Use full year for range (Jan 1 - Dec 31)
  const dateRange = useMemo(() => {
    const start = new Date(year, 0, 1)
    start.setHours(0, 0, 0, 0)
    const end = new Date(year, 11, 31)
    end.setHours(23, 59, 59, 999)

    const totalDays = daysBetween(start, end)
    return { start, end, totalDays }
  }, [year])

  const getPhaseStyle = (phase: Phase) => {
    const phaseStart = new Date(phase.start_date)
    phaseStart.setHours(0, 0, 0, 0)
    const phaseEnd = new Date(phase.end_date)
    phaseEnd.setHours(0, 0, 0, 0)

    const daysFromStart = daysBetween(dateRange.start, phaseStart)
    const phaseDuration = daysBetween(phaseStart, phaseEnd) + 1

    const leftPercent = (daysFromStart / dateRange.totalDays) * 100
    const widthPercent = (phaseDuration / dateRange.totalDays) * 100

    return {
      left: `${Math.max(0, Math.min(100, leftPercent))}%`,
      width: `${Math.max(0.7, Math.min(100, widthPercent))}%`, // Slightly min-width increase
    }
  }

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    })
  }

  // Generate month markers
  const monthMarkers = useMemo(() => {
    const markers = []
    const start = new Date(dateRange.start)
    let current = new Date(start)

    // Iterate through months until end of year
    while (current.getFullYear() === year) {
      const monthStart = new Date(current.getFullYear(), current.getMonth(), 1)
      const nextMonth = new Date(
        current.getFullYear(),
        current.getMonth() + 1,
        1
      )
      const daysFromStart = daysBetween(dateRange.start, monthStart)

      // Calculate width based on days in this month
      // (Simple approx: 1/12th or accurate days)
      const daysInMonth = daysBetween(monthStart, nextMonth)

      const position = (daysFromStart / dateRange.totalDays) * 100
      const width = (daysInMonth / dateRange.totalDays) * 100

      markers.push({
        month: monthStart.toLocaleDateString("en-US", { month: "short" }),
        position,
        width,
      })
      current = nextMonth
    }
    return markers
  }, [dateRange, year])

  return (
    <div className="space-y-8">
      {filteredTimelines.length === 0 ? (
        <div className="text-center py-20 bg-zinc-900/50 backdrop-blur-md rounded-2xl border border-white/10 shadow-2xl">
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 bg-white/5 rounded-full ring-1 ring-white/10">
              <Calendar className="w-8 h-8 text-cyan-400" />
            </div>
            <p className="text-zinc-400 font-medium px-4">
              No timeline data available for {year}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {filteredTimelines.map((timeline) => {
            const isActive = timeline.is_active || isTimelineActive(timeline)
            return (
              <div
                key={`${timeline.program}-${timeline.year}`}
                className="group relative bg-[#09090b] backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl overflow-hidden hover:border-cyan-500/30 transition-all duration-500"
              >
                {/* Decorative glow */}
                <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-cyan-500/5 blur-[100px] rounded-full pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

                {/* Program Header */}
                <div className="relative border-b border-white/5 bg-white/[0.02] p-6 lg:p-8">
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <div className="flex items-center gap-4">
                      {/* Logo Container */}
                      <div className="relative w-12 h-12 flex items-center justify-center p-1">
                        {getProgramLogo(timeline.program) && (
                          <Image
                            src={getProgramLogo(timeline.program)}
                            alt={`${timeline.program} logo`}
                            width={40}
                            height={40}
                            className="object-contain w-full h-full"
                          />
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-3">
                          <h3 className="text-xl font-bold text-white tracking-tight">
                            {timeline.program}
                            <span className="ml-2 text-zinc-500 font-medium text-lg">
                              {timeline.year}
                            </span>
                          </h3>
                          {isActive && (
                            <span className="flex h-2 w-2 relative">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span
                            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                              isActive
                                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                : "bg-zinc-800 text-zinc-400 border-zinc-700"
                            }`}
                          >
                            {isActive ? "Active Now" : "Currently Inactive"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {timeline.application_url && (
                      <a
                        href={timeline.application_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-5 py-2.5 bg-white text-black hover:bg-cyan-50 font-semibold text-sm rounded-lg transition-all flex items-center gap-2 shadow-lg shadow-white/5 hover:shadow-cyan-500/20"
                      >
                        Visit Website
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Gantt Area */}
                <div className="p-6 lg:p-8 overflow-x-auto">
                  <div className="min-w-[800px]">
                    {/* Month Header */}
                    <div className="flex mb-6 border-b border-white/5 pb-2">
                      <div className="w-1/4 font-medium text-sm text-zinc-500 pl-4">
                        Phase
                      </div>
                      <div className="flex-1 relative h-6">
                        {monthMarkers.map((m, i) => (
                          <div
                            key={i}
                            className="absolute top-0 text-[10px] uppercase font-bold text-zinc-600 tracking-wider text-center border-l border-white/5 first:border-l-0"
                            style={{
                              left: `${m.position}%`,
                              width: `${m.width}%`,
                            }}
                          >
                            {m.month}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Swimlanes */}
                    <div className="space-y-3 relative">
                      {/* Today Marker */}
                      {(() => {
                        const today = new Date()
                        const start = new Date(year, 0, 1)
                        const end = new Date(year, 11, 31)
                        if (today >= start && today <= end) {
                          const pos =
                            (daysBetween(start, today) / dateRange.totalDays) *
                            100
                          return (
                            <div
                              className="absolute top-0 bottom-0 w-px bg-cyan-500 z-20 pointer-events-none"
                              style={{ left: `calc(25% + ${pos * 0.75}%)` }} // Adjust for 25% sidebar
                            >
                              <div className="absolute -top-1.5 -translate-x-1/2 w-3 h-3 bg-cyan-500 rounded-full shadow-[0_0_10px_rgba(6,182,212,0.5)]" />
                            </div>
                          )
                        }
                        return null
                      })()}

                      {timeline.phases.map((phase, idx) => {
                        const status = getPhaseStatus(phase)
                        const style = getPhaseStyle(phase)

                        let barClass = ""
                        if (status === "active") {
                          barClass =
                            "bg-gradient-to-r from-cyan-500 to-blue-600 shadow-[0_0_20px_rgba(6,182,212,0.3)] ring-1 ring-white/20"
                        } else if (status === "past") {
                          barClass =
                            "bg-zinc-800 border border-white/5 opacity-60"
                        } else {
                          barClass =
                            "bg-zinc-700 border border-white/10 opacity-80"
                        }

                        return (
                          <div
                            key={idx}
                            className="flex items-center group/row"
                          >
                            <div className="w-1/4 pr-4 min-w-[200px]">
                              <div
                                className="font-medium text-sm text-zinc-300 truncate"
                                title={phase.name}
                              >
                                {phase.name}
                              </div>
                              <div className="text-xs text-zinc-500 font-mono mt-0.5">
                                {formatDate(new Date(phase.start_date))} -{" "}
                                {formatDate(new Date(phase.end_date))}
                              </div>
                            </div>

                            <div className="flex-1 relative h-10 rounded-lg bg-white/[0.02] border border-white/5">
                              {/* Grid lines inside row */}
                              {monthMarkers.map((m, i) => (
                                <div
                                  key={i}
                                  className="absolute top-0 bottom-0 border-l border-white/5 first:border-0"
                                  style={{ left: `${m.position}%` }}
                                />
                              ))}

                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div
                                    className={`absolute top-2 bottom-2 rounded-md ${barClass} transition-all duration-300 cursor-pointer hover:brightness-110 flex items-center justify-center px-2 overflow-hidden`}
                                    style={{
                                      left: `${parseFloat(style.left)}%`,
                                      width: `${parseFloat(style.width)}%`,
                                    }}
                                  >
                                    <span className="text-[10px] font-bold text-white whitespace-nowrap truncate drop-shadow-md">
                                      {phase.name}
                                    </span>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent className="bg-zinc-900 border-zinc-800 text-zinc-300">
                                  <div className="font-bold text-white mb-1">
                                    {phase.name}
                                  </div>
                                  <div className="text-xs opacity-70">
                                    {formatDate(new Date(phase.start_date))} -{" "}
                                    {formatDate(new Date(phase.end_date))}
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

                {/* Footer Details */}
                <details className="group/details w-full">
                  <summary className="flex items-center justify-center gap-2 w-full p-4 cursor-pointer list-none text-sm font-medium text-zinc-400 hover:text-white hover:bg-white/5 transition-all duration-300 border-t border-white/5">
                    <span className="uppercase tracking-wider text-xs">
                      View Phase Schedule
                    </span>
                    <ChevronDown className="w-4 h-4 group-open/details:rotate-180 transition-transform duration-300" />
                  </summary>

                  <div className="px-6 pb-6 pt-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {timeline.phases.map((phase, pIdx) => {
                        const status = getPhaseStatus(phase)
                        const isActive = status === "active"
                        const isPast = status === "past"

                        return (
                          <div
                            key={pIdx}
                            className={`relative p-5 rounded-xl border transition-all duration-300 flex flex-col gap-3 ${
                              isActive
                                ? "bg-gradient-to-br from-cyan-950/30 to-blue-950/10 border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.1)]"
                                : isPast
                                  ? "bg-black/20 border-white/5 opacity-60 hover:opacity-100"
                                  : "bg-white/5 border-white/10 hover:border-white/20 hover:bg-white/10"
                            }`}
                          >
                            <div className="flex justify-between items-start gap-4">
                              <h4
                                className={`font-semibold text-sm leading-tight ${isActive ? "text-cyan-100" : "text-zinc-200"}`}
                              >
                                {phase.name}
                              </h4>
                              {isActive && (
                                <span className="shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-500/30 text-[10px] font-bold text-cyan-400 uppercase tracking-wide">
                                  <span className="relative flex h-1.5 w-1.5">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-cyan-500"></span>
                                  </span>
                                  Active
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 text-xs text-zinc-400 bg-black/20 w-fit px-2 py-1 rounded-md border border-white/5">
                              <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                              <span>
                                {formatDate(new Date(phase.start_date))} —{" "}
                                {formatDate(new Date(phase.end_date))}
                              </span>
                            </div>

                            {phase.description && (
                              <p className="text-xs text-zinc-400 leading-relaxed border-t border-white/5 pt-3 mt-auto">
                                {phase.description}
                              </p>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </details>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
})

export default function Timeline() {
  const [timelines, setTimelines] = useState<ProgramTimeline[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedYear, setSelectedYear] = useState<number>(
    new Date().getFullYear()
  )
  const [selectedProgram, setSelectedProgram] = useState<string | null>(null)

  useEffect(() => {
    const loadTimelines = async () => {
      try {
        setLoading(true)
        const data = await fetchTimelines({ year: selectedYear })
        const fetchedTimelines = data.timelines || []
        setTimelines(fetchedTimelines)

        if (fetchedTimelines.length > 0) {
          setSelectedProgram((prev) => {
            const exists = fetchedTimelines.some((t) => t.program === prev)
            return exists ? prev : fetchedTimelines[0].program
          })
        } else {
          setSelectedProgram(null)
        }
      } catch (err) {
        console.error("Error loading timelines:", err)
      } finally {
        setLoading(false)
      }
    }

    loadTimelines()
  }, [selectedYear])

  const displayedTimelines = timelines.filter(
    (t) => t.program === selectedProgram
  )

  return (
    <section className="py-24 relative">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col items-center justify-center gap-8 mb-16 text-center">
          <div className="space-y-4 max-w-2xl">
            <h2 className="text-4xl md:text-5xl font-black text-white mb-4 tracking-tight">
              Program Timeline
            </h2>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">
              Stay ahead of deadlines. Track application periods, coding phases,
              and results announcements for all major open source programs in{" "}
              {selectedYear}.
            </p>
          </div>

          {/* Year Selector */}
          <div className="flex items-center gap-1 bg-white/5 p-1.5 rounded-xl border border-white/10 backdrop-blur-sm">
            <button
              onClick={() => setSelectedYear(selectedYear - 1)}
              className="p-2 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-white transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="px-4 py-1 font-mono text-xl font-bold text-white tracking-widest">
              {selectedYear}
            </div>
            <button
              onClick={() => setSelectedYear(selectedYear + 1)}
              className="p-2 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-white transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Program Selector */}
        {!loading && timelines.length > 0 && (
          <div className="flex justify-center mb-12">
            <div className="inline-flex items-center p-2 gap-6 bg-zinc-900/80 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl">
              {timelines.map((t) => {
                const isSelected = selectedProgram === t.program
                return (
                  <button
                    key={t.program}
                    onClick={() => setSelectedProgram(t.program)}
                    title={t.program}
                    className={`
                      relative flex items-center justify-center p-3 rounded-xl transition-all duration-300
                      ${
                        isSelected
                          ? "bg-zinc-800 shadow-xl ring-1 ring-white/10 translate-y-[1px]"
                          : "hover:bg-white/5"
                      }
                    `}
                  >
                    {getProgramLogo(t.program) && (
                      <div
                        className={`relative w-6 h-6 transition-all duration-300 ${
                          isSelected
                            ? "opacity-100 scale-110 rotate-0"
                            : "opacity-40 grayscale scale-100"
                        }`}
                      >
                        <Image
                          src={getProgramLogo(t.program)}
                          alt={`${t.program} logo`}
                          width={24}
                          height={24}
                          className="object-contain w-full h-full"
                        />
                      </div>
                    )}

                    {/* Active Indicator Dot removed */}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {loading ? (
          <div className="h-96 flex flex-col items-center justify-center gap-4 border border-dashed border-zinc-800 rounded-3xl bg-zinc-900/20">
            <div className="w-10 h-10 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
            <p className="text-zinc-500 font-mono text-sm animate-pulse">
              SYNCING TIMELINE_DATA...
            </p>
          </div>
        ) : (
          <GanttChart timelines={displayedTimelines} year={selectedYear} />
        )}
      </div>
    </section>
  )
}
