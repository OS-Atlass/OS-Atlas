"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { fetchAdminSessions } from "@/lib/api"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { ChevronLeft, ChevronRight, Calendar, Clock } from "lucide-react"

interface Session {
  _id: string
  mentorId?: {
    username?: string
    email?: string
  }
  menteeId?: {
    username?: string
    email?: string
  }
  startTime: string
  endTime: string
  durationMinutes: number
  topic?: string
  status: string
}

export default function AdminSessionsPage() {
  const router = useRouter()
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [status, setStatus] = useState<string>("")
  const [adminToken, setAdminToken] = useState<string | null>(null)

  // Monitor inactivity - logout after 10 seconds of no activity
  useAdminInactivity()

  useEffect(() => {
    const token = localStorage.getItem("admin_token")
    if (!token) {
      router.push("/pgpnsn/login")
      return
    }
    setAdminToken(token)
  }, [router])

  useEffect(() => {
    if (!adminToken) return
    loadSessions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken, page, status])

  const loadSessions = async () => {
    if (!adminToken) return
    try {
      setLoading(true)
      const data = await fetchAdminSessions(
        adminToken,
        page,
        50,
        status || undefined
      )
      // Transform SessionData to Session format
      const transformedSessions: Session[] = (data.sessions || []).map(
        (session) => ({
          ...session,
          mentorId:
            typeof session.mentorId === "string"
              ? undefined
              : session.mentorId,
          menteeId:
            typeof session.menteeId === "string"
              ? undefined
              : session.menteeId,
        })
      )
      setSessions(transformedSessions)
      setTotalPages(data.pagination?.pages || 1)
    } catch (err: unknown) {
      console.error("Error loading sessions:", err)
      const errorMessage =
        err instanceof Error ? err.message : "Failed to load sessions"
      setError(errorMessage)
      if (
        errorMessage.includes("Access denied") ||
        errorMessage.includes("403") ||
        errorMessage.includes("401")
      ) {
        localStorage.removeItem("admin_token")
        localStorage.removeItem("admin_user")
        router.push("/pgpnsn/login")
      }
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    })
  }

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { className: string; label: string }> = {
      Confirmed: {
        className: "bg-green-500/20 text-green-300",
        label: "Confirmed",
      },
      Completed: {
        className: "bg-blue-500/20 text-blue-300",
        label: "Completed",
      },
      Cancelled: {
        className: "bg-red-500/20 text-red-300",
        label: "Cancelled",
      },
      Pending: {
        className: "bg-yellow-500/20 text-yellow-300",
        label: "Pending",
      },
    }

    const config = statusConfig[status] || {
      className: "bg-gray-500/20 text-gray-300",
      label: status,
    }
    return <Badge className={config.className}>{config.label}</Badge>
  }

  if (loading && sessions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#0A0416] via-[#1A0B2E] to-[#0A0416]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading sessions...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0A0416] via-[#1A0B2E] to-[#0A0416] p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => router.push("/pgpnsn")}
            className="text-purple-400 hover:text-purple-300 mb-2 flex items-center gap-2"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to Admin Dashboard
          </button>
          <h1 className="text-4xl font-bold text-white mb-2">
            Session Management
          </h1>
          <p className="text-gray-400">View all mentorship sessions</p>
        </div>

        {/* Filters */}
        <Card className="backdrop-blur-3xl bg-gradient-to-b from-white/10 to-black/20 border-white/10 shadow-2xl mb-6">
          <CardContent className="p-4">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                setPage(1)
              }}
              className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white"
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </CardContent>
        </Card>

        {/* Sessions Table */}
        {sessions.length === 0 ? (
          <Card className="backdrop-blur-3xl bg-gradient-to-b from-white/10 to-black/20 border-white/10 shadow-2xl">
            <CardContent className="p-8 text-center">
              <Calendar className="w-16 h-16 text-gray-500 mx-auto mb-4" />
              <p className="text-gray-400">
                {error ||
                  "No sessions found. Session model may not be available."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card className="backdrop-blur-3xl bg-gradient-to-b from-white/10 to-black/20 border-white/10 shadow-2xl">
            <CardHeader>
              <CardTitle className="text-white">Sessions</CardTitle>
              <CardDescription className="text-gray-400">
                {sessions.length} session(s) found
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/10">
                      <TableHead className="text-gray-300">Mentor</TableHead>
                      <TableHead className="text-gray-300">Mentee</TableHead>
                      <TableHead className="text-gray-300">
                        Date & Time
                      </TableHead>
                      <TableHead className="text-gray-300">Duration</TableHead>
                      <TableHead className="text-gray-300">Topic</TableHead>
                      <TableHead className="text-gray-300">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sessions.map((session) => (
                      <TableRow key={session._id} className="border-white/10">
                        <TableCell>
                          <div className="text-white">
                            {session.mentorId?.username || "N/A"}
                          </div>
                          <div className="text-sm text-gray-400">
                            {session.mentorId?.email || ""}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-white">
                            {session.menteeId?.username || "N/A"}
                          </div>
                          <div className="text-sm text-gray-400">
                            {session.menteeId?.email || ""}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 text-gray-300">
                            <Calendar className="w-4 h-4" />
                            <span className="text-sm">
                              {formatDate(session.startTime)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-gray-400 text-sm mt-1">
                            <Clock className="w-4 h-4" />
                            <span>
                              {formatTime(session.startTime)} -{" "}
                              {formatTime(session.endTime)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-300">
                          {session.durationMinutes} min
                        </TableCell>
                        <TableCell className="text-gray-300 max-w-xs truncate">
                          {session.topic || "N/A"}
                        </TableCell>
                        <TableCell>{getStatusBadge(session.status)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between mt-4">
                <p className="text-gray-400 text-sm">
                  Page {page} of {totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="border-white/10 text-white"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="border-white/10 text-white"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
