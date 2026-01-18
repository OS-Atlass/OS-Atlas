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

  /* Command Center Layout - Black & Cyan */

  // Sort sessions by date
  const sortedUpcoming = upcomingSessions.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
  const nextSession = sortedUpcoming[0]

  // Mock checking for urgency (e.g. session in < 1 hour)
  const isUrgentSession = nextSession && (new Date(nextSession.startTime).getTime() - Date.now() < 3600000)

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <CompassLoader size={64} />
      </div>
    )
  }

  return (
    <div className="relative font-sans text-zinc-100 p-6 lg:p-12 max-w-[1400px] mx-auto">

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
              <p className="text-xs font-mono text-emerald-500 uppercase tracking-widest">System Online</p>
              <span className="text-zinc-600 text-xs">|</span>
              <p className="text-xs text-zinc-500 uppercase tracking-wider">Mentor Command v2.0</p>
            </div>
          </div>
        </div>

        <div className="hidden md:flex gap-12">
          <div className="text-right group cursor-default">
            <p className="text-xs text-zinc-500 mb-1 uppercase tracking-widest group-hover:text-cyan-400 transition-colors">Session Rate</p>
            <p className="text-2xl font-mono text-white">100<span className="text-zinc-600 text-sm">%</span></p>
          </div>
          <div className="text-right group cursor-default">
            <p className="text-xs text-zinc-500 mb-1 uppercase tracking-widest group-hover:text-cyan-400 transition-colors">Pending Actions</p>
            <p className={`text-2xl font-mono ${pendingSessions.length > 0 ? "text-yellow-500" : "text-zinc-600"}`}>
              {pendingSessions.length}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">

        {/* 2. Main Stream (Left - 8 cols) */}
        <div className="lg:col-span-8 space-y-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-mono text-cyan-500/80 uppercase tracking-widest pl-1">Live Feed</h2>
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
                      <h3 className="text-xl font-bold text-white mb-1">Upcoming Session</h3>
                      <p className="text-zinc-400 text-sm mb-4">
                        Mentorship with <span className="text-cyan-400">{typeof nextSession.menteeId === 'object' ? nextSession.menteeId.username : "Student"}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-mono text-white">
                        {new Date(nextSession.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                      {isUrgentSession && <span className="text-[10px] text-red-500 font-bold uppercase tracking-widest animate-pulse">Starting Soon</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => router.push("/mentor-portal/sessions")}
                      className="bg-cyan-600 hover:bg-cyan-500 text-black font-bold px-6 py-2 rounded text-sm transition-colors"
                    >
                      Join Session
                    </button>
                    <div className="h-px flex-1 bg-white/5" />
                    <span className="text-xs font-mono text-zinc-600">ID: {nextSession._id.slice(-6)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Priority 2: Pending Requests */}
          {pendingSessions.length > 0 && (
            <div className="bg-black border border-yellow-900/20 rounded-lg p-6 hover:border-yellow-500/30 transition-all">
              <div className="flex items-center gap-6">
                <div className="p-3 bg-yellow-900/10 border border-yellow-500/20 rounded text-yellow-500">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-white mb-1">Action Required</h3>
                  <p className="text-zinc-400 text-sm">
                    You have <span className="text-white font-bold">{pendingSessions.length}</span> session requests awaiting approval.
                  </p>
                </div>
                <button
                  onClick={() => router.push("/mentor-portal/sessions")}
                  className="border border-yellow-500/30 hover:bg-yellow-500/10 text-yellow-400 px-4 py-2 rounded text-sm transition-colors"
                >
                  Review List
                </button>
              </div>
            </div>
          )}

          {/* Stream: Agenda Items */}
          <div className="pt-4 space-y-1">
            {sortedUpcoming.slice(1, 5).map(session => (
              <div key={session._id} className="group flex items-center gap-6 p-4 border-l border-white/5 hover:border-cyan-500 hover:bg-white/[0.02] transition-colors">
                <span className="font-mono text-zinc-500 text-xs w-24">
                  {new Date(session.startTime).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                </span>
                <div className="flex-1">
                  <p className="text-sm text-zinc-300 group-hover:text-white transition-colors">
                    Session with {typeof session.menteeId === 'object' ? session.menteeId.username : "Student"}
                  </p>
                </div>
                <span className="font-mono text-zinc-500 text-xs">
                  {new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
            {sortedUpcoming.length <= 1 && pendingSessions.length === 0 && (
              <div className="p-8 border border-dashed border-zinc-800 rounded-lg text-center">
                <p className="text-zinc-600 text-sm">No further activity scheduled.</p>
              </div>
            )}
          </div>

        </div>

        {/* 3. Control Strip (Right - 4 cols) */}
        <div className="lg:col-span-4 space-y-8">

          {/* Quick Actions */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-mono text-zinc-500 uppercase tracking-widest pl-1">Control</h2>
              <div className="h-px flex-1 bg-white/5 mx-4" />
            </div>

            <div className="grid grid-cols-1 gap-3">
              <button
                onClick={() => router.push("/mentor-portal/slots")}
                className="group relative overflow-hidden p-6 bg-[#050505] border border-zinc-800 hover:border-cyan-500/50 rounded-lg text-left transition-all"
              >
                <div className="absolute right-0 top-0 p-20 bg-cyan-500/5 blur-[50px] opacity-0 group-hover:opacity-100 transition-opacity" />
                <Calendar className="w-5 h-5 text-zinc-500 group-hover:text-cyan-400 mb-4 transition-colors" />
                <h3 className="text-white font-bold mb-1 group-hover:translate-x-1 transition-transform">Manage Availability</h3>
                <p className="text-xs text-zinc-500">Add or remove time slots</p>
              </button>

              <button
                onClick={() => router.push("/mentor-portal/reviews")}
                className="group p-6 bg-[#050505] border border-zinc-800 hover:border-zinc-600 rounded-lg text-left transition-all"
              >
                <CheckCircle className="w-5 h-5 text-zinc-500 group-hover:text-white mb-4 transition-colors" />
                <h3 className="text-white font-bold mb-1 group-hover:translate-x-1 transition-transform">Project Proposals</h3>
                <p className="text-xs text-zinc-500">View assigned projects</p>
              </button>
            </div>
          </div>

          {/* System Status / Meta */}
          <div className="p-6 border border-white/5 rounded-lg bg-white/[0.01]">
            <h3 className="text-xs font-mono text-zinc-500 mb-4 uppercase">System Metrics</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-xs text-zinc-600">Pending</span>
                <span className="text-xs font-mono text-zinc-400">{pendingSessions.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-zinc-600">Confirmed</span>
                <span className="text-xs font-mono text-zinc-400">{acceptedSessions.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-zinc-600">Slots</span>
                <span className="text-xs font-mono text-zinc-400">{availableSlots.length}</span>
              </div>
              <div className="h-px bg-white/5 my-2" />
              <div className="flex justify-between">
                <span className="text-xs text-zinc-600">Server</span>
                <span className="text-xs font-mono text-emerald-600">Stable</span>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  )
}
