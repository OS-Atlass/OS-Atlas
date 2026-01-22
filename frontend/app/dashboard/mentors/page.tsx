"use client"

import { useEffect, useState } from "react"
import { getToken } from "@/lib/auth"
import {
  getAvailableSlots,
  getMentors,
  bookSlot,
  type Slot,
  type MentorProfile,
  API_BASE_URL,
} from "@/lib/api"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { toast } from "sonner"
import {
  Calendar,
  Clock,
  Search,
  BookOpen,
  Users,
  Star,
  GraduationCap,
  Github,
  Linkedin,
  FileText,
  Briefcase,
  Code2,
} from "lucide-react"
import Link from "next/link"
import { motion, AnimatePresence } from "framer-motion"
import { CompassLoader } from "@/components/ui/compass-loader"

import { useAuth } from "@/contexts/AuthContext"
import { hasFeatureAccess } from "@/lib/featureAccess"
import { FeatureLocked } from "@/components/shared/FeatureLocked"

export default function MentorsPage() {
  const { user, loading: authLoading } = useAuth()

  if (!authLoading && !hasFeatureAccess(user, "mentors")) {
    return (
      <div className="pt-20 px-6">
        <FeatureLocked featureName="Mentors" requiredPlan="Premium" />
      </div>
    )
  }
  const [mentors, setMentors] = useState<
    (MentorProfile & {
      availableSlots: number
      averageRating: number
      ratingCount: number
    })[]
  >([])
  const [slots, setSlots] = useState<Slot[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null)
  const [bookingProcessing, setBookingProcessing] = useState(false)
  const [selectedMentor, setSelectedMentor] = useState<
    | (MentorProfile & {
      availableSlots: number
      averageRating: number
      ratingCount: number
    })
    | null
  >(null)
  const [profileDialogOpen, setProfileDialogOpen] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [mentorsResponse, slotsResponse] = await Promise.all([
        getMentors(),
        getAvailableSlots(),
      ])
      console.log("Mentors response:", mentorsResponse)
      console.log("Slots response:", slotsResponse)
      setMentors(mentorsResponse.mentors)
      setSlots(slotsResponse.slots)
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to fetch data"
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleBookSlot = async () => {
    if (!selectedSlot) return
    const token = getToken()
    if (!token) {
      toast.error("Please log in to book a session")
      return
    }

    setBookingProcessing(true)
    try {
      await bookSlot(token, selectedSlot._id)
      toast.success("Slot booked successfully!")
      setBookingDialogOpen(false)
      setSelectedSlot(null)
      fetchData()
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to book slot"
      toast.error(errorMessage)
    } finally {
      setBookingProcessing(false)
    }
  }

  const handleViewProfile = (
    mentor: MentorProfile & {
      availableSlots: number
      averageRating: number
      ratingCount: number
    }
  ) => {
    setSelectedMentor(mentor)
    setProfileDialogOpen(true)
  }

  // Filter mentors by search query
  const filteredMentors = mentors.filter((mentor) => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      mentor.username?.toLowerCase().includes(query) ||
      mentor.email?.toLowerCase().includes(query) ||
      mentor.mentorApplicationId?.fullName?.toLowerCase().includes(query)
    )
  })

  // Group slots by mentor for easy lookup
  const slotsByMentor = slots.reduce(
    (acc, slot) => {
      // Skip slots with null/deleted mentors
      if (!slot.mentorId) {
        return acc
      }

      const mentorId =
        typeof slot.mentorId === "object" ? slot.mentorId._id : slot.mentorId

      if (!acc[mentorId]) {
        acc[mentorId] = []
      }
      acc[mentorId].push(slot)
      return acc
    },
    {} as Record<string, Slot[]>
  )

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center">
        <CompassLoader size={64} />
        <p className="mt-4 text-zinc-500 font-medium animate-pulse">
          Finding mentors...
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black relative overflow-hidden font-sans selection:bg-cyan-500/30">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none opacity-50" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-purple-500/5 rounded-full blur-[100px] pointer-events-none opacity-30" />
      </div>

      <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 py-6 relative z-10">
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative mb-6"
        >
          <div className="w-full bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-2 flex flex-col lg:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 px-2">
              <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/5">
                <Users className="w-5 h-5 text-cyan-500" />
              </div>
              <p className="text-zinc-400 text-sm font-medium">
                Connect with experienced contributors, get code reviews, and
                Let&apos;s connect! I&apos;m happy to help with your open source
                journey.
              </p>
            </div>

            <div className="flex items-center gap-3 w-full lg:w-auto">
              <div className="relative flex-1 lg:flex-none">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  placeholder="Search mentors..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full lg:w-64 bg-white/5 border border-white/10 rounded-xl py-2 pl-9 pr-4 text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 transition-all"
                />
              </div>

              <Link href="/dashboard/sessions">
                <Button
                  variant="outline"
                  className="h-9 px-4 rounded-xl bg-white/5 border-white/10 text-white text-sm hover:bg-white/10 hover:border-cyan-500/50 transition-all duration-300 gap-2"
                >
                  <BookOpen className="w-4 h-4 text-cyan-500" />
                  My Sessions
                </Button>
              </Link>
            </div>
          </div>
        </motion.div>

        {/* Mentors Grid */}
        <AnimatePresence mode="wait">
          {filteredMentors.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col items-center justify-center py-20 px-4 text-center border border-white/5 rounded-3xl bg-white/[0.02] backdrop-blur-sm"
            >
              <Users className="w-16 h-16 text-zinc-700 mb-6" />
              <h3 className="text-xl font-bold text-white mb-2">
                No mentors found
              </h3>
              <p className="text-zinc-500 max-w-md">
                {searchQuery
                  ? `We couldn't find any mentors matching "${searchQuery}"`
                  : "No mentors found. Check back later!"}
              </p>
            </motion.div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredMentors.map((mentor, index) => {
                const details = mentor.mentorApplicationId

                return (
                  <motion.div
                    key={mentor._id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.05 }}
                    className="h-full"
                  >
                    <div
                      onClick={() => handleViewProfile(mentor)}
                      className="group relative flex flex-col h-full rounded-3xl border border-white/10 bg-zinc-900/40 backdrop-blur-xl hover:border-cyan-500/30 hover:bg-zinc-900/60 transition-all duration-300 hover:shadow-[0_0_30px_rgba(6,182,212,0.1)] cursor-pointer overflow-hidden p-5"
                    >
                      {/* Rating Badge */}
                      <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-zinc-950/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 z-20 shadow-xl group-hover:border-yellow-500/30 transition-colors">
                        <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                        <span className="text-xs font-bold text-white">
                          {mentor.averageRating || "0.0"}
                          <span className="text-zinc-500 ml-1 text-[10px]">
                            ({mentor.ratingCount || 0})
                          </span>
                        </span>
                      </div>

                      {/* Header: Avatar, Name & Roles */}
                      <div className="flex items-start gap-4 mb-4 mt-2">
                        <Avatar className="w-16 h-16 border-2 border-white/10 group-hover:border-cyan-500/50 transition-colors shrink-0 shadow-lg">
                          <AvatarImage
                            src={mentor.avatar}
                            alt={mentor.username}
                          />
                          <AvatarFallback className="bg-zinc-800 text-zinc-400 font-bold text-xl">
                            {mentor.username?.charAt(0).toUpperCase() || "M"}
                          </AvatarFallback>
                        </Avatar>

                        <div className="flex-1 min-w-0 pt-1">
                          <h3 className="text-xl font-bold text-white truncate group-hover:text-cyan-400 transition-colors">
                            {details?.fullName || mentor.username || "Mentor"}
                          </h3>
                          <p className="text-zinc-500 text-xs font-medium uppercase tracking-wider mb-2">
                            {details?.experience
                              ? "Experienced Mentor"
                              : "Mentor"}
                          </p>

                          <div className="flex gap-2">
                            {details?.githubUrl && (
                              <Link
                                href={details.githubUrl}
                                target="_blank"
                                onClick={(e) => e.stopPropagation()}
                                className="p-1.5 bg-white/5 hover:bg-white/10 rounded-md border border-white/5 text-zinc-400 hover:text-white transition-colors"
                              >
                                <Github className="w-4 h-4" />
                              </Link>
                            )}
                            {details?.linkedinUrl && (
                              <Link
                                href={details.linkedinUrl}
                                target="_blank"
                                onClick={(e) => e.stopPropagation()}
                                className="p-1.5 bg-white/5 hover:bg-white/10 rounded-md border border-white/5 text-zinc-400 hover:text-white transition-colors"
                              >
                                <Linkedin className="w-4 h-4" />
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Expertise */}
                      <div className="mb-4">
                        <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                          <Code2 className="w-3 h-3" /> Areas of Expertise
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {details?.techStack &&
                            details.techStack.length > 0 ? (
                            <>
                              {details.techStack.slice(0, 6).map((tech, i) => (
                                <span
                                  key={i}
                                  className="px-2 py-0.5 rounded-md bg-cyan-500/5 border border-cyan-500/20 text-cyan-400 text-[10px] uppercase tracking-wider font-semibold"
                                >
                                  {tech}
                                </span>
                              ))}
                              {details.techStack.length > 6 && (
                                <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-zinc-500 text-[10px] font-medium">
                                  +{details.techStack.length - 6}
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="text-zinc-500 text-xs italic">
                              No specific areas listed
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Experience & OS Contributions */}
                      <div className="space-y-4">
                        {details?.experience && (
                          <div className="space-y-1.5">
                            <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                              <Briefcase className="w-3 h-3" /> Experience
                            </h4>
                            <p className="text-zinc-300 text-xs leading-relaxed line-clamp-3">
                              {details.experience}
                            </p>
                          </div>
                        )}

                        {details?.openSourceContributions && (
                          <div className="space-y-1.5">
                            <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                              <Github className="w-3 h-3" /> Open Source
                            </h4>
                            <p className="text-zinc-300 text-xs leading-relaxed line-clamp-2">
                              {details.openSourceContributions}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Footer: Availability */}
                      <div className="mt-auto pt-4 border-t border-white/5 flex items-center justify-between">
                        {details?.weeklyAvailability ? (
                          <div className="flex items-center gap-2 text-xs bg-purple-500/5 rounded-lg px-2 py-1.5 border border-purple-500/10">
                            <Clock className="w-3.5 h-3.5 text-purple-400" />
                            <span className="text-purple-300 font-medium">
                              {details.weeklyAvailability} / week
                            </span>
                          </div>
                        ) : (
                          <div />
                        )}

                        {/* Socials moved to bottom if preferred, or keep in header. User asked for Image/Name/TechStack/OS/Exp. I'll keep socials in header as they are standard. */}
                      </div>

                      {/* Glow Effect */}
                      <div className="absolute -top-10 -right-10 w-32 h-32 bg-cyan-500/10 rounded-full blur-[40px] pointer-events-none group-hover:bg-cyan-500/20 transition-all duration-500" />
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Booking Dialog */}
      <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
        <DialogContent className="bg-zinc-950 border-white/10 text-white sm:rounded-3xl p-0 overflow-hidden gap-0">
          <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/10 to-transparent pointer-events-none h-32" />

          <DialogHeader className="p-6 relative z-10 pb-2">
            <DialogTitle className="text-2xl font-bold">
              Book Session
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              Let&apos;s clean up your resume and make it stand out!ails below.
            </DialogDescription>
          </DialogHeader>

          {selectedSlot && (
            <div className="p-6 pt-2 space-y-6 relative z-10">
              <div className="flex items-center gap-4 p-4 bg-white/5 border border-white/10 rounded-2xl">
                <Avatar className="w-12 h-12 border border-white/10">
                  <AvatarImage
                    src={
                      typeof selectedSlot.mentorId === "object"
                        ? selectedSlot.mentorId.avatar
                        : undefined
                    }
                  />
                  <AvatarFallback className="bg-zinc-800 text-zinc-400">
                    {typeof selectedSlot.mentorId === "object"
                      ? selectedSlot.mentorId.username
                        ?.charAt(0)
                        .toUpperCase() || "M"
                      : "M"}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-bold text-white text-lg">
                    {typeof selectedSlot.mentorId === "object"
                      ? selectedSlot.mentorId.username
                      : "Mentor"}
                  </div>
                  <div className="text-sm text-zinc-500">
                    {typeof selectedSlot.mentorId === "object"
                      ? selectedSlot.mentorId.email
                      : ""}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-zinc-900/50 border border-white/5 rounded-2xl">
                  <div className="flex items-center gap-2 text-cyan-400 mb-2">
                    <Calendar className="h-4 w-4" />
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Date
                    </span>
                  </div>
                  <p className="font-medium text-white">
                    {new Date(selectedSlot.startTime).toLocaleDateString(
                      undefined,
                      {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                      }
                    )}
                  </p>
                </div>

                <div className="p-4 bg-zinc-900/50 border border-white/5 rounded-2xl">
                  <div className="flex items-center gap-2 text-purple-400 mb-2">
                    <Clock className="h-4 w-4" />
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Time
                    </span>
                  </div>
                  <p className="font-medium text-white">
                    {new Date(selectedSlot.startTime).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>

              <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-2xl">
                <div className="flex gap-3">
                  <Star className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <p className="text-sm text-blue-200/80 leading-relaxed">
                    Once booked, the mentor will review your request.
                    You&apos;ll receive a notification upon acceptance.
                  </p>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="p-6 bg-white/5 border-t border-white/5">
            <Button
              variant="ghost"
              onClick={() => setBookingDialogOpen(false)}
              className="text-zinc-400 hover:text-white hover:bg-white/5 rounded-xl"
            >
              Cancel
            </Button>
            <Button
              onClick={handleBookSlot}
              disabled={bookingProcessing}
              className="bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-xl px-8"
            >
              {bookingProcessing ? "Confirming..." : "Confirm Booking"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={profileDialogOpen} onOpenChange={setProfileDialogOpen}>
        <DialogContent className="bg-black border border-white/10 text-white sm:rounded-2xl p-0 overflow-hidden max-w-2xl max-h-[85vh] flex flex-col shadow-2xl">
          <DialogHeader className="sr-only">
            <DialogTitle>Mentor Profile</DialogTitle>
            <DialogDescription>
              Detailed view of the mentor&apos;s profile including bio,
              background, and available slots.
            </DialogDescription>
          </DialogHeader>

          <div className="overflow-y-auto custom-scrollbar flex-1">
            {/* Header Section */}
            <div className="relative p-6 pb-5 border-b border-white/10 bg-gradient-to-b from-zinc-900 to-black">
              <div className="flex items-start gap-4">
                <Avatar className="w-20 h-20 border-2 border-cyan-500/30 shadow-lg shadow-cyan-500/20 shrink-0">
                  <AvatarImage src={selectedMentor?.avatar} />
                  <AvatarFallback className="bg-zinc-900 text-2xl font-bold text-white">
                    {selectedMentor?.username?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <h2 className="text-2xl font-bold text-white mb-1">
                    {selectedMentor?.mentorApplicationId?.fullName ||
                      selectedMentor?.username}
                  </h2>
                  <p className="text-cyan-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 mb-3">
                    <Star className="w-3 h-3 fill-cyan-400" />
                    {selectedMentor?.mentorApplicationId?.experience
                      ? "Experienced Mentor"
                      : "Mentor"}
                  </p>

                  {selectedMentor?.mentorApplicationId?.bio && (
                    <p className="text-zinc-400 text-sm leading-relaxed line-clamp-2">
                      {selectedMentor.mentorApplicationId.bio}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 mt-3">
                    {selectedMentor?.mentorApplicationId?.githubUrl && (
                      <a
                        href={selectedMentor.mentorApplicationId.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 hover:border-cyan-500/50 transition-all text-zinc-400 hover:text-white text-xs flex items-center gap-1.5"
                      >
                        <Github className="w-3.5 h-3.5" />
                        GitHub
                      </a>
                    )}
                    {selectedMentor?.mentorApplicationId?.linkedinUrl && (
                      <a
                        href={selectedMentor.mentorApplicationId.linkedinUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 hover:border-cyan-500/50 transition-all text-zinc-400 hover:text-white text-xs flex items-center gap-1.5"
                      >
                        <Linkedin className="w-3.5 h-3.5" />
                        LinkedIn
                      </a>
                    )}
                    {selectedMentor?.mentorApplicationId
                      ?.weeklyAvailability && (
                        <div className="px-3 py-1.5 bg-cyan-500/10 rounded-lg border border-cyan-500/30 text-xs flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-cyan-400" />
                          <span className="text-cyan-300 font-semibold">
                            {
                              selectedMentor.mentorApplicationId
                                .weeklyAvailability
                            }{" "}
                            / week
                          </span>
                        </div>
                      )}
                  </div>
                </div>
              </div>
            </div>

            {/* Content Sections */}
            <div className="p-6 space-y-4">
              {/* Areas of Expertise */}
              {/* Areas of Expertise */}
              {selectedMentor?.mentorApplicationId?.techStack &&
                selectedMentor.mentorApplicationId.techStack.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Code2 className="w-4 h-4 text-cyan-400" />
                      <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                        Areas of Expertise
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedMentor.mentorApplicationId.techStack.map(
                        (tech: string, i: number) => (
                          <span
                            key={i}
                            className="px-2.5 py-1 rounded-md bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-medium"
                          >
                            {tech}
                          </span>
                        )
                      )}
                    </div>
                  </div>
                )}

              {/* Education */}
              {selectedMentor?.mentorApplicationId?.details?.college && (
                <div className="p-4 rounded-xl bg-zinc-900/50 border border-white/5">
                  <div className="flex items-center gap-2 mb-2">
                    <GraduationCap className="w-4 h-4 text-cyan-400" />
                    <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                      Education
                    </h3>
                  </div>
                  <p className="text-white font-semibold text-sm">
                    {selectedMentor.mentorApplicationId.details.college}
                  </p>
                  <p className="text-zinc-400 text-xs mt-0.5">
                    {selectedMentor.mentorApplicationId.details.degree}
                    {selectedMentor.mentorApplicationId.details.major
                      ? ` in ${selectedMentor.mentorApplicationId.details.major}`
                      : ""}
                  </p>
                  {selectedMentor.mentorApplicationId.details.year && (
                    <p className="text-zinc-500 text-xs mt-1">
                      Class of {selectedMentor.mentorApplicationId.details.year}
                    </p>
                  )}
                </div>
              )}

              {/* Experience */}
              {selectedMentor?.mentorApplicationId?.experience && (
                <div className="p-4 rounded-xl bg-zinc-900/50 border border-white/5">
                  <div className="flex items-center gap-2 mb-2">
                    <Briefcase className="w-4 h-4 text-cyan-400" />
                    <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                      Experience
                    </h3>
                  </div>
                  <p className="text-zinc-300 text-xs leading-relaxed whitespace-pre-wrap">
                    {selectedMentor.mentorApplicationId.experience}
                  </p>
                </div>
              )}

              {/* Open Source */}
              {selectedMentor?.mentorApplicationId?.openSourceContributions && (
                <div className="p-4 rounded-xl bg-zinc-900/50 border border-white/5">
                  <div className="flex items-center gap-2 mb-2">
                    <Github className="w-4 h-4 text-cyan-400" />
                    <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                      Open Source Contributions
                    </h3>
                  </div>
                  <p className="text-zinc-300 text-xs leading-relaxed whitespace-pre-wrap">
                    {selectedMentor.mentorApplicationId.openSourceContributions}
                  </p>
                </div>
              )}

              {/* Additional Info */}
              {selectedMentor?.mentorApplicationId?.additionalInfo && (
                <div className="p-4 rounded-xl bg-zinc-900/50 border border-white/5">
                  <div className="flex items-center gap-2 mb-2">
                    <FileText className="w-4 h-4 text-cyan-400" />
                    <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                      Additional Information
                    </h3>
                  </div>
                  <p className="text-zinc-300 text-xs leading-relaxed whitespace-pre-wrap">
                    {selectedMentor.mentorApplicationId.additionalInfo}
                  </p>
                </div>
              )}

              {/* Available Sessions */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-cyan-400" />
                  <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                    Available Sessions
                  </h3>
                </div>

                {selectedMentor &&
                  slotsByMentor[selectedMentor._id]?.length > 0 ? (
                  <div className="space-y-2">
                    {slotsByMentor[selectedMentor._id]
                      .slice(0, 3)
                      .map((slot) => (
                        <div
                          key={slot._id}
                          className="flex items-center justify-between p-3 rounded-lg bg-zinc-900/50 border border-white/5 hover:border-cyan-500/30 transition-all group"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-white text-xs font-semibold">
                              {new Date(slot.startTime).toLocaleDateString(
                                undefined,
                                {
                                  month: "short",
                                  day: "numeric",
                                  weekday: "short",
                                }
                              )}
                            </p>
                            <p className="text-zinc-500 text-xs flex items-center gap-1 mt-0.5">
                              <Clock className="h-3 w-3" />
                              {new Date(slot.startTime).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}{" "}
                              -{" "}
                              {new Date(slot.endTime).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedSlot(slot)
                              setProfileDialogOpen(false)
                              setBookingDialogOpen(true)
                            }}
                            className="bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-bold px-4 py-1.5 h-auto rounded-md"
                          >
                            Book
                          </Button>
                        </div>
                      ))}
                    {slotsByMentor[selectedMentor._id].length > 3 && (
                      <p className="text-zinc-500 text-xs text-center">
                        +{slotsByMentor[selectedMentor._id].length - 3} more
                        sessions
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="p-6 text-center border border-white/5 border-dashed rounded-xl bg-zinc-900/30">
                    <Calendar className="w-8 h-8 text-zinc-700 mx-auto mb-2" />
                    <p className="text-zinc-500 text-xs">No slots available</p>
                  </div>
                )}
              </div>

              {/* Resume Download */}
              {selectedMentor?.mentorApplicationId?.resumeUrl && (
                <a
                  href={
                    selectedMentor.mentorApplicationId.resumeUrl.startsWith(
                      "http"
                    )
                      ? selectedMentor.mentorApplicationId.resumeUrl
                      : `${API_BASE_URL}${selectedMentor.mentorApplicationId.resumeUrl}`
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 hover:bg-cyan-500/20 hover:border-cyan-500/40 transition-all group"
                >
                  <FileText className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs font-bold text-cyan-300">
                    Download Resume
                  </span>
                </a>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-white/10 bg-zinc-950 flex justify-end">
            <Button
              variant="ghost"
              onClick={() => setProfileDialogOpen(false)}
              className="text-zinc-400 hover:text-white text-xs"
            >
              Close Profile
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
