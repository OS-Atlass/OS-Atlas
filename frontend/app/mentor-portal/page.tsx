"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { getToken } from "@/lib/auth"
import { getSessions, getMentorSlots, type Session, type Slot } from "@/lib/api"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Calendar, Clock, CheckCircle, AlertCircle } from "lucide-react"
import { useRouter } from "next/navigation"
import { logger } from "@/lib/logger"

export default function MentorPortalPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [sessions, setSessions] = useState<Session[]>([])
  const [slots, setSlots] = useState<Slot[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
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
      } catch (error) {
        logger.error("Error fetching mentor data", error)
        // Don't show error to user, just log it
        setSessions([])
        setSlots([])
      }
    }

    fetchData()
  }, [router])

  const pendingSessions = sessions.filter((s) => s.status === "PENDING")
  const acceptedSessions = sessions.filter((s) => s.status === "ACCEPTED")
  const upcomingSessions = sessions.filter(
    (s) => s.status === "ACCEPTED" && new Date(s.startTime) > new Date()
  )
  const availableSlots = slots.filter((s) => !s.isBooked)

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Mentor Dashboard</h1>
        <p className="text-muted-foreground">Welcome back, {user?.username}!</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Sessions
            </CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingSessions.length}</div>
            <p className="text-xs text-muted-foreground">
              Awaiting your response
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Accepted Sessions
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{acceptedSessions.length}</div>
            <p className="text-xs text-muted-foreground">Confirmed bookings</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{upcomingSessions.length}</div>
            <p className="text-xs text-muted-foreground">Scheduled sessions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Available Slots
            </CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{availableSlots.length}</div>
            <p className="text-xs text-muted-foreground">Open for booking</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Sessions</CardTitle>
            <CardDescription>Your latest mentoring sessions</CardDescription>
          </CardHeader>
          <CardContent>
            {sessions.slice(0, 5).length === 0 ? (
              <p className="text-sm text-muted-foreground">No sessions yet</p>
            ) : (
              <div className="space-y-2">
                {sessions.slice(0, 5).map((session) => (
                  <div
                    key={session._id}
                    className="flex items-center justify-between p-2 border rounded"
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {typeof session.menteeId === "object"
                          ? session.menteeId.username
                          : "Student"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(session.startTime).toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`text-xs px-2 py-1 rounded ${
                        session.status === "ACCEPTED"
                          ? "bg-green-100 text-green-800"
                          : session.status === "PENDING"
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {session.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={() => router.push("/mentor-portal/sessions")}
              className="mt-4 text-sm text-primary hover:underline"
            >
              View all sessions →
            </button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Manage your mentoring</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <button
              onClick={() => router.push("/mentor-portal/slots")}
              className="w-full text-left p-3 border rounded hover:bg-accent transition-colors"
            >
              <div className="font-medium">Create New Slot</div>
              <div className="text-sm text-muted-foreground">
                Add available time slots
              </div>
            </button>
            <button
              onClick={() => router.push("/mentor-portal/sessions")}
              className="w-full text-left p-3 border rounded hover:bg-accent transition-colors"
            >
              <div className="font-medium">View Sessions</div>
              <div className="text-sm text-muted-foreground">
                {pendingSessions.length > 0
                  ? `${pendingSessions.length} pending requests`
                  : "Manage your sessions"}
              </div>
            </button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
