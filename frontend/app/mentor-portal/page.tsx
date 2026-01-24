"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { getToken } from "@/lib/auth"
import {
  getSessions,
  getMentorSlots,
  fetchAssignedShowcaseProjects,
  getMentors,
  type Session,
  type Slot,
  type ShowcaseProject,
} from "@/lib/api"
import {
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  FileText,
  RefreshCw,
  Star,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { logger } from "@/lib/logger"
import { CompassLoader } from "@/components/ui/compass-loader"

export default function MentorPortalPage() {
  const { user, loading: loadingAuth } = useAuth()
  const router = useRouter()
  const [sessions, setSessions] = useState<Session[]>([])
  const [projects, setProjects] = useState<ShowcaseProject[]>([])
  const [averageRating, setAverageRating] = useState<number>(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Wait for auth to load
    if (loadingAuth) return

    console.log("MentorPortal Debug:", {
      user,
      isMentor: user?.isMentor,
      loadingAuth,
    })

    const fetchData = async () => {
      // If not authenticated, redirect to login
      if (!user) {
        router.push("/login")
        return
      }

      // If authenticated but not a mentor, redirect to dashboard
      // This prevents the "Only mentors can view slots" error
      if (!user.isMentor) {
        router.push("/dashboard")
        return
      }

      const token = getToken()
      if (!token) {
        router.push("/login")
        return
      }

      // Show UI immediately, load data in background
      setLoading(false)

      try {
        // Fetch data with timeout to prevent hanging
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Request timeout")), 10000)
        )

        const [sessionsRes, , projectsRes] = (await Promise.race([
          Promise.all([
            getSessions(token, "mentor"),
            getMentorSlots(token),
            fetchAssignedShowcaseProjects(token),
          ]),
          timeoutPromise,
        ])) as [
          { sessions: Session[] },
          { slots: Slot[] },
          { projects: ShowcaseProject[] },
        ]

        setSessions(sessionsRes.sessions || [])
        // Note: slots are fetched but not displayed in the current UI
        setProjects(projectsRes.projects || [])

        // Fetch mentor details to get rating
        const mentorsRes = await getMentors()
        const myMentorProfile = mentorsRes.mentors.find(
          (m) => m.username === user.username || m.email === user.email
        )
        if (myMentorProfile) {
          setAverageRating(myMentorProfile.averageRating || 0)
        }
      } catch (error: unknown) {
        logger.error("Error fetching mentor data", error)

        const errorMessage =
          error instanceof Error ? error.message : String(error)

        // Check for 403 or specific error message to handle authorization mismatch
        if (
          errorMessage.includes("Only mentors") ||
          errorMessage.includes("403")
        ) {
          // Do NOT redirect to dashboard, as dashboard redirects back to mentor-portal
          // This causes an infinite loop / flickering
          // Instead, just log it and show empty state or handle UI error
          console.error(
            "Authorization mismatch: User is mentor in frontend but backend rejected request"
          )
          // We could set an error state here to show "Access Denied" to user
        }

        // Don't show error to user, just log it
        setSessions([])
        setProjects([])
      }
    }

    fetchData()
  }, [user, loadingAuth, router])

  const pendingSessions = sessions.filter((s) => s.status === "PENDING")
  const upcomingSessions = sessions.filter(
    (s) => s.status === "ACCEPTED" && new Date(s.startTime) > new Date()
  )

  // Filter Actionable Projects
  const pendingProjects = projects.filter((p) => p.status === "pending")
  const resubmittedProjects = projects.filter(
    (p) => p.status === "pending" && (p.revisionCount || 0) > 0
  )
  const newAssignments = projects.filter(
    (p) => p.status === "pending" && (!p.revisionCount || p.revisionCount === 0)
  )

  /* Command Center Layout - Black & Cyan */

  // Sort sessions by date
  const sortedUpcoming = upcomingSessions.sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  )
  const nextSession = sortedUpcoming[0]

  // Calculate time-based values
  const currentTime = new Date().getTime()
  const isUrgentSession =
    nextSession &&
    new Date(nextSession.startTime).getTime() - currentTime < 3600000
  const canJoinSession =
    nextSession &&
    new Date(nextSession.startTime).getTime() - currentTime < 600000

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <CompassLoader size={64} />
      </div>
    )
  }

  return (
    <div className="relative font-sans text-zinc-100 p-6 lg:p-12 w-full">
      {/* 1. Command Header: Minimalist Status */}
      <div className="flex items-center justify-between mb-12 border-b border-cyan-900/20 pb-6">
        <div className="flex items-center gap-6">
          <div className="h-14 w-1 rounded-full bg-cyan-500 shadow-[0_0_20px_rgba(6,182,212,0.5)]" />
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">
              {user?.username}
            </h1>
            <div className="flex items-center gap-3 mt-1">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)] animate-pulse" />
              <p className="text-xs font-mono text-emerald-500 uppercase tracking-widest">
                Online
              </p>
              <span className="text-zinc-600 text-xs">|</span>
              <p className="text-xs text-zinc-500 uppercase tracking-wider">
                Mentor Workspace
              </p>
            </div>
          </div>
        </div>

        <div className="hidden md:flex gap-12">
          <div className="text-right group cursor-default">
            <p className="text-xs text-zinc-500 mb-1 uppercase tracking-widest group-hover:text-cyan-400 transition-colors">
              Average Rating
            </p>
            <div className="flex items-center justify-end gap-2">
              <p className="text-2xl font-mono text-white">
                {averageRating > 0 ? averageRating.toFixed(1) : "N/A"}
              </p>
              {averageRating > 0 && (
                <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
              )}
            </div>
          </div>
          <div className="text-right group cursor-default">
            <p className="text-xs text-zinc-500 mb-1 uppercase tracking-widest group-hover:text-cyan-400 transition-colors">
              Pending Actions
            </p>
            <p
              className={`text-2xl font-mono ${pendingSessions.length + pendingProjects.length > 0 ? "text-yellow-500" : "text-zinc-600"}`}
            >
              {pendingSessions.length + pendingProjects.length}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* 2. Main Stream (Left - 8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-mono text-cyan-500/80 uppercase tracking-widest pl-1">
              Live Feed
            </h2>
            <div className="h-px flex-1 bg-cyan-900/20 mx-4" />
          </div>

          {/* Priority 1: Urgent Next Session */}
          {nextSession && (
            <div className="relative group overflow-hidden bg-black border border-cyan-900/30 rounded-lg p-6 hover:border-cyan-500/50 transition-all">
              <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 blur-[60px] rounded-full group-hover:bg-cyan-500/20 transition-all" />
              <div className="relative z-10 flex items-start gap-6">
                <div className="p-3 bg-cyan-900/20 border border-cyan-500/30 rounded text-cyan-400">
                  <Clock className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-xl font-bold text-white mb-1">
                        Upcoming Session
                      </h3>
                      <p className="text-zinc-400 text-sm mb-4">
                        Mentorship with{" "}
                        <span className="text-cyan-400">
                          {typeof nextSession.menteeId === "object" &&
                          nextSession.menteeId !== null
                            ? nextSession.menteeId.username
                            : "Student"}
                        </span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-mono text-white">
                        {new Date(nextSession.startTime).toLocaleTimeString(
                          [],
                          { hour: "2-digit", minute: "2-digit" }
                        )}
                      </p>
                      <p className="text-xs text-zinc-500 font-mono mt-1 uppercase">
                        {new Date(nextSession.startTime).toLocaleDateString(
                          undefined,
                          { weekday: "short", month: "short", day: "numeric" }
                        )}
                      </p>
                      {isUrgentSession && (
                        <span className="text-[10px] text-red-500 font-bold uppercase tracking-widest animate-pulse">
                          Starting Soon
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {/* Show Join Button only 10 mins before */}
                    {canJoinSession && (
                      <button
                        onClick={() =>
                          window.open(
                            typeof nextSession.meetingLink === "string"
                              ? nextSession.meetingLink
                              : "#",
                            "_blank"
                          )
                        }
                        className="bg-cyan-600 hover:bg-cyan-500 text-black font-bold px-6 py-2 rounded text-sm transition-colors"
                      >
                        Join Session
                      </button>
                    )}
                    <button
                      onClick={() => router.push("/mentor-portal/sessions")}
                      className="text-zinc-400 hover:text-white border border-white/10 hover:bg-white/5 px-6 py-2 rounded text-sm transition-colors"
                    >
                      Manage
                    </button>
                    <div className="h-px flex-1 bg-white/5" />
                    <span className="text-xs font-mono text-zinc-600">
                      ID: {nextSession._id.slice(-6)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Priority 2: Pending Sessions */}
          {pendingSessions.map((session) => (
            <div
              key={session._id}
              className="bg-black border border-yellow-900/20 rounded-lg p-6 hover:border-yellow-500/30 transition-all"
            >
              <div className="flex items-center gap-6">
                <div className="p-3 bg-yellow-900/10 border border-yellow-500/20 rounded text-yellow-500">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-white mb-1">
                    New Booking Request
                  </h3>
                  <p className="text-zinc-400 text-sm">
                    <span className="text-white font-semibold">
                      {typeof session.menteeId === "object" &&
                      session.menteeId !== null
                        ? session.menteeId.username
                        : "Student"}
                    </span>{" "}
                    has requested a mentorship session.
                  </p>
                  <p className="text-xs text-zinc-500 mt-1 font-mono">
                    {new Date(session.startTime).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>
                <button
                  onClick={() => router.push("/mentor-portal/sessions")}
                  className="border border-yellow-500/30 hover:bg-yellow-500/10 text-yellow-400 px-4 py-2 rounded text-sm transition-colors"
                >
                  Review
                </button>
              </div>
            </div>
          ))}

          {/* Priority 3: Resubmitted Projects */}
          {resubmittedProjects.map((project) => (
            <div
              key={project._id}
              className="bg-black border border-purple-900/20 rounded-lg p-6 hover:border-purple-500/30 transition-all"
            >
              <div className="flex items-center gap-6">
                <div className="p-3 bg-purple-900/10 border border-purple-500/20 rounded text-purple-400">
                  <RefreshCw className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-lg font-bold text-white">
                      Proposal Resubmitted
                    </h3>
                    <span className="px-1.5 py-0.5 bg-purple-500/20 text-purple-300 text-[10px] font-bold uppercase rounded">
                      Revision {project.revisionCount}
                    </span>
                  </div>
                  <p className="text-zinc-400 text-sm">
                    <span className="text-white font-semibold">
                      {project.studentName}
                    </span>{" "}
                    has updated their proposal for{" "}
                    <span className="text-zinc-300">{project.projectName}</span>
                    .
                  </p>
                </div>
                <button
                  onClick={() =>
                    router.push(`/mentor-portal/showcase/${project._id}`)
                  }
                  className="border border-purple-500/30 hover:bg-purple-500/10 text-purple-400 px-4 py-2 rounded text-sm transition-colors"
                >
                  Review Changes
                </button>
              </div>
            </div>
          ))}

          {/* Priority 4: New Project Assignments */}
          {newAssignments.map((project) => (
            <div
              key={project._id}
              className="bg-black border border-blue-900/20 rounded-lg p-6 hover:border-blue-500/30 transition-all"
            >
              <div className="flex items-center gap-6">
                <div className="p-3 bg-blue-900/10 border border-blue-500/20 rounded text-blue-400">
                  <FileText className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-lg font-bold text-white">
                      New Proposal Assigned
                    </h3>
                    <span className="px-1.5 py-0.5 bg-blue-500/20 text-blue-300 text-[10px] font-bold uppercase rounded">
                      New
                    </span>
                  </div>
                  <p className="text-zinc-400 text-sm">
                    <span className="text-white font-semibold">
                      {project.projectName}
                    </span>{" "}
                    by {project.studentName}
                  </p>
                </div>
                <button
                  onClick={() =>
                    router.push(`/mentor-portal/showcase/${project._id}`)
                  }
                  className="border border-blue-500/30 hover:bg-blue-500/10 text-blue-400 px-4 py-2 rounded text-sm transition-colors"
                >
                  View Proposal
                </button>
              </div>
            </div>
          ))}

          {/* Priority 5: Agenda Items */}
          <div className="pt-4 space-y-1">
            {sortedUpcoming.slice(1, 5).map((session) => (
              <div
                key={session._id}
                className="group flex items-center gap-6 p-4 border-l border-white/5 hover:border-cyan-500 hover:bg-white/[0.02] transition-colors"
              >
                <span className="font-mono text-zinc-500 text-xs w-24">
                  {new Date(session.startTime).toLocaleDateString([], {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
                <div className="flex-1">
                  <p className="text-sm text-zinc-300 group-hover:text-white transition-colors">
                    Session with{" "}
                    {typeof session.menteeId === "object" &&
                    session.menteeId !== null
                      ? session.menteeId.username
                      : "Student"}
                  </p>
                </div>
                <span className="font-mono text-zinc-500 text-xs">
                  {new Date(session.startTime).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            ))}

            {/* Empty State */}
            {!nextSession &&
              pendingSessions.length === 0 &&
              pendingProjects.length === 0 && (
                <div className="p-8 border border-dashed border-zinc-800 rounded-lg text-center">
                  <p className="text-zinc-600 text-sm">
                    No new activity. All systems nominal.
                  </p>
                </div>
              )}
          </div>
        </div>

        {/* 3. Control Strip (Right - 4 cols) */}
        <div className="lg:col-span-4 space-y-8">
          {/* Quick Actions */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-mono text-zinc-500 uppercase tracking-widest pl-1">
                Actions
              </h2>
              <div className="h-px flex-1 bg-white/5 mx-4" />
            </div>

            <div className="grid grid-cols-1 gap-3">
              <button
                onClick={() => router.push("/mentor-portal/slots")}
                className="group relative overflow-hidden p-6 bg-[#050505] border border-zinc-800 hover:border-cyan-500/50 rounded-lg text-left transition-all"
              >
                <div className="absolute right-0 top-0 p-20 bg-cyan-500/5 blur-[50px] opacity-0 group-hover:opacity-100 transition-opacity" />
                <Calendar className="w-5 h-5 text-zinc-500 group-hover:text-cyan-400 mb-4 transition-colors" />
                <h3 className="text-white font-bold mb-1 group-hover:translate-x-1 transition-transform">
                  Manage Availability
                </h3>
                <p className="text-xs text-zinc-500">
                  Add or remove time slots
                </p>
              </button>

              <button
                onClick={() => router.push("/mentor-portal/reviews")}
                className="group p-6 bg-[#050505] border border-zinc-800 hover:border-zinc-600 rounded-lg text-left transition-all"
              >
                <CheckCircle className="w-5 h-5 text-zinc-500 group-hover:text-white mb-4 transition-colors" />
                <h3 className="text-white font-bold mb-1 group-hover:translate-x-1 transition-transform">
                  Project Proposals
                </h3>
                <p className="text-xs text-zinc-500">View assigned projects</p>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
