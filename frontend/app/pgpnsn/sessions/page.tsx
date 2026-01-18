"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  fetchAdminSessions,
  fetchAdminSuggestions,
  fetchAdminShowcaseProjects,
  fetchMentorApplications,
  Session,
} from "@/lib/api"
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
import {
  Calendar,
  Clock,
  Filter,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { CompassLoader } from "@/components/ui/compass-loader"
import { AdminSidebar } from "@/components/admin/AdminSidebar"

export default function AdminSessionsPage() {
  const router = useRouter()
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState("")
  const [pagination, setPagination] = useState({
    limit: 50,
    total: 0,
    pages: 0,
  })
  const [adminToken, setAdminToken] = useState<string | null>(null)

  // Sidebar counts
  const [pendingCount, setPendingCount] = useState(0)
  const [pendingShowcaseCount, setPendingShowcaseCount] = useState(0)
  const [pendingMentorCount, setPendingMentorCount] = useState(0)
  const [pendingBugReportCount, setPendingBugReportCount] = useState(0)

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

  // Fetch Sidebar Counts
  useEffect(() => {
    if (!adminToken) return
    const loadPendingCounts = async () => {
      try {
        const [
          suggestionsData,
          showcaseData,
          mentorApplicationsData,
          bugReportsData,
        ] = await Promise.all([
          fetchAdminSuggestions(adminToken, "pending").catch(() => ({
            suggestions: [],
          })),
          fetchAdminShowcaseProjects(adminToken).catch(() => ({
            projects: [],
          })),
          fetchMentorApplications(adminToken, "PENDING").catch(() => ({
            applications: [],
          })),
          fetch(
            `https://os-atlas-backend-689708011722.us-central1.run.app/api/bug-reports/admin?status=pending`,
            {
              headers: { Authorization: `Bearer ${adminToken}` },
            }
          )
            .then((res) => res.json())
            .catch(() => ({ success: false, data: { bugReports: [] } })),
        ])

        setPendingCount(suggestionsData.suggestions.length)
        const pendingProjects = showcaseData.projects.filter(
          (p: { status: string }) => p.status === "pending"
        )
        setPendingShowcaseCount(pendingProjects.length)
        setPendingMentorCount(mentorApplicationsData.applications.length)
        setPendingBugReportCount(
          bugReportsData.success ? bugReportsData.data.bugReports.length : 0
        )
      } catch (err) {
        console.error("Error loading pending counts:", err)
      }
    }
    loadPendingCounts()
  }, [adminToken])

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
      setSessions(data.sessions as unknown as Session[])
      setPagination({
        limit: data.pagination?.limit || 50,
        total: data.pagination?.total || 0,
        pages: data.pagination?.pages || 1,
      })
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
      <div className="flex min-h-screen bg-[#0A0416]">
        <AdminSidebar
          pendingCount={pendingCount}
          pendingShowcaseCount={pendingShowcaseCount}
          pendingMentorCount={pendingMentorCount}
          pendingBugReportCount={pendingBugReportCount}
        />
        <div className="flex-1 flex items-center justify-center ml-64">
          <CompassLoader size={48} className="mb-4" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-[#0A0416]">
      <AdminSidebar
        pendingCount={pendingCount}
        pendingShowcaseCount={pendingShowcaseCount}
        pendingMentorCount={pendingMentorCount}
        pendingBugReportCount={pendingBugReportCount}
      />

      <div className="flex-1 overflow-auto ml-64">
        <div className="max-w-[1600px] mx-auto px-6 py-8">
          {/* Header */}
          <div className="mb-8 pb-6 border-b border-white/5">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent mb-2">
                  Session Management
                </h1>
                <p className="text-white/50 text-sm">
                  View and manage all mentorship sessions
                </p>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => loadSessions()}
                  className="bg-white/5 border-white/10 text-white hover:bg-white/10"
                >
                  <RefreshCw
                    className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`}
                  />
                  Refresh
                </Button>
              </div>
            </div>
          </div>

          {/* Filters */}
          <Card className="backdrop-blur-3xl bg-[#1A1528]/60 border-white/5 mb-6">
            <CardContent className="p-4 flex flex-col md:flex-row gap-4 items-center">
              <div className="flex items-center gap-2 text-white/60 min-w-[100px]">
                <Filter className="w-4 h-4" />
                <span className="text-sm">Filter Status:</span>
              </div>
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value)
                  setPage(1)
                }}
                className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-purple-500"
              >
                <option value="" className="bg-[#1A1528]">
                  All Statuses
                </option>
                <option value="Pending" className="bg-[#1A1528]">
                  Pending
                </option>
                <option value="Confirmed" className="bg-[#1A1528]">
                  Confirmed
                </option>
                <option value="Completed" className="bg-[#1A1528]">
                  Completed
                </option>
                <option value="Cancelled" className="bg-[#1A1528]">
                  Cancelled
                </option>
              </select>
            </CardContent>
          </Card>

          {/* Sessions Table */}
          {sessions.length === 0 ? (
            <Card className="backdrop-blur-3xl bg-[#1A1528]/60 border-white/10">
              <CardContent className="p-8 text-center bg-transparent">
                <Calendar className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                <p className="text-gray-400">{error || "No sessions found."}</p>
              </CardContent>
            </Card>
          ) : (
            <Card className="backdrop-blur-3xl bg-[#1A1528]/60 border-white/10 shadow-xl">
              <CardHeader>
                <CardTitle className="text-white">Sessions</CardTitle>
                <CardDescription className="text-gray-400">
                  {pagination.total} session(s) found
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-white/10 hover:bg-white/5">
                        <TableHead className="text-gray-300">Mentor</TableHead>
                        <TableHead className="text-gray-300">Mentee</TableHead>
                        <TableHead className="text-gray-300">
                          Date & Time
                        </TableHead>
                        <TableHead className="text-gray-300">Status</TableHead>
                        <TableHead className="text-gray-300">
                          Feedback
                        </TableHead>
                        <TableHead className="text-gray-300">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sessions.map((session) => (
                        <TableRow
                          key={session._id}
                          className="border-white/10 hover:bg-white/5"
                        >
                          <TableCell>
                            <div className="text-white">
                              {session.mentorId &&
                              typeof session.mentorId === "object"
                                ? session.mentorId.username
                                : "N/A"}
                            </div>
                            <div className="text-sm text-gray-400">
                              {session.mentorId &&
                              typeof session.mentorId === "object"
                                ? session.mentorId.email
                                : ""}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-white">
                              {session.menteeId &&
                              typeof session.menteeId === "object"
                                ? session.menteeId.username
                                : "N/A"}
                            </div>
                            <div className="text-sm text-gray-400">
                              {session.menteeId &&
                              typeof session.menteeId === "object"
                                ? session.menteeId.email
                                : ""}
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
                          <TableCell>
                            {getStatusBadge(session.status)}
                          </TableCell>
                          <TableCell className="max-w-xs">
                            <div className="space-y-2 text-sm">
                              {session.studentFeedback ? (
                                <div className="p-2 bg-white/5 rounded">
                                  <p className="text-xs text-gray-400 mb-1">
                                    Student Feedback
                                  </p>
                                  <div className="flex items-center gap-1 text-yellow-400 mb-1">
                                    {Array(session.studentFeedback.rating)
                                      .fill(0)
                                      .map((_, i) => (
                                        <span key={i}>★</span>
                                      ))}
                                    <span className="text-gray-400 ml-1">
                                      ({session.studentFeedback.rating})
                                    </span>
                                  </div>
                                  <p className="text-white">
                                    {session.studentFeedback.status}
                                  </p>
                                </div>
                              ) : (
                                <p className="text-xs text-gray-600 italic">
                                  No student feedback
                                </p>
                              )}

                              {session.mentorFeedback ? (
                                <div className="p-2 bg-white/5 rounded">
                                  <p className="text-xs text-gray-400 mb-1">
                                    Mentor Feedback
                                  </p>
                                  <p className="text-white mb-1">
                                    {session.mentorFeedback.status}
                                  </p>
                                  {session.mentorFeedback.notes && (
                                    <p className="text-gray-400 text-xs line-clamp-2">
                                      &quot;{session.mentorFeedback.notes}&quot;
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <p className="text-xs text-gray-600 italic">
                                  No mentor feedback
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                router.push(`/pgpnsn/sessions/${session._id}`)
                              }
                              className="hover:bg-white/10 text-cyan-400 hover:text-cyan-300"
                            >
                              View Details
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between p-4 mt-4 border-t border-white/10">
                  <p className="text-gray-400 text-sm">
                    Page {page} of {pagination.pages}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setPage(page - 1)}
                      disabled={page === 1}
                      className="bg-white/5 border-white/10 text-white hover:bg-white/10"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setPage(page + 1)}
                      disabled={page >= pagination.pages}
                      className="bg-white/5 border-white/10 text-white hover:bg-white/10"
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
    </div>
  )
}
