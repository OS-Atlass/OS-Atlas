"use client"

import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import { Calendar, ExternalLink, X } from "lucide-react"
import { fetchTimelines, ProgramTimeline, Phase } from "@/lib/api"

export default function ActiveProgramsBanner() {
  const [timelines, setTimelines] = useState<ProgramTimeline[]>([])
  const [loading, setLoading] = useState(true)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await fetchTimelines() // Get all timelines

        // Select latest timeline per program
        const latestTimelines = data.timelines
          ? Object.values(
              data.timelines.reduce(
                (acc, curr) => {
                  if (
                    !acc[curr.program] ||
                    curr.year > acc[curr.program].year
                  ) {
                    acc[curr.program] = curr
                  }
                  return acc
                },
                {} as Record<string, ProgramTimeline>
              )
            )
          : []

        setTimelines(latestTimelines)
      } catch (error) {
        // Silently handle errors - component will simply not show the banner
        // Network errors are already handled in fetchTimelines
        if (process.env.NODE_ENV === "development") {
          console.warn("Could not load timelines for banner:", error)
        }
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  // Check if a phase is an application period
  const isApplicationPhase = (phase: Phase): boolean => {
    const phaseName = phase.name.toLowerCase()
    return (
      phaseName.includes("application") ||
      phaseName.includes("applicant") ||
      phaseName.includes("proposal submission") ||
      phaseName.includes("contributor application")
    )
  }

  // Check if a phase is currently active (today is between start and end date)
  const isPhaseActive = (phase: Phase): boolean => {
    const now = new Date()
    now.setHours(0, 0, 0, 0)
    const start = new Date(phase.start_date)
    start.setHours(0, 0, 0, 0)
    const end = new Date(phase.end_date)
    end.setHours(23, 59, 59, 999)
    return now >= start && now <= end
  }

  // Get programs currently in application period
  const programsInApplicationPeriod = useMemo(() => {
    return timelines
      .filter((timeline) => {
        // Check if any phase is an application phase and is currently active
        return timeline.phases.some(
          (phase) => isApplicationPhase(phase) && isPhaseActive(phase)
        )
      })
      .map((timeline) => ({
        program: timeline.program,
        year: timeline.year,
        application_url: timeline.application_url,
      }))
      .filter((p) => p.application_url) // Only include programs with application URLs
  }, [timelines])

  // Check if banner was dismissed in sessionStorage
  useEffect(() => {
    const dismissedState = sessionStorage.getItem(
      "activeProgramsBannerDismissed"
    )
    if (dismissedState === "true") {
      setDismissed(true)
    }
  }, [])

  const handleDismiss = () => {
    setDismissed(true)
    sessionStorage.setItem("activeProgramsBannerDismissed", "true")
  }

  const getProgramButtonColor = (program: string) => {
    switch (program) {
      case "GSoC":
        return "bg-green-600 hover:bg-green-700"
      case "LFX":
        return "bg-purple-600 hover:bg-purple-700"
      case "SoB":
        return "bg-orange-600 hover:bg-orange-700"
      case "ESoC":
        return "bg-blue-600 hover:bg-blue-700"
      default:
        return "bg-gray-600 hover:bg-gray-700"
    }
  }

  // Don't show banner if dismissed, loading, or no programs in application period
  if (dismissed || loading || programsInApplicationPeriod.length === 0) {
    return null
  }

  return (
    <div className="sticky top-16 z-40 bg-gradient-to-r from-[#533F67] via-[#8A6FA0] to-[#533F67] text-white py-3 px-4 border-b border-[#8A6FA0]/50 shadow-lg backdrop-blur-sm">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 flex-wrap">
        {/* Left side - OS tips and timeline link */}
        <div className="flex items-center gap-3">
          <Calendar className="w-5 h-5 flex-shrink-0" />
          <div className="flex items-center gap-2">
            <span className="font-semibold">OS tips</span>
            <Link
              href="/timeline"
              className="text-sm underline hover:no-underline flex items-center gap-1 font-medium"
            >
              View full timeline →
            </Link>
          </div>
        </div>

        {/* Center - Apply buttons for each program in application period */}
        {programsInApplicationPeriod.length > 0 && (
          <div className="flex items-center gap-3 flex-wrap flex-1 justify-center">
            {programsInApplicationPeriod.map((program, idx) => (
              <a
                key={`${program.program}-${program.year}-${idx}`}
                href={program.application_url}
                target="_blank"
                rel="noopener noreferrer"
                className={`px-4 py-2 rounded-lg text-sm font-semibold text-white transition-all shadow-md hover:shadow-lg flex items-center gap-2 ${getProgramButtonColor(
                  program.program
                )}`}
              >
                {program.program} {program.year} Apply
                <ExternalLink className="w-4 h-4" />
              </a>
            ))}
          </div>
        )}

        {/* Right side - Dismiss button */}
        <button
          onClick={handleDismiss}
          className="flex-shrink-0 hover:bg-white/20 rounded p-1 transition-colors"
          aria-label="Dismiss banner"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
