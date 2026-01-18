"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import {
  fetchMentorApplications,
  approveMentorApplication,
  rejectMentorApplication,
  getMentors,
  type MentorApplication,
  type MentorProfile,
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
  Check,
  X,
  ExternalLink,
  GraduationCap,
  Briefcase,
  Mail,
  User,
  Calendar,
  Download,
  Star,
  Clock,
  Code2,
  Github,
  Linkedin,
} from "lucide-react"
import { AdminSidebar } from "@/components/admin/AdminSidebar"
import { toast } from "sonner"
import { CompassLoader } from "@/components/ui/compass-loader"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export default function AdminMentorsPage() {
  const router = useRouter()
  const [applications, setApplications] = useState<MentorApplication[]>([])
  const [mentors, setMentors] = useState<
    (MentorProfile & {
      availableSlots: number
      averageRating: number
      ratingCount: number
    })[]
  >([])
  const [loading, setLoading] = useState(true)
  const [adminToken, setAdminToken] = useState<string | null>(null)
  const [selectedApplication, setSelectedApplication] =
    useState<MentorApplication | null>(null)
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false)
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false)
  const [reviewNotes, setReviewNotes] = useState("")
  const [processing, setProcessing] = useState(false)

  const [activeTab, setActiveTab] = useState<"ACTIVE" | "PENDING" | "REJECTED">(
    "ACTIVE"
  )
  const [pendingCount, setPendingCount] = useState(0)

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
    loadData()
    loadPendingCounts()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken, activeTab])

  const loadData = async () => {
    if (!adminToken) return
    try {
      setLoading(true)
      if (activeTab === "ACTIVE") {
        const data = await getMentors()
        setMentors(data.mentors)
      } else {
        const data = await fetchMentorApplications(adminToken, activeTab as any)
        setApplications(data.applications)
      }
    } catch (err) {
      console.error("Error loading data:", err)
      toast.error("Failed to load data")
    } finally {
      setLoading(false)
    }
  }

  const loadPendingCounts = async () => {
    if (!adminToken) return
    try {
      const pendingData = await fetchMentorApplications(adminToken, "PENDING")
      setPendingCount(pendingData.applications.length)
    } catch (err) {
      console.error("Error loading pending counts:", err)
    }
  }

  const handleApprove = async () => {
    if (!adminToken || !selectedApplication) return

    setProcessing(true)
    try {
      await approveMentorApplication(adminToken, selectedApplication._id)
      toast.success(
        "Application approved successfully! Account created and credentials sent via email."
      )
      setReviewDialogOpen(false)
      setSelectedApplication(null)
      loadData()
      loadPendingCounts()
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to approve application"
      toast.error(errorMessage)
    } finally {
      setProcessing(false)
    }
  }

  const handleReject = async () => {
    if (!adminToken || !selectedApplication) return

    setProcessing(true)
    try {
      await rejectMentorApplication(
        adminToken,
        selectedApplication._id,
        reviewNotes || undefined
      )
      toast.success("Application rejected successfully")
      setRejectDialogOpen(false)
      setReviewNotes("")
      setSelectedApplication(null)
      loadData()
      loadPendingCounts()
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to reject application"
      toast.error(errorMessage)
    } finally {
      setProcessing(false)
    }
  }

  const openReviewDialog = (application: MentorApplication) => {
    setSelectedApplication(application)
    setReviewDialogOpen(true)
  }

  const openRejectDialog = (application: MentorApplication) => {
    setSelectedApplication(application)
    setRejectDialogOpen(true)
  }

  const getResumeUrl = (resumePath?: string) => {
    if (!resumePath) return null
    const baseUrl =
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      "https://os-atlas-backend-689708011722.us-central1.run.app"
    return `${baseUrl}${resumePath}`
  }

  const filteredApplications = applications.filter(
    (app) => app.status === activeTab
  )

  return (
    <div className="flex min-h-screen bg-[#0A0416]">
      <AdminSidebar
        pendingCount={pendingCount}
        pendingShowcaseCount={0}
        pendingMentorCount={pendingCount}
      />

      <div className="flex-1 overflow-auto ml-64">
        <div className="max-w-[1600px] mx-auto px-6 py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">
              Mentors Management
            </h1>
            <p className="text-white/60">
              Manage active mentors and review applications
            </p>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6">
            <button
              onClick={() => setActiveTab("ACTIVE")}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                activeTab === "ACTIVE"
                  ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                  : "bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
              }`}
            >
              Active Mentors
            </button>
            <button
              onClick={() => setActiveTab("PENDING")}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                activeTab === "PENDING"
                  ? "bg-[#b026ff]/20 text-[#b026ff] border border-[#b026ff]/30"
                  : "bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
              }`}
            >
              Requests ({pendingCount})
            </button>
            <button
              onClick={() => setActiveTab("REJECTED")}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                activeTab === "REJECTED"
                  ? "bg-red-500/20 text-red-400 border border-red-500/30"
                  : "bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
              }`}
            >
              Rejected
            </button>
          </div>

          {/* Content */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <CompassLoader size={32} />
            </div>
          ) : activeTab === "ACTIVE" ? (
            // Active Mentors Grid
            <>
              {mentors.length === 0 ? (
                <div className="backdrop-blur-xl bg-[#1A1528]/60 border border-white/10 p-8 rounded-2xl text-center">
                  <p className="text-white/60">No active mentors found</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {mentors.map((mentor) => (
                    <div
                      key={mentor._id}
                      onClick={() =>
                        router.push(`/pgpnsn/mentors/${mentor._id}`)
                      }
                      className="group relative flex flex-col h-full rounded-2xl border border-white/10 bg-[#1A1528]/60 backdrop-blur-xl hover:border-cyan-500/30 transition-all p-5 cursor-pointer"
                    >
                      {/* Rating Badge */}
                      <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10">
                        <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                        <span className="text-xs font-bold text-white">
                          {mentor.averageRating || "0.0"}
                          <span className="text-zinc-500 ml-1 text-[10px]">
                            ({mentor.ratingCount || 0})
                          </span>
                        </span>
                      </div>

                      <div className="flex items-start gap-4 mb-4">
                        <Avatar className="w-14 h-14 border-2 border-white/10">
                          <AvatarImage src={mentor.avatar} />
                          <AvatarFallback className="bg-zinc-800 text-white font-bold">
                            {mentor.username?.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h3 className="text-lg font-bold text-white line-clamp-1">
                            {mentor.mentorApplicationId?.fullName ||
                              mentor.username}
                          </h3>
                          <div className="flex items-center gap-2 text-xs text-white/50 mt-1">
                            <Mail className="w-3 h-3" />
                            <span className="truncate max-w-[150px]">
                              {mentor.email}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3 mb-4 flex-1">
                        <div className="flex items-center gap-2 text-xs text-white/70 bg-white/5 p-2 rounded-lg">
                          <Clock className="w-3.5 h-3.5 text-cyan-400" />
                          <span>
                            {mentor.mentorApplicationId?.weeklyAvailability ||
                              "Availability not set"}
                          </span>
                        </div>
                        {mentor.mentorApplicationId?.techStack && (
                          <div className="flex flex-wrap gap-1.5">
                            {mentor.mentorApplicationId.techStack
                              .slice(0, 4)
                              .map((tech, i) => (
                                <span
                                  key={i}
                                  className="px-2 py-0.5 rounded text-[10px] bg-cyan-500/10 text-cyan-300 border border-cyan-500/20"
                                >
                                  {tech}
                                </span>
                              ))}
                            {mentor.mentorApplicationId.techStack.length >
                              4 && (
                              <span className="px-2 py-0.5 rounded text-[10px] bg-white/5 text-white/50">
                                +
                                {mentor.mentorApplicationId.techStack.length -
                                  4}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-4 border-t border-white/10 mt-auto">
                        <div className="flex gap-2">
                          {mentor.mentorApplicationId?.githubUrl && (
                            <a
                              href={mentor.mentorApplicationId.githubUrl}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                            >
                              <Github className="w-4 h-4" />
                            </a>
                          )}
                          {mentor.mentorApplicationId?.linkedinUrl && (
                            <a
                              href={mentor.mentorApplicationId.linkedinUrl}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                            >
                              <Linkedin className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                          <span className="text-xs font-medium text-green-400">
                            Active
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            // Applications List (Pending/Rejected)
            <>
              {applications.length === 0 ? (
                <div className="backdrop-blur-xl bg-[#1A1528]/60 border border-white/10 p-8 rounded-2xl text-center">
                  <p className="text-white/60">
                    No {activeTab.toLowerCase()} applications found
                  </p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {applications.map((application) => (
                    <div
                      key={application._id}
                      className="backdrop-blur-xl bg-[#1A1528]/60 border border-white/10 rounded-xl p-6 hover:border-[#b026ff]/30 transition-all"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-3">
                            <h3 className="text-xl font-semibold text-white">
                              {application.fullName}
                            </h3>
                            <Badge
                              variant={
                                application.status === "APPROVED"
                                  ? "default"
                                  : application.status === "REJECTED"
                                    ? "destructive"
                                    : "secondary"
                              }
                            >
                              {application.status}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div className="flex items-center gap-2 text-white/60">
                              <Mail className="w-4 h-4" />
                              <span>{application.email}</span>
                            </div>

                            {application.collegeName && (
                              <div className="flex items-center gap-2 text-white/60">
                                <GraduationCap className="w-4 h-4" />
                                <span>
                                  {application.collegeName}
                                  {application.degree &&
                                    ` - ${application.degree}`}
                                  {application.major &&
                                    ` (${application.major})`}
                                </span>
                              </div>
                            )}

                            {application.githubUrl && (
                              <div className="flex items-center gap-2">
                                <a
                                  href={application.githubUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#b026ff] hover:text-[#b026ff]/80 flex items-center gap-1"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                  GitHub Profile
                                </a>
                              </div>
                            )}

                            {application.linkedinUrl && (
                              <div className="flex items-center gap-2">
                                <a
                                  href={application.linkedinUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#b026ff] hover:text-[#b026ff]/80 flex items-center gap-1"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                  LinkedIn Profile
                                </a>
                              </div>
                            )}

                            {application.resumePath && (
                              <div className="flex items-center gap-2">
                                <a
                                  href={
                                    getResumeUrl(application.resumePath) || "#"
                                  }
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#b026ff] hover:text-[#b026ff]/80 flex items-center gap-1"
                                >
                                  <Download className="w-4 h-4" />
                                  View Resume
                                </a>
                              </div>
                            )}
                          </div>

                          {application.experience && (
                            <div className="mb-3">
                              <p className="text-sm text-white/40 mb-1">
                                Experience:
                              </p>
                              <p className="text-white/80 text-sm line-clamp-2">
                                {application.experience}
                              </p>
                            </div>
                          )}

                          <div className="flex items-center gap-2 text-xs text-white/40">
                            <Calendar className="w-3 h-3" />
                            <span>
                              Applied:{" "}
                              {new Date(
                                application.createdAt
                              ).toLocaleDateString()}
                            </span>
                            {application.reviewedAt && (
                              <>
                                <span>•</span>
                                <span>
                                  Reviewed:{" "}
                                  {new Date(
                                    application.reviewedAt
                                  ).toLocaleDateString()}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-2 ml-4">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openReviewDialog(application)}
                            className="border-white/20 text-white hover:bg-white/10"
                          >
                            View Details
                          </Button>
                          {application.status === "PENDING" && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => openReviewDialog(application)}
                                className="bg-green-600 hover:bg-green-700 text-white"
                              >
                                <Check className="w-4 h-4 mr-1" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => openRejectDialog(application)}
                              >
                                <X className="w-4 h-4 mr-1" />
                                Reject
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Review/Approve Dialog */}
      <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-[#1A1528] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-2xl">
              Review Mentor Application
            </DialogTitle>
            <DialogDescription className="text-white/60">
              Review all details before approving this application
            </DialogDescription>
          </DialogHeader>

          {selectedApplication && (
            <div className="space-y-6">
              {/* Personal Information */}
              <div>
                <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Personal Information
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-white/40 mb-1">Full Name</p>
                    <p className="text-white">{selectedApplication.fullName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-white/40 mb-1">Email</p>
                    <p className="text-white">{selectedApplication.email}</p>
                  </div>
                </div>
              </div>

              {/* Education */}
              {(selectedApplication.collegeName ||
                selectedApplication.degree ||
                selectedApplication.major) && (
                <div>
                  <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                    <GraduationCap className="w-5 h-5" />
                    Education
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    {selectedApplication.collegeName && (
                      <div>
                        <p className="text-sm text-white/40 mb-1">
                          College/University
                        </p>
                        <p className="text-white">
                          {selectedApplication.collegeName}
                        </p>
                      </div>
                    )}
                    {selectedApplication.degree && (
                      <div>
                        <p className="text-sm text-white/40 mb-1">Degree</p>
                        <p className="text-white">
                          {selectedApplication.degree}
                        </p>
                      </div>
                    )}
                    {selectedApplication.year && (
                      <div>
                        <p className="text-sm text-white/40 mb-1">Year</p>
                        <p className="text-white">{selectedApplication.year}</p>
                      </div>
                    )}
                    {selectedApplication.major && (
                      <div>
                        <p className="text-sm text-white/40 mb-1">Major</p>
                        <p className="text-white">
                          {selectedApplication.major}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Experience */}
              <div>
                <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                  <Briefcase className="w-5 h-5" />
                  Experience
                </h3>
                <p className="text-white whitespace-pre-wrap">
                  {selectedApplication.experience}
                </p>
              </div>

              {selectedApplication.openSourceContributions && (
                <div>
                  <h3 className="text-lg font-semibold mb-3">
                    Open Source Contributions
                  </h3>
                  <p className="text-white whitespace-pre-wrap">
                    {selectedApplication.openSourceContributions}
                  </p>
                </div>
              )}

              {/* Links */}
              {(selectedApplication.githubUrl ||
                selectedApplication.linkedinUrl ||
                selectedApplication.resumePath) && (
                <div>
                  <h3 className="text-lg font-semibold mb-3">
                    Links & Documents
                  </h3>
                  <div className="flex flex-wrap gap-4">
                    {selectedApplication.githubUrl && (
                      <a
                        href={selectedApplication.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#b026ff] hover:text-[#b026ff]/80 flex items-center gap-2"
                      >
                        <ExternalLink className="w-4 h-4" />
                        GitHub Profile
                      </a>
                    )}
                    {selectedApplication.linkedinUrl && (
                      <a
                        href={selectedApplication.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#b026ff] hover:text-[#b026ff]/80 flex items-center gap-2"
                      >
                        <ExternalLink className="w-4 h-4" />
                        LinkedIn Profile
                      </a>
                    )}
                    {selectedApplication.resumePath && (
                      <a
                        href={
                          getResumeUrl(selectedApplication.resumePath) || "#"
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#b026ff] hover:text-[#b026ff]/80 flex items-center gap-2"
                      >
                        <Download className="w-4 h-4" />
                        Download Resume
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Additional Info */}
              {selectedApplication.bio && (
                <div>
                  <h3 className="text-lg font-semibold mb-3">Bio</h3>
                  <p className="text-white whitespace-pre-wrap">
                    {selectedApplication.bio}
                  </p>
                </div>
              )}

              {selectedApplication.expertise &&
                selectedApplication.expertise.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">
                      Areas of Expertise
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedApplication.expertise.map((skill, idx) => (
                        <Badge key={idx} variant="secondary">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

              {selectedApplication.whyMentor && (
                <div>
                  <h3 className="text-lg font-semibold mb-3">Why Mentor?</h3>
                  <p className="text-white whitespace-pre-wrap">
                    {selectedApplication.whyMentor}
                  </p>
                </div>
              )}

              {selectedApplication.weeklyAvailability && (
                <div>
                  <h3 className="text-lg font-semibold mb-3">
                    Weekly Availability
                  </h3>
                  <p className="text-white">
                    {selectedApplication.weeklyAvailability}
                  </p>
                </div>
              )}

              {selectedApplication.additionalInfo && (
                <div>
                  <h3 className="text-lg font-semibold mb-3">
                    Additional Information
                  </h3>
                  <p className="text-white whitespace-pre-wrap">
                    {selectedApplication.additionalInfo}
                  </p>
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t border-white/10">
                <Button
                  onClick={handleApprove}
                  disabled={processing}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                >
                  {processing ? "Processing..." : "Approve & Create Account"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setReviewDialogOpen(false)}
                  disabled={processing}
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent className="bg-[#1A1528] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>Reject Application</DialogTitle>
            <DialogDescription className="text-white/60">
              Provide a reason for rejection (optional). This will be sent to
              the applicant.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="reviewNotes" className="text-white">
                Rejection Reason (Optional)
              </Label>
              <Textarea
                id="reviewNotes"
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Explain why this application was rejected..."
                className="bg-white/5 border-white/20 text-white mt-2"
                rows={4}
              />
            </div>
            <div className="flex gap-3">
              <Button
                variant="destructive"
                onClick={handleReject}
                disabled={processing}
                className="flex-1"
              >
                {processing ? "Processing..." : "Reject Application"}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setRejectDialogOpen(false)
                  setReviewNotes("")
                }}
                disabled={processing}
                className="border-white/20 text-white hover:bg-white/10"
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
