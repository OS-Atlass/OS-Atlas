"use client"

import { useEffect, useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import {
  fetchAdminShowcaseProjects,
  updateShowcaseStatus,
  ShowcaseProject,
  fetchAdminSuggestions,
  getMentors,
  assignShowcaseMentor,
  MentorProfile,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Check,
  X,
  Edit,
  ExternalLink,
  FileText,
  Github,
  User,
  Settings,
} from "lucide-react"
import { AdminSidebar } from "@/components/admin/AdminSidebar"
import { CompassLoader } from "@/components/ui/compass-loader"

export default function AdminShowcasePage() {
  const router = useRouter()
  const [projects, setProjects] = useState<ShowcaseProject[]>([])
  const [loading, setLoading] = useState(true)
  const [adminToken, setAdminToken] = useState<string | null>(null)

  // Mentor Assignment State
  const [mentors, setMentors] = useState<
    (MentorProfile & { availableSlots: number })[]
  >([])
  const [mentorDialogOpen, setMentorDialogOpen] = useState(false)
  const [selectedMentor, setSelectedMentor] = useState<string>("")

  const [selectedProject, setSelectedProject] =
    useState<ShowcaseProject | null>(null)
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false)
  const [reviewNotes, setReviewNotes] = useState("")
  const [activeTab, setActiveTab] = useState<
    "pending" | "updated_submissions" | "changes_requested" | "approved"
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
      loadProjects()
      loadPendingCounts()
      loadMentors()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken])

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

  const loadProjects = async () => {
    if (!adminToken) return
    try {
      setLoading(true)
      const data = await fetchAdminShowcaseProjects(adminToken)
      setProjects(data.projects)
    } catch (err) {
      console.error("Error loading showcase projects:", err)
    } finally {
      setLoading(false)
    }
  }

  const loadMentors = async () => {
    try {
      const data = await getMentors()
      setMentors(data.mentors)
    } catch (err) {
      console.error("Error loading mentors:", err)
    }
  }

  const handleAction = async (
    projectId: string,
    status: "approved" | "rejected" | "changes_requested"
  ) => {
    if (!adminToken) return
    try {
      await updateShowcaseStatus(adminToken, projectId, status)
      await loadProjects()
      await loadPendingCounts()
    } catch (err) {
      console.error("Error updating project status:", err)
    }
  }

  const handleReviewSubmit = async () => {
    if (!adminToken || !selectedProject) return
    try {
      await updateShowcaseStatus(
        adminToken,
        selectedProject._id,
        "changes_requested",
        reviewNotes
      )
      setReviewDialogOpen(false)
      setReviewNotes("")
      setSelectedProject(null)
      await loadProjects()
      await loadPendingCounts()
    } catch (err) {
      console.error("Error submitting review:", err)
    }
  }

  const handleAssignMentorSubmit = async () => {
    if (!adminToken || !selectedProject || !selectedMentor) return
    try {
      await assignShowcaseMentor(
        adminToken,
        selectedProject._id,
        selectedMentor
      )
      setMentorDialogOpen(false)
      setSelectedMentor("")
      setSelectedProject(null)
      await loadProjects()
      // Optional: Show success toast
    } catch (err) {
      console.error("Error assigning mentor:", err)
      alert("Failed to assign mentor")
    }
  }

  const openReviewDialog = (project: ShowcaseProject) => {
    setSelectedProject(project)
    setReviewNotes("")
    setReviewDialogOpen(true)
  }

  const openMentorDialog = (project: ShowcaseProject) => {
    setSelectedProject(project)
    setSelectedMentor("")
    setMentorDialogOpen(true)
  }

  // Calculate pending count for sidebar (only count new submissions, not revisions)
  // Memoize to prevent recalculation on tab changes
  const pendingShowcaseCount = useMemo(() => {
    return projects.filter(
      (p) => p.status === "pending" && (p.revisionCount || 0) === 0
    ).length
  }, [projects])

  return (
    <div className="flex min-h-screen bg-[#0A0416]">
      <AdminSidebar
        pendingCount={pendingSuggestionsCount}
        pendingShowcaseCount={pendingShowcaseCount}
      />

      <div className="flex-1 overflow-auto ml-64">
        {loading && projects.length === 0 ? (
          <div className="min-h-screen flex items-center justify-center">
            <CompassLoader size={48} />
          </div>
        ) : (
          <div className="max-w-[1600px] mx-auto px-6 py-8">
            {/* Header */}
            <div className="mb-8 pb-6 border-b border-white/5">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent mb-2">
                    Showcase Reviews
                  </h1>
                  <p className="text-white/50 text-sm">
                    Review and manage student project submissions
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => router.push("/pgpnsn/settings")}
                  aria-label="Open settings"
                  className="p-2.5 rounded-xl bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 text-white/60 hover:text-white hover:bg-white/10 transition-all"
                >
                  <Settings className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-1 mt-8 mb-6 p-1 bg-white/5 rounded-xl border border-white/10 backdrop-blur-sm">
              <button
                onClick={() => setActiveTab("pending")}
                className={`relative flex-1 px-4 py-2.5 text-sm font-semibold transition-all duration-200 rounded-lg ${
                  activeTab === "pending"
                    ? "text-white bg-gradient-to-r from-[#b026ff]/20 to-[#26efff]/20 shadow-lg shadow-[#b026ff]/10"
                    : "text-white/50 hover:text-white/80 hover:bg-white/5"
                }`}
              >
                New Submissions
                {activeTab === "pending" && (
                  <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#b026ff]/10 to-[#26efff]/10 border border-[#b026ff]/20" />
                )}
              </button>
              <button
                onClick={() => setActiveTab("updated_submissions")}
                className={`relative flex-1 px-4 py-2.5 text-sm font-semibold transition-all duration-200 rounded-lg ${
                  activeTab === "updated_submissions"
                    ? "text-white bg-gradient-to-r from-[#b026ff]/20 to-[#26efff]/20 shadow-lg shadow-[#b026ff]/10"
                    : "text-white/50 hover:text-white/80 hover:bg-white/5"
                }`}
              >
                Updated Submissions
                {activeTab === "updated_submissions" && (
                  <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#b026ff]/10 to-[#26efff]/10 border border-[#b026ff]/20" />
                )}
              </button>
              <button
                onClick={() => setActiveTab("changes_requested")}
                className={`relative flex-1 px-4 py-2.5 text-sm font-semibold transition-all duration-200 rounded-lg ${
                  activeTab === "changes_requested"
                    ? "text-white bg-gradient-to-r from-[#b026ff]/20 to-[#26efff]/20 shadow-lg shadow-[#b026ff]/10"
                    : "text-white/50 hover:text-white/80 hover:bg-white/5"
                }`}
              >
                Changes Requested
                {activeTab === "changes_requested" && (
                  <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#b026ff]/10 to-[#26efff]/10 border border-[#b026ff]/20" />
                )}
              </button>
              <button
                onClick={() => setActiveTab("approved")}
                className={`relative flex-1 px-4 py-2.5 text-sm font-semibold transition-all duration-200 rounded-lg ${
                  activeTab === "approved"
                    ? "text-white bg-gradient-to-r from-[#b026ff]/20 to-[#26efff]/20 shadow-lg shadow-[#b026ff]/10"
                    : "text-white/50 hover:text-white/80 hover:bg-white/5"
                }`}
              >
                Approved
                {activeTab === "approved" && (
                  <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#b026ff]/10 to-[#26efff]/10 border border-[#b026ff]/20" />
                )}
              </button>
            </div>

            {/* Projects List */}
            <div className="mt-6">
              {projects.filter((p) => {
                if (activeTab === "updated_submissions") {
                  return p.status === "pending" && (p.revisionCount || 0) > 0
                } else if (activeTab === "pending") {
                  return p.status === "pending" && (p.revisionCount || 0) === 0
                } else {
                  return p.status === activeTab
                }
              }).length === 0 ? (
                <div className="mt-12 flex flex-col items-center justify-center py-20 px-6">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-white/10 to-white/5 flex items-center justify-center mb-6 border border-white/10 backdrop-blur-xl">
                    <Check className="w-10 h-10 text-emerald-400" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2">
                    No projects found
                  </h3>
                  <p className="text-white/50 text-sm max-w-md text-center">
                    There are no{" "}
                    {activeTab === "pending"
                      ? "new submissions"
                      : activeTab === "updated_submissions"
                        ? "updated submissions"
                        : activeTab === "changes_requested"
                          ? "projects with requested changes"
                          : "approved projects"}{" "}
                    at this time.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 mt-6">
                  {projects
                    .filter((p) => {
                      if (activeTab === "updated_submissions") {
                        return (
                          p.status === "pending" && (p.revisionCount || 0) > 0
                        )
                      } else if (activeTab === "pending") {
                        return (
                          p.status === "pending" && (p.revisionCount || 0) === 0
                        )
                      } else {
                        return p.status === activeTab
                      }
                    })
                    .map((project) => (
                      <div
                        key={project._id}
                        className="group relative bg-gradient-to-br from-[#1A1528]/80 to-[#1A1528]/40 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden hover:border-white/20 hover:shadow-xl hover:shadow-[#b026ff]/5 transition-all duration-300"
                      >
                        <div className="absolute inset-0 bg-gradient-to-br from-[#b026ff]/5 via-transparent to-[#26efff]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                        {/* Header Bar */}
                        <div className="relative flex items-center justify-between px-6 py-4 bg-gradient-to-r from-white/10 to-white/5 border-b border-white/10 backdrop-blur-sm">
                          <div className="flex items-center gap-3 flex-wrap">
                            <Badge className="bg-gradient-to-r from-white/15 to-white/5 text-white border border-white/10 px-3 py-1 rounded-lg font-semibold text-xs uppercase tracking-wider">
                              {project.program} {project.year}
                            </Badge>
                            {(project.revisionCount || 0) > 0 && (
                              <Badge className="bg-gradient-to-r from-blue-500/30 to-blue-600/30 text-blue-200 border border-blue-500/40 px-2.5 py-1 rounded-lg text-xs font-medium shadow-lg shadow-blue-500/10">
                                Revision {project.revisionCount}
                              </Badge>
                            )}
                            {project.status === "changes_requested" && (
                              <Badge className="bg-gradient-to-r from-yellow-500/30 to-yellow-600/30 text-yellow-200 border border-yellow-500/40 px-2.5 py-1 rounded-lg text-xs font-medium shadow-lg shadow-yellow-500/10">
                                Changes Requested
                              </Badge>
                            )}
                            {project.assignedMentor && (
                              <Badge className="bg-gradient-to-r from-purple-500/30 to-purple-600/30 text-purple-200 border border-purple-500/40 px-2.5 py-1 rounded-lg text-xs font-medium shadow-lg shadow-purple-500/10 flex items-center gap-1">
                                <User className="w-3 h-3" />
                                {typeof project.assignedMentor === "object"
                                  ? (
                                      project.assignedMentor as {
                                        username: string
                                      }
                                    ).username
                                  : "Mentor Assigned"}
                              </Badge>
                            )}
                          </div>
                          <div className="flex flex-col items-end">
                            <span className="text-xs text-white/50 font-medium">
                              {new Date(project.createdAt).toLocaleDateString(
                                "en-US",
                                {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                }
                              )}
                            </span>
                          </div>
                        </div>

                        {/* Content */}
                        <div className="relative p-6">
                          {/* Title and Organization */}
                          <div className="mb-5">
                            <h3 className="text-xl font-bold text-white mb-2 leading-tight">
                              {project.projectName}
                            </h3>
                            <div className="flex items-center gap-2">
                              <div className="w-1.5 h-1.5 rounded-full bg-[#b026ff]" />
                              <p className="text-sm text-white/70 font-medium">
                                {project.organizationName}
                              </p>
                            </div>
                          </div>

                          {/* Description */}
                          <p className="text-sm text-white/80 mb-5 line-clamp-3 leading-relaxed">
                            {project.description}
                          </p>

                          {/* Tags */}
                          {project.tags && project.tags.length > 0 && (
                            <div className="flex flex-wrap gap-2 mb-5">
                              {project.tags.map((tag, i) => (
                                <span
                                  key={i}
                                  className="px-3 py-1.5 text-xs bg-gradient-to-r from-white/10 to-white/5 text-white/80 border border-white/10 rounded-lg font-medium backdrop-blur-sm"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Links and Student Info Row */}
                          <div className="flex items-center justify-between pt-5 border-t border-white/10">
                            {/* Links */}
                            <div className="flex items-center gap-3">
                              {project.proposalUrl && (
                                <a
                                  href={project.proposalUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="group/link flex items-center gap-1.5 text-xs bg-gradient-to-r from-[#b026ff]/20 to-[#26efff]/20 text-[#b026ff] px-3 py-1.5 rounded-lg border border-[#b026ff]/30 hover:from-[#b026ff]/30 hover:to-[#26efff]/30 hover:border-[#b026ff]/50 transition-all duration-200"
                                >
                                  <FileText className="w-3.5 h-3.5 group-hover/link:scale-110 transition-transform" />
                                  Proposal
                                </a>
                              )}
                              {project.codeUrl && (
                                <a
                                  href={project.codeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="group/link flex items-center gap-1.5 text-xs bg-gradient-to-r from-[#b026ff]/20 to-[#26efff]/20 text-[#b026ff] px-3 py-1.5 rounded-lg border border-[#b026ff]/30 hover:from-[#b026ff]/30 hover:to-[#26efff]/30 hover:border-[#b026ff]/50 transition-all duration-200"
                                >
                                  <Github className="w-3.5 h-3.5 group-hover/link:scale-110 transition-transform" />
                                  Code
                                </a>
                              )}
                              {project.projectUrl && (
                                <a
                                  href={project.projectUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="group/link flex items-center gap-1.5 text-xs bg-gradient-to-r from-[#b026ff]/20 to-[#26efff]/20 text-[#b026ff] px-3 py-1.5 rounded-lg border border-[#b026ff]/30 hover:from-[#b026ff]/30 hover:to-[#26efff]/30 hover:border-[#b026ff]/50 transition-all duration-200"
                                >
                                  <ExternalLink className="w-3.5 h-3.5 group-hover/link:scale-110 transition-transform" />
                                  Project
                                </a>
                              )}
                            </div>

                            {/* Student Info */}
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#b026ff] to-[#26efff] flex items-center justify-center text-white text-xs font-bold">
                                {(project.studentName || "S")[0].toUpperCase()}
                              </div>
                              <div className="flex flex-col">
                                <span className="text-xs text-white/40">
                                  Student
                                </span>
                                <span className="text-sm text-white/90 font-medium">
                                  {project.studentName}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Actions Footer */}
                        {project.status !== "approved" && (
                          <div className="relative px-6 py-4 bg-gradient-to-r from-white/10 to-white/5 border-t border-white/10 flex items-center justify-end gap-2.5 backdrop-blur-sm">
                            <Button
                              onClick={() =>
                                handleAction(project._id, "approved")
                              }
                              className="h-9 px-4 text-xs font-semibold bg-gradient-to-r from-emerald-500/20 to-emerald-600/20 text-emerald-300 hover:from-emerald-500/30 hover:to-emerald-600/30 border border-emerald-500/30 rounded-xl shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20 transition-all duration-200"
                            >
                              <Check className="w-4 h-4 mr-1.5" />
                              Approve
                            </Button>
                            <Button
                              onClick={() => openReviewDialog(project)}
                              className="h-9 px-4 text-xs font-semibold bg-gradient-to-r from-yellow-500/20 to-yellow-600/20 text-yellow-300 hover:from-yellow-500/30 hover:to-yellow-600/30 border border-yellow-500/30 rounded-xl shadow-lg shadow-yellow-500/10 hover:shadow-yellow-500/20 transition-all duration-200"
                            >
                              <Edit className="w-4 h-4 mr-1.5" />
                              Request Changes
                            </Button>
                            <Button
                              onClick={() => openMentorDialog(project)}
                              className="h-9 px-4 text-xs font-semibold bg-gradient-to-r from-blue-500/20 to-blue-600/20 text-blue-300 hover:from-blue-500/30 hover:to-blue-600/30 border border-blue-500/30 rounded-xl shadow-lg shadow-blue-500/10 hover:shadow-blue-500/20 transition-all duration-200"
                            >
                              <User className="w-4 h-4 mr-1.5" />
                              Mentor
                            </Button>
                            <Button
                              onClick={() =>
                                handleAction(project._id, "rejected")
                              }
                              className="h-9 px-4 text-xs font-semibold bg-gradient-to-r from-rose-500/20 to-rose-600/20 text-rose-300 hover:from-rose-500/30 hover:to-rose-600/30 border border-rose-500/30 rounded-xl shadow-lg shadow-rose-500/10 hover:shadow-rose-500/20 transition-all duration-200"
                            >
                              <X className="w-4 h-4 mr-1.5" />
                              Decline
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Review Dialog */}
            <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
              <DialogContent className="bg-gradient-to-br from-[#1A1528]/95 to-[#1A1528]/90 backdrop-blur-2xl border-white/20 text-white sm:max-w-[550px] shadow-2xl shadow-[#b026ff]/10">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-white to-white/80 bg-clip-text text-transparent">
                    Request Changes
                  </DialogTitle>
                  <DialogDescription className="text-white/50 text-sm mt-2">
                    Provide feedback for the student to improve their proposal.
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-5 py-6">
                  <div>
                    <label className="text-sm font-semibold text-white/80 mb-2 block">
                      Review Notes
                    </label>
                    <Textarea
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                      placeholder="Please explain what needs to be changed..."
                      className="bg-white/5 border-white/10 text-white min-h-[180px] focus:border-[#b026ff]/50 focus:ring-2 focus:ring-[#b026ff]/20 rounded-xl transition-all placeholder:text-white/30"
                    />
                  </div>
                </div>

                <div className="flex gap-3 justify-end pt-4 border-t border-white/10">
                  <Button
                    variant="outline"
                    onClick={() => setReviewDialogOpen(false)}
                    className="border-white/20 text-white/80 hover:bg-white/10 hover:text-white bg-transparent rounded-xl px-6"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleReviewSubmit}
                    className="bg-gradient-to-r from-[#b026ff] to-[#26efff] hover:from-[#b026ff]/90 hover:to-[#26efff]/90 text-white font-semibold rounded-xl px-6 shadow-lg shadow-[#b026ff]/30 hover:shadow-[#b026ff]/40 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={!reviewNotes.trim()}
                  >
                    Submit Request
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            {/* Mentor Assignment Dialog */}
            <Dialog open={mentorDialogOpen} onOpenChange={setMentorDialogOpen}>
              <DialogContent className="bg-gradient-to-br from-[#1A1528]/95 to-[#1A1528]/90 backdrop-blur-2xl border-white/20 text-white sm:max-w-[400px] shadow-2xl shadow-[#b026ff]/10">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-white to-white/80 bg-clip-text text-transparent">
                    Assign Mentor
                  </DialogTitle>
                  <DialogDescription className="text-white/50 text-sm mt-2">
                    Select a mentor to review this proposal.
                  </DialogDescription>
                </DialogHeader>

                <div className="py-6 space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-white/80">
                      Select Mentor
                    </label>
                    <Select
                      value={selectedMentor}
                      onValueChange={setSelectedMentor}
                    >
                      <SelectTrigger className="bg-white/5 border-white/10 text-white">
                        <SelectValue placeholder="Choose a mentor" />
                      </SelectTrigger>
                      <SelectContent className="bg-[#1A1528] border-white/10 text-white">
                        {mentors.map((mentor) => (
                          <SelectItem key={mentor._id} value={mentor._id}>
                            {mentor.username}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex gap-3 justify-end pt-4 border-t border-white/10">
                  <Button
                    variant="outline"
                    onClick={() => setMentorDialogOpen(false)}
                    className="border-white/20 text-white/80 hover:bg-white/10 hover:text-white bg-transparent rounded-xl px-6"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleAssignMentorSubmit}
                    className="bg-gradient-to-r from-[#b026ff] to-[#26efff] hover:from-[#b026ff]/90 hover:to-[#26efff]/90 text-white font-semibold rounded-xl px-6"
                    disabled={!selectedMentor}
                  >
                    Assign
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </div>
    </div>
  )
}
