"use client"

import { useEffect, useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import {
  fetchAdminBugReports,
  updateBugReportStatus,
  BugReport,
  fetchAdminSuggestions,
} from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Bug,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  Video,
  User,
} from "lucide-react"
import { AdminSidebar } from "@/components/admin/AdminSidebar"

export default function AdminBugReportsPage() {
  const router = useRouter()
  const [bugReports, setBugReports] = useState<BugReport[]>([])
  const [loading, setLoading] = useState(true)
  const [adminToken, setAdminToken] = useState<string | null>(null)
  const [selectedBugReport, setSelectedBugReport] = useState<BugReport | null>(
    null
  )
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false)
  const [reviewNotes, setReviewNotes] = useState("")
  const [resolutionNotes, setResolutionNotes] = useState("")
  const [newStatus, setNewStatus] = useState<
    "pending" | "in_progress" | "resolved" | "rejected"
  >("pending")
  const [newPriority, setNewPriority] = useState<
    "low" | "medium" | "high" | "critical"
  >("medium")
  const [activeTab, setActiveTab] = useState<
    "pending" | "in_progress" | "resolved" | "rejected" | "all"
  >("pending")
  const [pendingSuggestionsCount, setPendingSuggestionsCount] = useState(0)

  // Monitor inactivity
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
    if (adminToken) {
      loadBugReports()
      loadPendingCounts()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken, activeTab])

  const loadPendingCounts = async () => {
    if (!adminToken) return
    try {
      const suggestionsData = await fetchAdminSuggestions(
        adminToken,
        "pending"
      ).catch(() => ({ suggestions: [] }))
      setPendingSuggestionsCount(suggestionsData.suggestions.length)
    } catch (err) {
      console.error("Error loading pending counts:", err)
    }
  }

  const loadBugReports = async () => {
    if (!adminToken) return
    try {
      setLoading(true)
      const status = activeTab === "all" ? undefined : activeTab
      const data = await fetchAdminBugReports(adminToken, { status })
      setBugReports(data.bugReports)
    } catch (err) {
      console.error("Error loading bug reports:", err)
    } finally {
      setLoading(false)
    }
  }

  const handleOpenReview = (bugReport: BugReport) => {
    setSelectedBugReport(bugReport)
    setNewStatus(bugReport.status)
    setNewPriority(bugReport.priority || "medium")
    setReviewNotes(bugReport.reviewNotes || "")
    setResolutionNotes(bugReport.resolutionNotes || "")
    setReviewDialogOpen(true)
  }

  const handleUpdateStatus = async () => {
    if (!adminToken || !selectedBugReport) return
    try {
      await updateBugReportStatus(adminToken, selectedBugReport._id, {
        status: newStatus,
        priority: newPriority,
        reviewNotes: reviewNotes || undefined,
        resolutionNotes: resolutionNotes || undefined,
      })
      setReviewDialogOpen(false)
      await loadBugReports()
    } catch (err) {
      console.error("Error updating bug report:", err)
      alert(err instanceof Error ? err.message : "Failed to update bug report")
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<
      string,
      "default" | "secondary" | "destructive" | "outline"
    > = {
      pending: "outline",
      in_progress: "default",
      resolved: "secondary",
      rejected: "destructive",
    }
    return (
      <Badge variant={variants[status] || "default"}>
        {status.replace("_", " ").toUpperCase()}
      </Badge>
    )
  }

  const getPriorityBadge = (priority?: string) => {
    if (!priority) return null
    const colors: Record<string, string> = {
      low: "bg-blue-500/20 text-blue-300 border-blue-500/50",
      medium: "bg-yellow-500/20 text-yellow-300 border-yellow-500/50",
      high: "bg-orange-500/20 text-orange-300 border-orange-500/50",
      critical: "bg-red-500/20 text-red-300 border-red-500/50",
    }
    return (
      <Badge className={colors[priority] || ""}>{priority.toUpperCase()}</Badge>
    )
  }

  const filteredBugReports = useMemo(() => {
    if (activeTab === "all") return bugReports
    return bugReports.filter((br) => br.status === activeTab)
  }, [bugReports, activeTab])

  const pendingCount = bugReports.filter((br) => br.status === "pending").length

  return (
    <div className="flex min-h-screen bg-[#0A0416]">
      <AdminSidebar
        pendingCount={pendingSuggestionsCount}
        pendingBugReportsCount={pendingCount}
      />

      <div className="flex-1 overflow-auto ml-64">
        {loading ? (
          <div className="min-h-screen flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#b026ff] mx-auto mb-4"></div>
              <p className="text-white/60">Loading bug reports...</p>
            </div>
          </div>
        ) : (
          <div className="max-w-[1600px] mx-auto px-6 py-8">
            {/* Header */}
            <div className="mb-8">
              <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">
                <Bug className="w-10 h-10 text-[#B899D6]" />
                <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
                  Bug Reports
                </span>
              </h1>
              <p className="text-lg text-white/70">
                Review and manage bug reports submitted by users
              </p>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-6 border-b border-white/10">
              {[
                {
                  id: "pending",
                  label: "Pending",
                  count: bugReports.filter((br) => br.status === "pending")
                    .length,
                },
                {
                  id: "in_progress",
                  label: "In Progress",
                  count: bugReports.filter((br) => br.status === "in_progress")
                    .length,
                },
                {
                  id: "resolved",
                  label: "Resolved",
                  count: bugReports.filter((br) => br.status === "resolved")
                    .length,
                },
                {
                  id: "rejected",
                  label: "Rejected",
                  count: bugReports.filter((br) => br.status === "rejected")
                    .length,
                },
                { id: "all", label: "All", count: bugReports.length },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`px-4 py-2 border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? "border-[#B899D6] text-white"
                      : "border-transparent text-white/60 hover:text-white/80"
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>

            {/* Bug Reports List */}
            <div className="space-y-4">
              {filteredBugReports.length === 0 ? (
                <div className="text-center py-12 bg-[#1A1528]/40 backdrop-blur-md border border-white/10 rounded-xl">
                  <Bug className="w-12 h-12 mx-auto mb-4 text-white/40" />
                  <p className="text-white/60">No bug reports found</p>
                </div>
              ) : (
                filteredBugReports.map((bugReport) => (
                  <div
                    key={bugReport._id}
                    className="bg-[#1A1528]/40 backdrop-blur-md border border-white/10 rounded-xl p-6 hover:border-[#8A6FA0]/50 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-xl font-semibold text-white">
                            {bugReport.title}
                          </h3>
                          {getStatusBadge(bugReport.status)}
                          {getPriorityBadge(bugReport.priority)}
                        </div>
                        <p className="text-white/70 mb-4 line-clamp-2">
                          {bugReport.description}
                        </p>
                        <div className="flex flex-wrap gap-4 text-sm text-white/60">
                          {bugReport.submittedBy && (
                            <div className="flex items-center gap-2">
                              <User className="w-4 h-4" />
                              <span>{bugReport.submittedBy.username}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4" />
                            <span>
                              {new Date(
                                bugReport.createdAt
                              ).toLocaleDateString()}
                            </span>
                          </div>
                          {bugReport.url && (
                            <a
                              href={bugReport.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 hover:text-[#B899D6] transition-colors"
                            >
                              <ExternalLink className="w-4 h-4" />
                              <span>View Page</span>
                            </a>
                          )}
                          {bugReport.attachments &&
                            bugReport.attachments.length > 0 && (
                              <div className="flex items-center gap-2">
                                {bugReport.attachments[0].type === "image" ? (
                                  <ImageIcon className="w-4 h-4" />
                                ) : (
                                  <Video className="w-4 h-4" />
                                )}
                                <span>
                                  {bugReport.attachments.length} attachment(s)
                                </span>
                              </div>
                            )}
                        </div>
                      </div>
                      <Button
                        onClick={() => handleOpenReview(bugReport)}
                        variant="outline"
                        className="ml-4"
                      >
                        Review
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Review Dialog */}
      <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-[#1A1528] border-[#8A6FA0]/30">
          <DialogHeader>
            <DialogTitle className="text-2xl text-white">
              Review Bug Report
            </DialogTitle>
            <DialogDescription className="text-white/70">
              {selectedBugReport?.title}
            </DialogDescription>
          </DialogHeader>

          {selectedBugReport && (
            <div className="space-y-6 mt-4">
              {/* Description */}
              <div>
                <Label className="text-white/90">Description</Label>
                <p className="text-white/70 mt-1 whitespace-pre-wrap">
                  {selectedBugReport.description}
                </p>
              </div>

              {/* Steps to Reproduce */}
              {selectedBugReport.stepsToReproduce && (
                <div>
                  <Label className="text-white/90">Steps to Reproduce</Label>
                  <p className="text-white/70 mt-1 whitespace-pre-wrap">
                    {selectedBugReport.stepsToReproduce}
                  </p>
                </div>
              )}

              {/* Expected vs Actual */}
              {(selectedBugReport.expectedBehavior ||
                selectedBugReport.actualBehavior) && (
                <div className="grid grid-cols-2 gap-4">
                  {selectedBugReport.expectedBehavior && (
                    <div>
                      <Label className="text-white/90">Expected Behavior</Label>
                      <p className="text-white/70 mt-1 whitespace-pre-wrap">
                        {selectedBugReport.expectedBehavior}
                      </p>
                    </div>
                  )}
                  {selectedBugReport.actualBehavior && (
                    <div>
                      <Label className="text-white/90">Actual Behavior</Label>
                      <p className="text-white/70 mt-1 whitespace-pre-wrap">
                        {selectedBugReport.actualBehavior}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Browser & Device Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-white/90">Browser Information</Label>
                  <p className="text-white/70 mt-1 text-sm">
                    {selectedBugReport.browserInfo}
                  </p>
                </div>
                <div>
                  <Label className="text-white/90">Device Information</Label>
                  <p className="text-white/70 mt-1 text-sm">
                    {selectedBugReport.deviceInfo}
                  </p>
                </div>
              </div>

              {/* Attachments */}
              {selectedBugReport.attachments &&
                selectedBugReport.attachments.length > 0 && (
                  <div>
                    <Label className="text-white/90">Attachments</Label>
                    <div className="grid grid-cols-3 gap-4 mt-2">
                      {selectedBugReport.attachments.map((attachment, idx) => (
                        <div
                          key={idx}
                          className="border border-[#8A6FA0]/30 rounded-lg overflow-hidden"
                        >
                          {attachment.type === "image" ? (
                            <Image
                              src={attachment.url}
                              alt={attachment.label}
                              width={400}
                              height={128}
                              className="w-full h-32 object-cover"
                            />
                          ) : (
                            <div className="w-full h-32 bg-[#271E37] flex items-center justify-center">
                              <Video className="w-8 h-8 text-[#8A6FA0]" />
                            </div>
                          )}
                          <p className="text-xs text-white/70 p-2 truncate">
                            {attachment.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* Status and Priority */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-white/90">Status</Label>
                  <Select
                    value={newStatus}
                    onValueChange={(
                      value: "pending" | "in_progress" | "resolved" | "rejected"
                    ) => setNewStatus(value)}
                  >
                    <SelectTrigger className="bg-[#271E37] border-[#8A6FA0]/30 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#1A1528] border-[#8A6FA0]/30">
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-white/90">Priority</Label>
                  <Select
                    value={newPriority}
                    onValueChange={(
                      value: "low" | "medium" | "high" | "critical"
                    ) => setNewPriority(value)}
                  >
                    <SelectTrigger className="bg-[#271E37] border-[#8A6FA0]/30 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#1A1528] border-[#8A6FA0]/30">
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Review Notes */}
              <div>
                <Label className="text-white/90">Review Notes</Label>
                <Textarea
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Add review notes..."
                  className="bg-[#271E37] border-[#8A6FA0]/30 text-white mt-1"
                  rows={3}
                />
              </div>

              {/* Resolution Notes */}
              {(newStatus === "resolved" || newStatus === "rejected") && (
                <div>
                  <Label className="text-white/90">
                    {newStatus === "resolved"
                      ? "Resolution Notes"
                      : "Rejection Notes"}
                  </Label>
                  <Textarea
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    placeholder={
                      newStatus === "resolved"
                        ? "Describe how the bug was resolved..."
                        : "Explain why this bug report was rejected..."
                    }
                    className="bg-[#271E37] border-[#8A6FA0]/30 text-white mt-1"
                    rows={3}
                  />
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setReviewDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleUpdateStatus}>Update Status</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
