"use client"

import { useEffect, useState } from "react"
import { getToken } from "@/lib/auth"
import { getAvailableSlots, getMentors, bookSlot, type Slot, type MentorProfile, API_BASE_URL } from "@/lib/api"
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
import { Calendar, Clock, Search, BookOpen, Users, Star, GraduationCap, Github, Linkedin, FileText, Heart } from "lucide-react"
import Link from "next/link"
import { motion, AnimatePresence } from "framer-motion"


export default function MentorsPage() {
  const [mentors, setMentors] = useState<(MentorProfile & { availableSlots: number })[]>([])
  const [slots, setSlots] = useState<Slot[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null)
  const [bookingProcessing, setBookingProcessing] = useState(false)
  const [selectedMentor, setSelectedMentor] = useState<(MentorProfile & { availableSlots: number }) | null>(null)
  const [profileDialogOpen, setProfileDialogOpen] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [mentorsResponse, slotsResponse] = await Promise.all([
        getMentors(),
        getAvailableSlots()
      ])
      setMentors(mentorsResponse.mentors)
      setSlots(slotsResponse.slots)
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Failed to fetch data"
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

  const handleViewProfile = (mentor: MentorProfile & { availableSlots: number }) => {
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
        <div className="w-16 h-16 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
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

      <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 py-12 relative z-10">
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative mb-12"
        >
          <div className="w-full bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-2 flex flex-col lg:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 px-2">
              <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/5">
                <Users className="w-5 h-5 text-cyan-500" />
              </div>
              <p className="text-zinc-400 text-sm font-medium">
                Connect with experienced contributors, get code reviews, and
                Let&apos;s connect! I&apos;m happy to help with your open source journey.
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
                return (
                  <motion.div
                    key={mentor._id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <div
                      onClick={() => handleViewProfile(mentor)}
                      className="h-full group relative flex flex-col p-6 rounded-3xl border border-white/10 bg-zinc-900/40 backdrop-blur-xl hover:border-cyan-500/30 hover:bg-zinc-900/60 transition-all duration-300 hover:shadow-[0_0_30px_rgba(6,182,212,0.1)] cursor-pointer"
                    >
                      <div className="flex items-center gap-4">
                        <Avatar className="w-16 h-16 border-2 border-white/10 group-hover:border-cyan-500/50 transition-colors">
                          <AvatarImage
                            src={mentor.avatar}
                            alt={mentor.username}
                          />
                          <AvatarFallback className="bg-zinc-800 text-zinc-400 font-bold text-lg">
                            {mentor.username?.charAt(0).toUpperCase() || "M"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xl font-bold text-white truncate group-hover:text-cyan-400 transition-colors">
                            {mentor.mentorApplicationId?.fullName || mentor.username || "Mentor"}
                          </h3>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {mentor.mentorApplicationId?.techStack?.slice(0, 3).map((tech, i) => (
                              <span key={i} className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] uppercase tracking-wider text-zinc-400 font-medium">
                                {tech}
                              </span>
                            ))}
                            {mentor.mentorApplicationId?.techStack && mentor.mentorApplicationId.techStack.length > 3 && (
                              <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] text-zinc-500 font-medium">
                                +{mentor.mentorApplicationId.techStack.length - 3}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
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
            <DialogTitle className="text-2xl font-bold">Book Session</DialogTitle>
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
                    <span className="text-xs font-bold uppercase tracking-wider">Date</span>
                  </div>
                  <p className="font-medium text-white">
                    {new Date(selectedSlot.startTime).toLocaleDateString(undefined, {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>

                <div className="p-4 bg-zinc-900/50 border border-white/5 rounded-2xl">
                  <div className="flex items-center gap-2 text-purple-400 mb-2">
                    <Clock className="h-4 w-4" />
                    <span className="text-xs font-bold uppercase tracking-wider">Time</span>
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
                    Once booked, the mentor will review your request. You&apos;ll receive a notification upon acceptance.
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
        <DialogContent className="bg-zinc-950 border-white/10 text-white sm:rounded-3xl p-0 overflow-hidden max-w-3xl max-h-[90vh] flex flex-col">
          <DialogHeader className="sr-only">
            <DialogTitle>Mentor Profile</DialogTitle>
            <DialogDescription>
              Detailed view of the mentor&apos;s profile including bio, background, and available slots.
            </DialogDescription>
          </DialogHeader>
          <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/10 to-transparent pointer-events-none h-48" />

          <div className="overflow-y-auto custom-scrollbar flex-1">
            <div className="relative p-8 pb-0">
              <div className="flex flex-col md:flex-row gap-6 md:items-start relative z-10">
                <Avatar className="w-24 h-24 md:w-32 md:h-32 border-4 border-zinc-950 shadow-xl shrink-0">
                  <AvatarImage src={selectedMentor?.avatar} />
                  <AvatarFallback className="bg-zinc-800 text-3xl font-bold text-zinc-400">
                    {selectedMentor?.username?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 space-y-2 pt-2">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-3xl font-bold text-white mb-1">
                        {selectedMentor?.mentorApplicationId?.fullName || selectedMentor?.username}
                      </h2>
                      <p className="text-zinc-400 font-medium">
                        {selectedMentor?.mentorApplicationId?.experience ? "Experienced Mentor" : "Mentor"}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      {selectedMentor?.mentorApplicationId?.githubUrl && (
                        <a
                          href={selectedMentor.mentorApplicationId.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 transition-colors text-zinc-400 hover:text-white"
                        >
                          <Github className="w-5 h-5" />
                        </a>
                      )}
                      {selectedMentor?.mentorApplicationId?.linkedinUrl && (
                        <a
                          href={selectedMentor.mentorApplicationId.linkedinUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 transition-colors text-zinc-400 hover:text-white"
                        >
                          <Linkedin className="w-5 h-5" />
                        </a>
                      )}
                    </div>
                  </div>

                  {selectedMentor?.mentorApplicationId?.bio && (
                    <p className="text-zinc-300 leading-relaxed max-w-2xl mt-4">
                      {selectedMentor.mentorApplicationId.bio}
                    </p>
                  )}

                  {selectedMentor?.mentorApplicationId?.techStack && selectedMentor.mentorApplicationId.techStack.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-4">
                      {selectedMentor.mentorApplicationId.techStack.map((tag: string, i: number) => (
                        <span key={i} className="px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-medium">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-8 grid md:grid-cols-2 gap-8 relative z-10">
              {/* Academic & Experience Column */}
              <div className="space-y-6">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-purple-400" />
                  Background
                </h3>

                <div className="space-y-4">
                  {selectedMentor?.mentorApplicationId?.details?.college && (
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                      <p className="text-xs text-zinc-500 uppercase font-bold tracking-wider mb-1">Education</p>
                      <p className="text-white font-medium">{selectedMentor.mentorApplicationId.details.college}</p>
                      <p className="text-sm text-zinc-400">
                        {selectedMentor.mentorApplicationId.details.degree}
                        {selectedMentor.mentorApplicationId.details.major ? ` in ${selectedMentor.mentorApplicationId.details.major}` : ""}
                      </p>
                      {selectedMentor.mentorApplicationId.details.year && (
                        <p className="text-xs text-zinc-500 mt-1">Class of {selectedMentor.mentorApplicationId.details.year}</p>
                      )}
                    </div>
                  )}

                  {selectedMentor?.mentorApplicationId?.experience && (
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                      <p className="text-xs text-zinc-500 uppercase font-bold tracking-wider mb-1">Experience</p>
                      <p className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap">
                        {selectedMentor.mentorApplicationId.experience}
                      </p>
                    </div>
                  )}

                  {selectedMentor?.mentorApplicationId?.openSourceContributions && (
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                      <p className="text-xs text-zinc-500 uppercase font-bold tracking-wider mb-1">Open Source</p>
                      <p className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap">
                        {selectedMentor.mentorApplicationId.openSourceContributions}
                      </p>
                    </div>
                  )}

                  {selectedMentor?.mentorApplicationId?.whyMentor && (
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                      <p className="text-xs text-zinc-500 uppercase font-bold tracking-wider mb-1 flex items-center gap-1">
                        <Heart className="w-3 h-3 text-red-400" />
                        Why I Mentor
                      </p>
                      <p className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap">
                        {selectedMentor.mentorApplicationId.whyMentor}
                      </p>
                    </div>
                  )}

                  <div className="flex gap-4">
                    {selectedMentor?.mentorApplicationId?.resumeUrl && (
                      <a
                        href={selectedMentor.mentorApplicationId.resumeUrl.startsWith('http') ? selectedMentor.mentorApplicationId.resumeUrl : `${API_BASE_URL}${selectedMentor.mentorApplicationId.resumeUrl}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 hover:bg-cyan-500/20 hover:border-cyan-500/40 transition-all flex items-center justify-center gap-2 group/resume"
                      >
                        <FileText className="w-4 h-4 text-cyan-400 group-hover/resume:text-cyan-300" />
                        <span className="text-sm font-bold text-cyan-400 group-hover/resume:text-cyan-300">Download Resume</span>
                      </a>
                    )}

                    {selectedMentor?.mentorApplicationId?.weeklyAvailability && (
                      <div className="flex-1 p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center gap-2">
                        <Clock className="w-4 h-4 text-purple-400" />
                        <span className="text-sm font-bold text-purple-400">{selectedMentor.mentorApplicationId.weeklyAvailability} / week</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Slots Column */}
              <div className="space-y-6">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Clock className="w-5 h-5 text-cyan-400" />
                  Available Sessions
                </h3>

                <div className="space-y-3">
                  {selectedMentor && slotsByMentor[selectedMentor._id]?.length > 0 ? (
                    slotsByMentor[selectedMentor._id].map((slot) => (
                      <div
                        key={slot._id}
                        className="flex items-center justify-between p-4 rounded-xl border border-white/5 bg-zinc-900 hover:bg-white/5 hover:border-white/10 transition-all duration-300 group"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-zinc-300">
                            {new Date(slot.startTime).toLocaleDateString(undefined, {
                              month: "short",
                              day: "numeric",
                              weekday: "long",
                            })}
                          </div>
                          <div className="text-sm text-zinc-500 flex items-center gap-1.5 mt-1">
                            <Clock className="h-3.5 w-3.5" />
                            {new Date(slot.startTime).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })} - {new Date(slot.endTime).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSlot(slot);
                            setProfileDialogOpen(false); // Close profile, open booking
                            setBookingDialogOpen(true);
                          }}
                          className="bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500 hover:text-black border border-cyan-500/20 hover:border-cyan-500 transition-all duration-300 rounded-lg font-bold"
                        >
                          Book
                        </Button>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center border border-white/5 border-dashed rounded-2xl">
                      <Calendar className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                      <p className="text-zinc-500 text-sm">No slots available right now</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 border-t border-white/5 bg-zinc-900/50 backdrop-blur-xl flex justify-end">
            <Button
              variant="ghost"
              onClick={() => setProfileDialogOpen(false)}
              className="text-zinc-400 hover:text-white"
            >
              Close Profile
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
