"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { getToken } from "@/lib/auth"
import { getSessions, getMentorSlots, type Session, type Slot } from "@/lib/api"

import { Calendar, Clock, CheckCircle, AlertCircle } from "lucide-react"
import { useRouter } from "next/navigation"
import { logger } from "@/lib/logger"
import { CompassLoader } from "@/components/ui/compass-loader"

export default function MentorPortalPage() {
  const { user, loading: loadingAuth } = useAuth()
  const router = useRouter()
  const [sessions, setSessions] = useState<Session[]>([])
  const [slots, setSlots] = useState<Slot[]>([])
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

        const [sessionsRes, slotsRes] = (await Promise.race([
          Promise.all([getSessions(token, "mentor"), getMentorSlots(token)]),
          timeoutPromise,
        ])) as [{ sessions: Session[] }, { slots: Slot[] }]

        setSessions(sessionsRes.sessions || [])
        setSlots(slotsRes.slots || [])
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
        setSlots([])
      }
    }

    fetchData()
  }, [user, loadingAuth, router])

  const pendingSessions = sessions.filter((s) => s.status === "PENDING")
  const acceptedSessions = sessions.filter((s) => s.status === "ACCEPTED")
  const upcomingSessions = sessions.filter(
    (s) => s.status === "ACCEPTED" && new Date(s.startTime) > new Date()
  )
  const availableSlots = slots.filter((s) => !s.isBooked)

  /* Professional "Focus & Agenda" Layout */

  // Sort sessions by date
  const sortedUpcoming = upcomingSessions.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
  const nextSession = sortedUpcoming[0]

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <CompassLoader size={64} />
      </div>
    )
  }

  return (
    <div className="relative font-sans text-zinc-100 p-6 lg:p-12 max-w-[1600px] mx-auto">

      {/* 1. Top Bar: Status & Quick Stats */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 border-b border-white/5 pb-8">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <p className="text-xs font-mono text-emerald-500 uppercase tracking-widest">
              Online
            </p>
          </div>
          <h1 className="text-3xl font-light tracking-tight text-white/90">
            Good {new Date().getHours() < 12 ? "Morning" : new Date().getHours() < 18 ? "Afternoon" : "Evening"}, <span className="font-semibold text-white">{user?.username}</span>
          </h1>
        </div>

        <div className="flex gap-8">
          <div className="text-right">
            <p className="text-3xl font-light text-white">{pendingSessions.length}</p>
            <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Pending</p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-light text-white">{acceptedSessions.length}</p>
            <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Confirmed</p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-light text-white">{availableSlots.length}</p>
            <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Open Slots</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* 2. Main Column (Left - 2/3) */}
        <div className="lg:col-span-2 space-y-8">

          {/* Focus Card: Next Session */}
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-[#111] to-[#0a0a0a] border border-white/10 p-1">
            <div className="absolute top-0 right-0 p-32 bg-purple-500/5 blur-[80px] rounded-full pointer-events-none" />

            <div className="relative z-10 p-8">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h3 className="text-xs font-medium text-purple-400 uppercase tracking-widest mb-1">Priority Focus</h3>
                  <h2 className="text-2xl font-semibold text-white">
                    {nextSession ? "Next Mentorship Session" : "No Upcoming Sessions"}
                  </h2>
                </div>
                {nextSession && (
                  <div className="px-3 py-1 bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-mono rounded-full">
                    {new Date(nextSession.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                )}
              </div>

              {nextSession ? (
                <div className="flex items-center gap-6">
                  <div className="h-16 w-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-xl font-bold text-white/40">
                    {typeof nextSession.menteeId === 'object' ? nextSession.menteeId.username.charAt(0).toUpperCase() : "S"}
                  </div>
                  <div>
                    <p className="text-lg text-white mb-1">
                      Session with <span className="text-white font-semibold">{typeof nextSession.menteeId === 'object' ? nextSession.menteeId.username : "Student"}</span>
                    </p>
                    <div className="flex items-center gap-4 text-sm text-zinc-400">
                      <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> 60 mins</span>
                      <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Google Meet</span>
                    </div>
                  </div>
                  <button
                    onClick={() => router.push("/mentor-portal/sessions")}
                    className="ml-auto px-6 py-3 bg-white text-black font-medium rounded-lg hover:bg-zinc-200 transition-colors"
                  >
                    Join Room
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-4 py-4">
                  <p className="text-zinc-500">You're all clear for now. Great time to review some pending proposals.</p>
                  <button
                    onClick={() => router.push("/mentor-portal/slots")}
                    className="text-sm border border-white/10 bg-white/5 hover:bg-white/10 px-4 py-2 rounded-lg transition-colors"
                  >
                    + Add Availability
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Agenda Section */}
          <div className="bg-[#0a0a0a] border border-white/5 rounded-xl p-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-medium text-white">Upcoming Agenda</h3>
              <button
                onClick={() => router.push("/mentor-portal/sessions")}
                className="text-xs text-zinc-500 hover:text-white transition-colors"
              >
                View Calendar →
              </button>
            </div>

            <div className="space-y-1">
              {sortedUpcoming.slice(0, 4).map((session, i) => (
                <div key={session._id} className="group flex items-center gap-6 p-4 rounded-lg hover:bg-white/[0.02] transition-colors border-l-2 border-transparent hover:border-purple-500/50">
                  <div className="w-16 text-center">
                    <p className="text-xs text-zinc-500 font-mono">
                      {new Date(session.startTime).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </p>
                    <p className="text-sm font-medium text-white">
                      {new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <div className="w-px h-8 bg-white/5 group-hover:bg-white/10" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-zinc-200">
                      Mentorship Session
                    </p>
                    <p className="text-xs text-zinc-500">
                      w/ {typeof session.menteeId === 'object' ? session.menteeId.username : "Student"}
                    </p>
                  </div>
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                    <button className="p-2 hover:bg-white/10 rounded">
                      <Clock className="w-4 h-4 text-zinc-400" />
                    </button>
                  </div>
                </div>
              ))}
              {sortedUpcoming.length === 0 && (
                <p className="text-sm text-zinc-600 italic py-4">No upcoming sessions scheduled.</p>
              )}
            </div>
          </div>

        </div>

        {/* 3. Right Sidebar (Tools & Inbox) */}
        <div className="space-y-8">

          {/* Inbox / Tasks */}
          <div className="bg-[#0a0a0a] border border-white/5 rounded-xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-widest">Inbox</h3>
              {pendingSessions.length > 0 && <span className="px-1.5 py-0.5 bg-blue-500 text-[10px] font-bold text-white rounded">{pendingSessions.length}</span>}
            </div>

            <div className="space-y-3">
              <div className="p-4 bg-white/[0.03] border border-white/5 rounded-lg">
                <div className="flex justify-between items-start mb-2">
                  <p className="text-sm font-medium text-zinc-200">Pending Reviews</p>
                  <AlertCircle className="w-4 h-4 text-yellow-500" />
                </div>
                <p className="text-xs text-zinc-500 mb-3">You have {pendingSessions.length} session requests waiting.</p>
                <button
                  onClick={() => router.push("/mentor-portal/sessions")}
                  className="w-full py-2 text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/5 text-zinc-300 rounded transition-colors"
                >
                  Review Requests
                </button>
              </div>

              <div className="p-4 bg-white/[0.03] border border-white/5 rounded-lg">
                <div className="flex justify-between items-start mb-2">
                  <p className="text-sm font-medium text-zinc-200">Project Proposals</p>
                  <CheckCircle className="w-4 h-4 text-zinc-600" />
                </div>
                <p className="text-xs text-zinc-500 mb-3">Check assigned showcase projects.</p>
                <button
                  onClick={() => router.push("/mentor-portal/reviews")}
                  className="w-full py-2 text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/5 text-zinc-300 rounded transition-colors"
                >
                  View Proposals
                </button>
              </div>
            </div>
          </div>

          {/* Quick Tools */}
          <div>
            <h3 className="text-sm font-medium text-zinc-500 uppercase tracking-widest mb-4 pl-1">Tools</h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => router.push("/mentor-portal/slots")}
                className="p-4 bg-[#0a0a0a] border border-white/5 hover:border-white/10 rounded-xl transition-all hover:-translate-y-0.5 group text-left"
              >
                <Calendar className="w-5 h-5 text-zinc-400 group-hover:text-purple-400 mb-3 transition-colors" />
                <p className="text-sm font-medium text-zinc-300">Manage Slots</p>
              </button>
              <button
                onClick={() => router.push("/mentor-portal/slots")}
                className="p-4 bg-[#0a0a0a] border border-white/5 hover:border-white/10 rounded-xl transition-all hover:-translate-y-0.5 group text-left"
              >
                <Clock className="w-5 h-5 text-zinc-400 group-hover:text-blue-400 mb-3 transition-colors" />
                <p className="text-sm font-medium text-zinc-300">Availability</p>
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
