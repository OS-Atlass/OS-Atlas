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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <CompassLoader size={64} />
      </div>
    )
  }

  return (
    <div className="relative font-sans text-white p-6 lg:p-12">

      <div className="relative z-10 max-w-7xl mx-auto space-y-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-sm font-medium text-purple-400 mb-2 uppercase tracking-wider">
              Mentor Portal
            </p>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-2">
              Welcome back,{" "}
              <span className="bg-gradient-to-r from-purple-400 to-blue-500 bg-clip-text text-transparent">
                {user?.username}!
              </span>
            </h1>
            <p className="text-zinc-400 max-w-xl text-lg">
              Manage your sessions, mentoring slots, and review showcase projects.
            </p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Pending Sessions */}
          <div className="group relative overflow-hidden bg-neutral-900/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 transition-all duration-300 hover:border-yellow-500/30 hover:bg-neutral-900/80">
            <div className="absolute top-0 right-0 p-16 bg-yellow-500/5 blur-[50px] rounded-full group-hover:bg-yellow-500/10 transition-colors" />
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-400">
                  <AlertCircle className="w-6 h-6" />
                </div>
              </div>
              <div>
                <p className="text-4xl font-bold text-white mb-1">
                  {pendingSessions.length}
                </p>
                <p className="text-sm text-zinc-400 font-medium">
                  Pending Sessions
                </p>
              </div>
            </div>
          </div>

          {/* Accepted Sessions */}
          <div className="group relative overflow-hidden bg-neutral-900/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 transition-all duration-300 hover:border-green-500/30 hover:bg-neutral-900/80">
            <div className="absolute top-0 right-0 p-16 bg-green-500/5 blur-[50px] rounded-full group-hover:bg-green-500/10 transition-colors" />
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400">
                  <CheckCircle className="w-6 h-6" />
                </div>
              </div>
              <div>
                <p className="text-4xl font-bold text-white mb-1">
                  {acceptedSessions.length}
                </p>
                <p className="text-sm text-zinc-400 font-medium">
                  Accepted Sessions
                </p>
              </div>
            </div>
          </div>

          {/* Upcoming Sessions */}
          <div className="group relative overflow-hidden bg-neutral-900/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 transition-all duration-300 hover:border-blue-500/30 hover:bg-neutral-900/80">
            <div className="absolute top-0 right-0 p-16 bg-blue-500/5 blur-[50px] rounded-full group-hover:bg-blue-500/10 transition-colors" />
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
                  <Clock className="w-6 h-6" />
                </div>
              </div>
              <div>
                <p className="text-4xl font-bold text-white mb-1">
                  {upcomingSessions.length}
                </p>
                <p className="text-sm text-zinc-400 font-medium">
                  Upcoming Sessions
                </p>
              </div>
            </div>
          </div>

          {/* Available Slots */}
          <div className="group relative overflow-hidden bg-neutral-900/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 transition-all duration-300 hover:border-purple-500/30 hover:bg-neutral-900/80">
            <div className="absolute top-0 right-0 p-16 bg-purple-500/5 blur-[50px] rounded-full group-hover:bg-purple-500/10 transition-colors" />
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
                  <Calendar className="w-6 h-6" />
                </div>
              </div>
              <div>
                <p className="text-4xl font-bold text-white mb-1">
                  {availableSlots.length}
                </p>
                <p className="text-sm text-zinc-400 font-medium">
                  Available Slots
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Recent Sessions List */}
          <div className="bg-neutral-900/30 border border-white/5 rounded-3xl p-8 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-xl font-bold text-white mb-1">
                  Recent Sessions
                </h2>
                <p className="text-zinc-400 text-sm">
                  Your latest mentoring activities
                </p>
              </div>
              <button
                onClick={() => router.push("/mentor-portal/sessions")}
                className="text-sm text-purple-400 hover:text-purple-300 font-medium transition-colors"
              >
                View All
              </button>
            </div>

            <div className="space-y-4">
              {sessions.slice(0, 5).length === 0 ? (
                <div className="text-center py-12 border border-dashed border-white/10 rounded-2xl bg-white/5">
                  <p className="text-zinc-500">No sessions scheduled yet</p>
                </div>
              ) : (
                sessions.slice(0, 5).map((session) => (
                  <div
                    key={session._id}
                    className="flex items-center justify-between p-4 bg-white/5 border border-white/5 rounded-xl hover:bg-white/10 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center border border-white/10 text-white font-medium">
                        {typeof session.menteeId === "object"
                          ? session.menteeId.username.charAt(0).toUpperCase()
                          : "S"}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {typeof session.menteeId === "object"
                            ? session.menteeId.username
                            : "Student"}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {new Date(session.startTime).toLocaleString(undefined, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-xs px-3 py-1 rounded-full font-medium border ${session.status === "ACCEPTED"
                        ? "bg-green-500/10 text-green-400 border-green-500/20"
                        : session.status === "PENDING"
                          ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
                          : "bg-zinc-500/10 text-zinc-400 border-zinc-500/20"
                        }`}
                    >
                      {session.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-neutral-900/30 border border-white/5 rounded-3xl p-8 backdrop-blur-sm">
            <div className="mb-8">
              <h2 className="text-xl font-bold text-white mb-1">
                Quick Actions
              </h2>
              <p className="text-zinc-400 text-sm">Manage your workflow</p>
            </div>

            <div className="grid gap-4">
              <button
                onClick={() => router.push("/mentor-portal/slots")}
                className="group flex items-center gap-4 p-4 bg-white/5 border border-white/5 rounded-xl hover:bg-white/10 hover:border-purple-500/30 transition-all text-left"
              >
                <div className="p-3 rounded-lg bg-pink-500/10 text-pink-400 group-hover:bg-pink-500/20 transition-colors">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Create New Slot
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Add available time slots for students
                  </p>
                </div>
              </button>

              <button
                onClick={() => router.push("/mentor-portal/sessions")}
                className="group flex items-center gap-4 p-4 bg-white/5 border border-white/5 rounded-xl hover:bg-white/10 hover:border-blue-500/30 transition-all text-left"
              >
                <div className="p-3 rounded-lg bg-blue-500/10 text-blue-400 group-hover:bg-blue-500/20 transition-colors">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">
                    View Sessions
                  </h3>
                  <p className="text-xs text-zinc-400">
                    {pendingSessions.length > 0
                      ? `${pendingSessions.length} pending requests waiting`
                      : "Manage your upcoming sessions"}
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
