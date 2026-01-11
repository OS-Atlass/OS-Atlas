"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import {
  fetchMentorApplications,
  approveMentorApplication,
  rejectMentorApplication,
  type MentorApplication,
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
} from "lucide-react"
import { AdminSidebar } from "@/components/admin/AdminSidebar"
import { toast } from "sonner"
import { CompassLoader } from "@/components/ui/compass-loader"

export default function AdminMentorsPage() {
  const router = useRouter()
  const [applications, setApplications] = useState<MentorApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [adminToken, setAdminToken] = useState<string | null>(null)
  const [selectedApplication, setSelectedApplication] =
    useState<MentorApplication | null>(null)
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false)
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false)
  const [reviewNotes, setReviewNotes] = useState("")
  const [processing, setProcessing] = useState(false)

  const [activeTab, setActiveTab] = useState<
    "PENDING" | "APPROVED" | "REJECTED"
  >("PENDING")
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
    loadApplications()
    loadPendingCounts()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken, activeTab])

  const loadApplications = async () => {
    if (!adminToken) return
    try {
      setLoading(true)
      const data = await fetchMentorApplications(adminToken, activeTab)
      setApplications(data.applications)
    } catch (err) {
      console.error("Error loading applications:", err)
      toast.error("Failed to load mentor applications")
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
      loadApplications()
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
      loadApplications()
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
              Mentor Applications
            </h1>
            <p className="text-white/60">
              Review and manage mentor registration applications
            </p>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6">
            <button
              onClick={() => setActiveTab("PENDING")}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                activeTab === "PENDING"
                  ? "bg-[#b026ff]/20 text-[#b026ff] border border-[#b026ff]/30"
                  : "bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
              }`}
            >
              Pending (
              {applications.filter((a) => a.status === "PENDING").length})
            </button>
            <button
              onClick={() => setActiveTab("APPROVED")}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                activeTab === "APPROVED"
                  ? "bg-green-500/20 text-green-400 border border-green-500/30"
                  : "bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
              }`}
            >
              Approved (
              {applications.filter((a) => a.status === "APPROVED").length})
            </button>
            <button
              onClick={() => setActiveTab("REJECTED")}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                activeTab === "REJECTED"
                  ? "bg-red-500/20 text-red-400 border border-red-500/30"
                  : "bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
              }`}
            >
              Rejected (
              {applications.filter((a) => a.status === "REJECTED").length})
            </button>
          </div>

          {/* Applications List */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <CompassLoader size={32} />
            </div>
          ) : filteredApplications.length === 0 ? (
            <div className="backdrop-blur-xl bg-[#1A1528]/60 border border-white/10 p-8 rounded-2xl text-center">
              <p className="text-white/60">
                No {activeTab.toLowerCase()} applications found
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredApplications.map((application) => (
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
                              {application.degree && ` - ${application.degree}`}
                              {application.major && ` (${application.major})`}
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
                              href={getResumeUrl(application.resumePath) || "#"}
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
                          {new Date(application.createdAt).toLocaleDateString()}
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
