"use client"

import { useState, useMemo } from "react"
import { ChevronLeft, ChevronRight, X, Plus, ExternalLink } from "lucide-react"
import { ProgramTimeline, Phase } from "@/lib/api"

// Program colors
const getProgramColor = (program: string) => {
  switch (program) {
    case "GSoC":
      return {
        bg: "bg-[#4285F4]",
        text: "text-[#4285F4]",
        border: "border-[#4285F4]",
        gradient: "from-[#4285F4] to-[#34A853]",
      }
    case "LFX":
      return {
        bg: "bg-[#00A3E0]",
        text: "text-[#00A3E0]",
        border: "border-[#00A3E0]",
        gradient: "from-[#00A3E0] to-[#26efff]",
      }
    case "SoB":
      return {
        bg: "bg-[#F7931A]",
        text: "text-[#F7931A]",
        border: "border-[#F7931A]",
        gradient: "from-[#F7931A] to-[#f59e0b]",
      }
    case "ESoC":
      return {
        bg: "bg-[#8B5CF6]",
        text: "text-[#8B5CF6]",
        border: "border-[#8B5CF6]",
        gradient: "from-[#8B5CF6] to-[#b026ff]",
      }
    default:
      return {
        bg: "bg-[#b026ff]",
        text: "text-[#b026ff]",
        border: "border-[#b026ff]",
        gradient: "from-[#b026ff] to-[#7c3aed]",
      }
  }
}

interface CalendarViewProps {
  timelines: ProgramTimeline[]
}

export function CalendarView({ timelines }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  // Calendar Logic
  const { days } = useMemo(() => {
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()

    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)

    const daysInMonth = lastDay.getDate()
    const startDayOfWeek = firstDay.getDay() // 0 = Sunday

    interface DayObject {
      day: number | null
      date?: Date
      isWeekend?: boolean
    }

    const days: DayObject[] = []

    // Previous month padding
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push({ day: null, date: undefined, isWeekend: false })
    }

    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(year, month, i)
      const dayOfWeek = date.getDay()
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6 // Sunday or Saturday
      days.push({
        day: i,
        date: date,
        isWeekend,
      })
    }

    return {
      days,
    }
  }, [currentDate])

  // Get active phases for a specific date
  const getPhasesForDate = (date: Date) => {
    if (!date) return []

    const phases: {
      program: string
      phase: Phase
      color: { bg: string; text: string; border: string; gradient: string }
      timeline: ProgramTimeline
    }[] = []

    timelines.forEach((timeline) => {
      timeline.phases.forEach((phase) => {
        const start = new Date(phase.start_date)
        const end = new Date(phase.end_date)

        // Normalize
        start.setHours(0, 0, 0, 0)
        end.setHours(23, 59, 59, 999)
        const checkDate = new Date(date)
        checkDate.setHours(12, 0, 0, 0) // Mid-day to avoid boundary issues

        if (checkDate >= start && checkDate <= end) {
          phases.push({
            program: timeline.program,
            phase,
            color: getProgramColor(timeline.program),
            timeline,
          })
        }
      })
    })

    return phases
  }

  const nextMonth = () => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1)
    )
  }

  const prevMonth = () => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1)
    )
  }

  const handleDateClick = (date: Date) => {
    setSelectedDate(date)
    setIsModalOpen(true)
  }

  const selectedDatePhases = selectedDate ? getPhasesForDate(selectedDate) : []

  return (
    <div className="flex h-full bg-zinc-900/60 backdrop-blur-xl rounded-2xl overflow-hidden border border-zinc-800 shadow-xl">
      {/* Sidebar */}
      <div className="w-80 bg-zinc-900/80 backdrop-blur-xl border-r border-zinc-800 p-6 flex flex-col gap-8">
        {/* Sidebar Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">
            {currentDate.toLocaleDateString("en-US", { month: "long" })}{" "}
            {currentDate.getFullYear()}
          </h2>
          <button
            onClick={() => setIsModalOpen(true)} // Placeholder for "Add Event"
            className="w-8 h-8 rounded-full bg-purple-500/20 text-white flex items-center justify-center hover:bg-purple-500/30 transition-colors border border-purple-500/30"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        {/* Mini Calendar */}
        <div>
          <div className="grid grid-cols-7 mb-2">
            {["M", "T", "W", "T", "F", "S", "S"].map((day, idx) => (
              <div
                key={idx}
                className="text-center text-xs font-bold text-zinc-500 py-1"
              >
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-y-1">
            {days.map((dayObj, idx) => {
              const isTodayMini =
                dayObj.date?.toDateString() === new Date().toDateString()
              const isSelected =
                selectedDate &&
                dayObj.date?.toDateString() === selectedDate.toDateString()

              return (
                <div
                  key={idx}
                  className={`
                    aspect-square flex items-center justify-center text-xs rounded-full cursor-pointer transition-all font-medium
                    ${!dayObj.day ? "opacity-0 pointer-events-none" : "hover:bg-purple-500/20 text-zinc-300 hover:text-white"}
                    ${isTodayMini ? "bg-purple-600 text-white font-bold shadow-lg shadow-purple-600/20" : ""}
                    ${isSelected && !isTodayMini ? "bg-purple-500/20 text-white border border-purple-500/30" : ""}
                  `}
                  onClick={() => dayObj.date && handleDateClick(dayObj.date)}
                >
                  {dayObj.day}
                </div>
              )
            })}
          </div>
        </div>

        {/* Upcoming Events List */}
        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-zinc-500 uppercase tracking-wider">
              Upcoming
            </h3>
          </div>
          <div className="space-y-4">
            {timelines
              .map((program, idx) => {
                const today = new Date()
                today.setHours(0, 0, 0, 0)

                // Filter phases that haven't ended yet
                const upcomingPhases = program.phases
                  .filter((phase) => new Date(phase.end_date) >= today)
                  .sort(
                    (a, b) =>
                      new Date(a.start_date).getTime() -
                      new Date(b.start_date).getTime()
                  )
                  .slice(0, 2)

                // Only show programs that have upcoming phases
                if (upcomingPhases.length === 0) return null

                return (
                  <div key={idx} className="group">
                    <div className="flex items-center gap-2 mb-1">
                      <div
                        className={`w-2 h-2 rounded-full ${program.program === "GSoC" ? "bg-[#FBBC04]" : program.program === "LFX" ? "bg-[#00A3E0]" : program.program === "SoB" ? "bg-[#FF9800]" : "bg-[#8B5CF6]"}`}
                      />
                      <span className="text-sm font-medium text-white">
                        {program.program}
                      </span>
                    </div>
                    {upcomingPhases.map((phase, pIdx) => (
                      <div
                        key={pIdx}
                        className="pl-4 text-xs text-zinc-400 mb-1 font-medium"
                      >
                        {phase.name}
                        <div className="text-[10px] text-zinc-600 font-mono mt-0.5">
                          {new Date(phase.start_date).toLocaleDateString()} -{" "}
                          {new Date(phase.end_date).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                  </div>
                )
              })
              .filter(Boolean)}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col bg-zinc-950/30">
        {/* Main Header */}
        <div className="h-16 border-b border-zinc-800 flex items-center justify-between px-6 bg-zinc-900/40 backdrop-blur-sm">
          <h2 className="text-lg font-bold text-white">
            {currentDate.toLocaleDateString("en-US", { month: "long" })}{" "}
            {currentDate.getFullYear()}
          </h2>
          <div className="flex items-center gap-1">
            <button
              onClick={prevMonth}
              className="p-1.5 rounded-md hover:bg-white/5 text-white/60 hover:text-white transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={nextMonth}
              className="p-1.5 rounded-md hover:bg-white/5 text-white/60 hover:text-white transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Calendar Grid */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Days Header */}
          <div className="grid grid-cols-7 border-b border-zinc-800 bg-zinc-900/40">
            {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((day) => (
              <div
                key={day}
                className="py-3 text-center text-xs font-bold text-zinc-500 tracking-wider"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="flex-1 grid grid-cols-7 auto-rows-fr overflow-hidden">
            {days.map((dayObj, idx) => {
              const isCurrentDay =
                dayObj.date?.toDateString() === new Date().toDateString()
              const activePhases = dayObj.date
                ? getPhasesForDate(dayObj.date)
                : []
              const visibleEvents = activePhases.slice(0, 3)
              const hiddenCount = activePhases.length - 3
              const isSelected =
                selectedDate &&
                dayObj.date?.toDateString() === selectedDate.toDateString()

              return (
                <div
                  key={idx}
                  onClick={() => {
                    if (dayObj.date) {
                      handleDateClick(dayObj.date)
                    }
                  }}
                  className={`
                    border-b border-r border-zinc-800 p-2 relative group transition-all duration-200 flex flex-col gap-1
                    ${!dayObj.day ? "bg-zinc-950/50 pointer-events-none" : "cursor-pointer hover:bg-zinc-800/30"}
                    ${dayObj.isWeekend ? "bg-zinc-900/20" : ""}
                    ${isSelected ? "bg-purple-500/10 border border-purple-500/30" : ""}
                  `}
                >
                  {dayObj.day && (
                    <>
                      <div
                        className={`
                        text-right text-sm font-medium mb-1
                        ${isCurrentDay ? "text-purple-400 font-bold" : "text-zinc-500"}
                      `}
                      >
                        {dayObj.day}
                      </div>

                      <div className="flex-1 flex flex-col gap-1 overflow-hidden">
                        {visibleEvents.map((item, i) => (
                          <div
                            key={i}
                            className={`
                              px-1.5 py-0.5 rounded-[3px] text-[9px] font-semibold tracking-wide truncate
                              ${item.program === "GSoC"
                                ? "bg-gradient-to-r from-[#b026ff] to-[#c084fc] text-white"
                                : item.program === "LFX"
                                  ? "bg-gradient-to-r from-[#c084fc] to-[#b026ff] text-white"
                                  : item.program === "SoB"
                                    ? "bg-gradient-to-r from-[#8b5cf6] to-[#c084fc] text-white"
                                    : "bg-gradient-to-r from-[#b026ff] to-[#d8b4fe] text-white"
                              }
                            `}
                            title={`${item.program}: ${item.phase.name}`}
                          >
                            {item.program}
                          </div>
                        ))}
                        {hiddenCount > 0 && (
                          <div className="text-[9px] text-white/30 pl-1 font-medium">
                            +{hiddenCount} more
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Details Modal */}
      {isModalOpen && selectedDate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div
            className="absolute inset-0"
            onClick={() => setIsModalOpen(false)}
          />
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 max-w-md w-full shadow-2xl relative z-10 animate-in fade-in zoom-in duration-200 backdrop-blur-xl">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-2xl font-bold text-white mb-1">
                  {selectedDate.toLocaleDateString("en-US", {
                    weekday: "long",
                  })}
                </h3>
                <p className="text-white/60">
                  {selectedDate.toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar pr-2">
              {selectedDatePhases.length > 0 ? (
                selectedDatePhases.map((phase, idx) => (
                  <div
                    key={idx}
                    className="bg-zinc-950/50 rounded-xl p-4 border border-zinc-800 hover:border-purple-500/30 transition-colors group"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span
                        className={`px-2 py-1 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-gradient-to-r from-[#b026ff] to-[#c084fc] text-white`}
                      >
                        {phase.program}
                      </span>
                      <span className="text-xs text-white/40 font-mono group-hover:text-[#c084fc] transition-colors">
                        {phase.phase.start_date.split("T")[0]}
                      </span>
                    </div>
                    <h4 className="text-white font-semibold mb-2 group-hover:text-[#c084fc] transition-colors">
                      {phase.phase.name}
                    </h4>
                    <p className="text-sm text-white/60 leading-relaxed">
                      {phase.phase.description ||
                        "No description available for this phase."}
                    </p>
                    {phase.timeline.application_url && (
                      <a
                        href={phase.timeline.application_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#b026ff] hover:text-[#b026ff]/80 mt-2 transition-colors"
                      >
                        View Application <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-12 border-2 border-dashed border-white/5 rounded-xl">
                  <p className="text-white/30 font-medium">
                    No events scheduled
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
