"use client"

import { use, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import { getMentorAdminDetails, type MentorAdminDetails } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  ArrowLeft,
  Calendar,
  Clock,
  Code2,
  ExternalLink,
  Github,
  Linkedin,
  Mail,
  Star,
  Users,
  CheckCircle,
  FileText,
  Briefcase,
  GraduationCap,
} from "lucide-react"
import { AdminSidebar } from "@/components/admin/AdminSidebar"
import { toast } from "sonner"
import { CompassLoader } from "@/components/ui/compass-loader"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export default function MentorDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  const [details, setDetails] = useState<MentorAdminDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [adminToken, setAdminToken] = useState<string | null>(null)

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
    if (!adminToken || !id) return
    loadDetails()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken, id])

  const loadDetails = async () => {
    if (!adminToken) return
    try {
      setLoading(true)
      const data = await getMentorAdminDetails(id, adminToken)
      setDetails(data)
    } catch (err) {
      console.error("Error loading mentor details:", err)
      toast.error("Failed to load mentor details")
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0A0416]">
        <CompassLoader size={32} />
      </div>
    )
  }

  if (!details) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0A0416] text-white">
        Mentor not found
      </div>
    )
  }

  const { mentor, stats } = details

  return (
    <div className="flex min-h-screen bg-[#0A0416]">
      <AdminSidebar />

      <div className="flex-1 overflow-auto ml-64">
        <div className="max-w-[1600px] mx-auto px-6 py-8">
          {/* Header Actions */}
          <div className="mb-6">
            <Button
              variant="ghost"
              onClick={() => router.push("/pgpnsn/mentors")}
              className="text-white/60 hover:text-white hover:bg-white/10 -ml-4"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Mentors
            </Button>
          </div>

          {/* Profile Header */}
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#1A1528]/60 backdrop-blur-xl p-8 mb-8">
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#b026ff]/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />

            <div className="relative flex flex-col md:flex-row items-center md:items-start gap-8">
              <Avatar className="w-32 h-32 border-4 border-[#b026ff]/20 shadow-2xl">
                <AvatarImage src={mentor.avatar} />
                <AvatarFallback className="text-3xl font-bold bg-zinc-800 text-white">
                  {mentor.username?.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>

              <div className="flex-1 text-center md:text-left">
                <h1 className="text-3xl font-bold text-white mb-2">
                  {mentor.mentorApplicationId?.fullName || mentor.username}
                </h1>
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-white/60 mb-6">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    <span>{mentor.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    <span>Joined {stats.activeDays} days ago</span>
                  </div>
                  {mentor.mentorApplicationId?.weeklyAvailability && (
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      <span>
                        {mentor.mentorApplicationId.weeklyAvailability}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                  {mentor.mentorApplicationId?.techStack?.map((tech, i) => (
                    <Badge
                      key={i}
                      variant="secondary"
                      className="bg-white/5 hover:bg-white/10 text-white/80"
                    >
                      {tech}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                {mentor.mentorApplicationId?.githubUrl && (
                  <a
                    href={mentor.mentorApplicationId.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Button
                      variant="outline"
                      size="icon"
                      className="border-white/20 text-white hover:bg-white/10 rounded-full w-12 h-12"
                    >
                      <Github className="w-5 h-5" />
                    </Button>
                  </a>
                )}
                {mentor.mentorApplicationId?.linkedinUrl && (
                  <a
                    href={mentor.mentorApplicationId.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Button
                      variant="outline"
                      size="icon"
                      className="border-white/20 text-white hover:bg-white/10 rounded-full w-12 h-12"
                    >
                      <Linkedin className="w-5 h-5" />
                    </Button>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {/* Rating Card */}
            <div className="group p-6 rounded-2xl border border-white/10 bg-[#1A1528]/40 backdrop-blur-md hover:border-[#b026ff]/30 transition-all">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 rounded-xl bg-yellow-500/10 text-yellow-500">
                  <Star className="w-6 h-6 fill-current" />
                </div>
                <Badge
                  variant="outline"
                  className="border-white/10 text-white/60"
                >
                  {stats.ratingCount} reviews
                </Badge>
              </div>
              <p className="text-white/40 text-sm mb-1">Average Rating</p>
              <h3 className="text-3xl font-bold text-white">
                {stats.averageRating}
              </h3>
            </div>

            {/* Total Sessions */}
            <div className="group p-6 rounded-2xl border border-white/10 bg-[#1A1528]/40 backdrop-blur-md hover:border-cyan-500/30 transition-all">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-500">
                  <VideoIcon className="w-6 h-6" />
                </div>
                <Badge
                  variant="outline"
                  className="border-white/10 text-white/60"
                >
                  All time
                </Badge>
              </div>
              <p className="text-white/40 text-sm mb-1">Sessions Completed</p>
              <h3 className="text-3xl font-bold text-white">
                {stats.completedSessions}
              </h3>
            </div>

            {/* Slots Overview */}
            <div className="group p-6 rounded-2xl border border-white/10 bg-[#1A1528]/40 backdrop-blur-md hover:border-green-500/30 transition-all">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 rounded-xl bg-green-500/10 text-green-500">
                  <Calendar className="w-6 h-6" />
                </div>
                <Badge
                  variant="outline"
                  className="border-white/10 text-white/60"
                >
                  {stats.totalSlots} created
                </Badge>
              </div>
              <p className="text-white/40 text-sm mb-1">Available Slots</p>
              <h3 className="text-3xl font-bold text-white">
                {stats.availableSlots}
              </h3>
              <p className="text-xs text-white/40 mt-1">
                {stats.bookedSlots} booked (
                {stats.totalSlots > 0
                  ? Math.round((stats.bookedSlots / stats.totalSlots) * 100)
                  : 0}
                %)
              </p>
            </div>

            {/* Proposals */}
            <div className="group p-6 rounded-2xl border border-white/10 bg-[#1A1528]/40 backdrop-blur-md hover:border-purple-500/30 transition-all">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 rounded-xl bg-purple-500/10 text-purple-500">
                  <FileText className="w-6 h-6" />
                </div>
              </div>
              <p className="text-white/40 text-sm mb-1">Proposals Reviewed</p>
              <h3 className="text-3xl font-bold text-white">
                {stats.proposalsReviewed}
              </h3>
            </div>
          </div>

          {/* additional info grid if available */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {mentor.mentorApplicationId && (
              <div className="p-6 rounded-2xl border border-white/10 bg-[#1A1528]/40 backdrop-blur-md">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-white/60" /> Experience
                </h3>
                <p className="text-white/80 whitespace-pre-wrap text-sm leading-relaxed">
                  {mentor.mentorApplicationId.experience ||
                    "No experience listed."}
                </p>
              </div>
            )}
            {mentor.mentorApplicationId && (
              <div className="p-6 rounded-2xl border border-white/10 bg-[#1A1528]/40 backdrop-blur-md">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-white/60" /> Education
                </h3>
                {mentor.mentorApplicationId.details ? (
                  <div className="space-y-2 text-sm text-white/80">
                    {mentor.mentorApplicationId.details.college && (
                      <p>
                        <span className="text-white/40 block text-xs uppercase tracking-wider mb-0.5">
                          College
                        </span>{" "}
                        {mentor.mentorApplicationId.details.college}
                      </p>
                    )}
                    {mentor.mentorApplicationId.details.company && (
                      <p className="mt-4">
                        <span className="text-white/40 block text-xs uppercase tracking-wider mb-0.5">
                          Company
                        </span>{" "}
                        {mentor.mentorApplicationId.details.company}{" "}
                        {mentor.mentorApplicationId.details.role &&
                          ` - ${mentor.mentorApplicationId.details.role}`}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-white/60 text-sm">
                    No education details available.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function VideoIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m22 8-6 4 6 4V8Z" />
      <rect width="14" height="12" x="2" y="6" rx="2" ry="2" />
    </svg>
  )
}
