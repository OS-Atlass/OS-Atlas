import { useMemo, memo } from "react"
import Image from "next/image"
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

export const GanttView = memo(function GanttView({
    timelines,
}: {
    timelines: ProgramTimeline[]
}) {
    const currentYear = new Date().getFullYear()

    const filteredTimelines = useMemo(() => {
        return timelines.filter((t) => t.year === currentYear)
    }, [timelines, currentYear])

    const dateRange = useMemo(() => {
        const start = new Date(currentYear, 0, 1)
        start.setHours(0, 0, 0, 0)
        const end = new Date(currentYear, 11, 31)
        end.setHours(23, 59, 59, 999)

        const totalDays = daysBetween(start, end)
        return { start, end, totalDays }
    }, [currentYear])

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
                <div className="text-center py-20 md:py-32 bg-[#1A1528]/60 backdrop-blur-xl rounded-3xl border border-white/5">
                    <div className="flex flex-col items-center gap-5">
                        <Calendar className="w-20 h-20 md:w-24 md:h-24 text-white/20" />
                        <div>
                            <p className="text-white text-xl md:text-2xl font-bold mb-2">No Timeline Data Available</p>
                            <p className="text-white/40 text-sm md:text-base">
                                No timeline data available for {currentYear}
                            </p>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="space-y-6 md:space-y-8">
                    {filteredTimelines.map((timeline) => {
                        const isActive = timeline.is_active || isTimelineActive(timeline)
                        return (
                            <div
                                key={`${timeline.program}-${timeline.year}`}
                                className="group bg-[#1A1528]/60 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/5 overflow-hidden transition-all duration-300 hover:border-white/10"
                            >
                                {/* Program Header */}
                                <div className="relative bg-[#1A1528]/80 backdrop-blur-xl border-b border-white/5 p-5 md:p-6">
                                    <div className="flex items-center justify-between flex-wrap gap-4">
                                        <div className="flex items-center gap-4 flex-wrap">
                                            <div className="relative">
                                                <div className="relative px-4 md:px-5 py-2 md:py-2.5 rounded-lg text-sm md:text-base font-semibold bg-[#1A1528] text-white border border-white/5 flex items-center gap-3 hover:border-white/10 transition-all duration-200">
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
                                                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full animate-pulse border-2 border-white/20"></div>
                                                )}
                                            </div>
                                            {isActive && (
                                                <div className="flex items-center gap-2 px-3 md:px-4 py-1.5 bg-green-500/10 text-green-400 text-xs rounded-lg font-semibold border border-green-500/20">
                                                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                                    <span>Active</span>
                                                </div>
                                            )}
                                        </div>
                                        {timeline.application_url && (
                                            <a
                                                href={timeline.application_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="group/btn px-4 md:px-5 py-2 md:py-2.5 bg-[#8b5cf6] text-white text-sm rounded-lg transition-all duration-200 flex items-center gap-2 font-semibold border border-[#b026ff]/50 shadow-md shadow-[#8b5cf6]/20 hover:shadow-lg hover:shadow-[#8b5cf6]/30 hover:scale-105"
                                            >
                                                <span>Apply Now</span>
                                                <ExternalLink className="w-4 h-4 text-white/90 group-hover/btn:text-white transition-colors" />
                                            </a>
                                        )}
                                    </div>
                                </div>

                                {/* Gantt Chart with Swimlanes */}
                                <div className="p-4 md:p-6">
                                    <div className="relative bg-[#1A1528]/60 backdrop-blur-xl rounded-xl md:rounded-2xl border border-white/5 overflow-hidden hover:border-white/10 transition-all">
                                        {/* Timeline Header */}
                                        <div className="relative bg-[#1A1528]/80 border-b border-white/5">
                                            <div className="flex overflow-x-auto scrollbar-thin scrollbar-thumb-[#b026ff]/30 scrollbar-track-[#0A0416]/50">
                                                {/* Empty space for swimlane labels */}
                                                <div className="w-72 flex-shrink-0 border-r border-white/5 bg-[#1A1528]/80 sticky left-0 z-20 flex items-center px-4">
                                                    <span className="text-xs font-bold text-white/50 uppercase tracking-wider">Phase</span>
                                                </div>
                                                {/* Month markers - Scrollable */}
                                                <div
                                                    className="flex-1 relative h-12 bg-[#0A0416]/40"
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
                                                                        className={`absolute top-0 bottom-0 w-full ${isEven
                                                                                ? "bg-[#1A1528]/20"
                                                                                : "bg-[#0A0416]/20"
                                                                            } border-r border-[#b026ff]/10`}
                                                                    />

                                                                    {/* Month label */}
                                                                    {marker.showLabel && !todayInThisBlock && (
                                                                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-xs font-bold text-white/70 whitespace-nowrap px-3 py-1 bg-[#1A1528] backdrop-blur-sm rounded-lg border border-white/5 z-10">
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
                                                                    className="absolute top-0 bottom-0 w-px bg-[#b026ff]/20"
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
                                        <div className="divide-y divide-[#b026ff]/20 overflow-x-auto scrollbar-thin scrollbar-thumb-[#b026ff]/30 scrollbar-track-[#0A0416]/50">
                                            {timeline.phases.map((phase, phaseIdx) => {
                                                const status = getPhaseStatus(phase)
                                                const style = getPhaseStyle(phase)
                                                const isActive = status === "active"
                                                const isPast = status === "past"
                                                const widthPercent = parseFloat(
                                                    style.width.replace("%", "")
                                                )
                                                const displayWidth = Math.max(widthPercent, 0.5)

                                                let barColor = ""
                                                if (isActive) {
                                                    barColor = "bg-gradient-to-r from-[#b026ff] to-[#c084fc]"
                                                } else if (isPast) {
                                                    barColor = "bg-white/10"
                                                } else {
                                                    barColor = "bg-white/5"
                                                }

                                                return (
                                                    <div
                                                        key={phaseIdx}
                                                        className="relative h-16 flex items-center hover:bg-[#1A1528]/30 transition-all duration-200 bg-[#0A0416]/40"
                                                    >
                                                        {/* Swimlane Label */}
                                                        <div className="w-72 flex-shrink-0 border-r border-white/5 bg-[#1A1528]/80 px-4 py-2 h-full flex items-center sticky left-0 z-10">
                                                            <div className="flex items-center gap-3 w-full">
                                                                <div
                                                                    className={`w-3 h-10 rounded-full flex-shrink-0 ${isActive
                                                                            ? "bg-[#b026ff]"
                                                                            : isPast
                                                                                ? "bg-white/20"
                                                                                : "bg-white/10"
                                                                        }`}
                                                                ></div>
                                                                <div className="flex-1 min-w-0">
                                                                    <div className="font-semibold text-xs md:text-sm text-white leading-tight flex items-center gap-2">
                                                                        <span className="truncate">{phase.name}</span>
                                                                        {isActive && (
                                                                            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse flex-shrink-0"></span>
                                                                        )}
                                                                    </div>
                                                                    <div className="text-[10px] md:text-xs text-white/50 mt-1 flex items-center gap-1.5">
                                                                        <Clock className="w-3 h-3 text-[#b026ff]/60" />
                                                                        <span className="font-mono">
                                                                            {formatDate(
                                                                                new Date(phase.start_date)
                                                                            )} - {formatDate(new Date(phase.end_date))}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Timeline Bar Area */}
                                                        <div
                                                            className="flex-1 relative h-full bg-[#0A0416]/30"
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
                                                                            className={`absolute top-0 bottom-0 w-full ${isEven
                                                                                    ? "bg-[#1A1528]/15"
                                                                                    : "bg-[#0A0416]/10"
                                                                                } border-r border-[#b026ff]/10`}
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
                                                                    <div className="absolute top-0 bottom-0 w-px bg-[#b026ff]/15" />
                                                                </div>
                                                            ))}

                                                            {/* Phase Bar */}
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <div
                                                                        className={`absolute top-2 bottom-2 rounded-lg flex items-center justify-center px-2 text-[9px] md:text-[10px] font-semibold text-white transition-all duration-200 cursor-pointer border ${isActive
                                                                                ? `${barColor} border-[#b026ff]/30 z-10`
                                                                                : isPast
                                                                                    ? `${barColor} border-white/10 hover:border-white/20`
                                                                                    : `${barColor} border-white/5 hover:border-white/10`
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
                                                                    className="max-w-sm bg-[#1A1528] border border-white/10 text-white p-4 z-50 shadow-xl backdrop-blur-sm"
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
                                                                        <div className="text-xs text-white/60 font-mono bg-[#0A0416]/40 px-3 py-2 rounded border border-white/5">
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
                                        <summary className="cursor-pointer text-sm font-semibold text-white/80 hover:text-white transition-all duration-200 mb-4 py-3 px-4 rounded-lg hover:bg-[#1A1528]/60 border border-white/5 hover:border-white/10 inline-flex items-center gap-2 bg-[#1A1528]/40">
                                            <ChevronDown className="w-4 h-4 text-white/40 group-open:rotate-180 transition-transform duration-200" />
                                            <span>
                                                View Detailed Phase Information
                                            </span>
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
                                                        className={`p-4 md:p-5 rounded-lg border transition-all duration-200 hover:bg-[#1A1528]/60 ${isActive
                                                                ? "bg-[#1A1528] border-white/10 hover:border-white/20"
                                                                : isPast
                                                                    ? "bg-[#1A1528]/40 border-white/5 hover:border-white/10"
                                                                    : "bg-[#1A1528]/40 border-white/5 hover:border-white/10"
                                                            }`}
                                                    >
                                                        <div className="flex items-start justify-between mb-3">
                                                            <div className="font-semibold text-white text-sm flex-1 pr-2">
                                                                {phase.name}
                                                            </div>
                                                            {isActive && (
                                                                <div className="flex items-center gap-1.5 px-2 py-1 bg-green-500/10 text-green-400 text-xs rounded border border-green-500/20 flex-shrink-0">
                                                                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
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
                                                        <div className="flex items-center gap-2 text-white/50 text-xs mb-3 font-mono bg-[#0A0416]/40 px-3 py-1.5 rounded border border-white/5">
                                                            <Calendar className="w-3.5 h-3.5 text-white/30" />
                                                            <span>
                                                                {formatDate(new Date(phase.start_date))} -{" "}
                                                                {formatDate(new Date(phase.end_date))}
                                                            </span>
                                                        </div>
                                                        {phase.description && (
                                                            <div className="text-white/50 text-xs leading-relaxed bg-[#0A0416]/40 p-3 rounded border border-white/10">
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
