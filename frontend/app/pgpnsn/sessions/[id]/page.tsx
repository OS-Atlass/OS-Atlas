"use client"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import {
  fetchAdminSessionById,
  Session,
  fetchAdminSuggestions,
  fetchAdminShowcaseProjects,
  fetchMentorApplications,
} from "@/lib/api"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  ChevronLeft,
  Calendar,
  User,
  Mail,
  Star,
  AlertCircle,
  MessageSquare,
} from "lucide-react"
import { CompassLoader } from "@/components/ui/compass-loader"
import { AdminSidebar } from "@/components/admin/AdminSidebar"

export default function AdminSessionDetailsPage() {
  const router = useRouter()
  const params = useParams()
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [adminToken, setAdminToken] = useState<string | null>(null)

  // Sidebar counts
  const [pendingCount, setPendingCount] = useState(0)
  const [pendingShowcaseCount, setPendingShowcaseCount] = useState(0)
  const [pendingMentorCount, setPendingMentorCount] = useState(0)
  const [pendingBugReportCount, setPendingBugReportCount] = useState(0)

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
    const loadSidebarCounts = async () => {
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
        console.error("Error loading sidebar counts:", err)
      }
    }
    loadSidebarCounts()
  }, [adminToken])

  useEffect(() => {
    if (!adminToken || !params.id) return
    loadSession()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken, params.id])

  const loadSession = async () => {
    if (!adminToken) return
    try {
      setLoading(true)
      const data = await fetchAdminSessionById(adminToken, params.id as string)
      setSession(data)
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to load session details"
      )
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A"
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  const formatTime = (dateString?: string) => {
    if (!dateString) return "N/A"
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

  if (loading) {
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

  if (error || !session) {
    return (
      <div className="flex min-h-screen bg-[#0A0416]">
        <AdminSidebar
          pendingCount={pendingCount}
          pendingShowcaseCount={pendingShowcaseCount}
          pendingMentorCount={pendingMentorCount}
          pendingBugReportCount={pendingBugReportCount}
        />
        <div className="flex-1 overflow-auto ml-64 p-6 flex items-center justify-center">
          <Card className="max-w-md w-full backdrop-blur-3xl bg-white/5 border-white/10">
            <CardContent className="p-6 text-center">
              <p className="text-red-400 mb-4">
                {error || "Session not found"}
              </p>
              <Button onClick={() => router.push("/pgpnsn/sessions")}>
                Back to Sessions
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const mentor =
    session.mentorId && typeof session.mentorId === "object"
      ? session.mentorId
      : { username: "Unknown", email: "N/A", _id: "unknown" }
  const mentee =
    session.menteeId && typeof session.menteeId === "object"
      ? session.menteeId
      : { username: "Unknown", email: "N/A", _id: "unknown" }

  return (
    <div className="flex min-h-screen bg-[#0A0416]">
      <AdminSidebar
        pendingCount={pendingCount}
        pendingShowcaseCount={pendingShowcaseCount}
        pendingMentorCount={pendingMentorCount}
        pendingBugReportCount={pendingBugReportCount}
      />
      <div className="flex-1 overflow-auto ml-64">
        <div className="min-h-screen p-6 text-white text-sans">
          <div className="max-w-5xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <button
                  onClick={() => router.push("/pgpnsn/sessions")}
                  className="text-purple-400 hover:text-purple-300 mb-2 flex items-center gap-2 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back to Sessions
                </button>
                <h1 className="text-3xl font-bold flex items-center gap-3">
                  Session Details
                  {getStatusBadge(session.status)}
                </h1>
                <p className="text-gray-400 text-sm mt-1">ID: {session._id}</p>
              </div>

              {/* If we had actions like Cancel/Delete, they'd go here */}
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Session Info */}
              <Card className="backdrop-blur-3xl bg-white/5 border-white/10 md:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Calendar className="w-5 h-5 text-purple-400" />
                    Date & Time
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <p className="text-gray-400 text-sm">Date</p>
                    <p className="text-xl font-medium">
                      {formatDate(session.startTime)}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Time</p>
                    <p className="text-xl font-medium">
                      {formatTime(session.startTime)} -{" "}
                      {formatTime(session.endTime)}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Topic</p>
                    <p
                      className="text-xl font-medium truncate"
                      title={session.topic}
                    >
                      {session.topic || "N/A"}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Participants */}
              <Card className="backdrop-blur-3xl bg-white/5 border-white/10">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <User className="w-5 h-5 text-cyan-400" />
                    Mentor
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-cyan-900/50 flex items-center justify-center text-cyan-400 text-lg font-bold border border-cyan-500/20">
                      {mentor.username?.[0]?.toUpperCase() || "M"}
                    </div>
                    <div>
                      <p className="font-medium text-lg">{mentor.username}</p>
                      <div className="flex items-center gap-2 text-gray-400 text-sm">
                        <Mail className="w-3 h-3" />
                        {mentor.email}
                      </div>
                    </div>
                  </div>
                  {/* Mentor Feedback Display */}
                  <div className="pt-4 border-t border-white/10 mt-4 h-full">
                    <p className="text-gray-400 text-sm mb-3 font-medium uppercase tracking-wider">
                      Feedback Submitted
                    </p>
                    {session.mentorFeedback ? (
                      <div className="bg-white/5 p-4 rounded-lg border border-white/5">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge
                            variant="outline"
                            className="border-cyan-500/30 text-cyan-300 bg-cyan-500/10"
                          >
                            {session.mentorFeedback.status}
                          </Badge>
                          <span className="text-xs text-gray-500 ml-auto">
                            {formatDate(session.mentorFeedback.submittedAt)}
                          </span>
                        </div>
                        {session.mentorFeedback.notes ? (
                          <div className="flex gap-2">
                            <MessageSquare className="w-4 h-4 text-gray-500 shrink-0 mt-1" />
                            <p className="text-gray-300 italic">
                              &quot;{session.mentorFeedback.notes}&quot;
                            </p>
                          </div>
                        ) : (
                          <p className="text-gray-500 text-sm italic">
                            No additional notes provided.
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="text-gray-500 italic text-sm flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" />
                        Not submitted yet
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="backdrop-blur-3xl bg-white/5 border-white/10">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <User className="w-5 h-5 text-purple-400" />
                    Student
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-purple-900/50 flex items-center justify-center text-purple-400 text-lg font-bold border border-purple-500/20">
                      {mentee.username?.[0]?.toUpperCase() || "S"}
                    </div>
                    <div>
                      <p className="font-medium text-lg">{mentee.username}</p>
                      <div className="flex items-center gap-2 text-gray-400 text-sm">
                        <Mail className="w-3 h-3" />
                        {mentee.email}
                      </div>
                    </div>
                  </div>
                  {/* Student Feedback Display */}
                  <div className="pt-4 border-t border-white/10 mt-4 h-full">
                    <p className="text-gray-400 text-sm mb-3 font-medium uppercase tracking-wider">
                      Feedback Submitted
                    </p>
                    {session.studentFeedback ? (
                      <div className="bg-white/5 p-4 rounded-lg border border-white/5">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`w-4 h-4 ${star <= (session.studentFeedback?.rating || 0) ? "fill-yellow-400 text-yellow-400" : "text-gray-600"}`}
                              />
                            ))}
                          </div>
                          <span className="text-xs text-gray-500">
                            {formatDate(session.studentFeedback.submittedAt)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className="border-purple-500/30 text-purple-300 bg-purple-500/10"
                          >
                            {session.studentFeedback.status}
                          </Badge>
                        </div>
                      </div>
                    ) : (
                      <div className="text-gray-500 italic text-sm flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" />
                        Not submitted yet
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
