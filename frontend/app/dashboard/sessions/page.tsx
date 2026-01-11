"use client"

import { useEffect, useState } from "react"
import { getToken } from "@/lib/auth"
import {
  getSessions,
  getAvailableSlots,
  bookSlot,
  cancelSession,
  type Session,
  type Slot,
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
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { Calendar, User, Clock, XCircle, VideoIcon } from "lucide-react"
import Link from "next/link"
import { motion, AnimatePresence } from "framer-motion"
import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export default function StudentSessionsPage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [availableSlots, setAvailableSlots] = useState<Slot[]>([])
  const [loading, setLoading] = useState(true)
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null)
  const [bookingProcessing, setBookingProcessing] = useState(false)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
  const [sessionToCancel, setSessionToCancel] = useState<Session | null>(null)
  const [cancellationReason, setCancellationReason] = useState("")
  const [cancelling, setCancelling] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    const token = getToken()
    if (!token) return

    try {
      const [sessionsRes, slotsRes] = await Promise.all([
        getSessions(token, "student"),
        getAvailableSlots(),
      ])
      setSessions(sessionsRes.sessions)
      setAvailableSlots(slotsRes.slots)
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
    if (!token) return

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

  const handleCancelSession = async () => {
    if (!sessionToCancel) return
    const token = getToken()
    if (!token) return

    setCancelling(true)
    try {
      await cancelSession(
        token,
        sessionToCancel._id,
        cancellationReason || undefined
      )
      toast.success("Session cancelled")
      setCancelDialogOpen(false)
      setSessionToCancel(null)
      setCancellationReason("")
      fetchData()
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to cancel session"
      toast.error(errorMessage)
    } finally {
      setCancelling(false)
    }
  }

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      PENDING: "text-amber-400 bg-amber-400/10 border-amber-400/20",
      ACCEPTED: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
      REJECTED: "text-rose-400 bg-rose-400/10 border-rose-400/20",
      CANCELLED: "text-zinc-400 bg-zinc-400/10 border-zinc-400/20",
      COMPLETED: "text-blue-400 bg-blue-400/10 border-blue-400/20",
    }
    return colors[status] || "text-zinc-400 bg-zinc-400/10 border-zinc-400/20"
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center">
        <div className="w-16 h-16 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
        <p className="mt-4 text-zinc-500 font-medium animate-pulse">
          Loading sessions...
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

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 relative z-10">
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
                <VideoIcon className="w-5 h-5 text-cyan-500" />
              </div>
              <p className="text-zinc-400 text-sm font-medium">
                Manage your mentoring journey, track upcoming sessions and
                bookings.
              </p>
            </div>

            <Link href="/dashboard/mentors">
              <Button
                variant="outline"
                className="h-9 px-4 rounded-xl bg-white/5 border-white/10 text-white text-sm hover:bg-white/10 hover:border-cyan-500/50 transition-all duration-300 gap-2"
              >
                <User className="w-4 h-4 text-cyan-500" />
                Find Mentors
              </Button>
            </Link>
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* My Bookings Section */}
          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="flex items-center gap-3"
            >
              <div className="h-8 w-1 bg-cyan-500 rounded-full" />
              <h2 className="text-2xl font-bold text-white">Your Bookings</h2>
            </motion.div>

            <AnimatePresence mode="popLayout">
              {sessions.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="rounded-3xl border border-white/5 bg-zinc-900/50 p-12 text-center backdrop-blur-sm"
                >
                  <div className="w-16 h-16 bg-zinc-900 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/10">
                    <Calendar className="w-8 h-8 text-zinc-500" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">
                    No sessions yet
                  </h3>
                  <p className="text-zinc-400 mb-6">
                    You haven&apos;t booked any mentoring sessions. Start your
                    journey by finding a mentor.
                  </p>
                  <Link href="/dashboard/mentors">
                    <Button
                      variant="outline"
                      className="border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10"
                    >
                      Browse Mentors
                    </Button>
                  </Link>
                </motion.div>
              ) : (
                <div className="space-y-4">
                  {sessions.map((session, index) => {
                    const mentor =
                      typeof session.mentorId === "object"
                        ? session.mentorId
                        : null
                    return (
                      <motion.div
                        key={session._id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="group relative p-6 rounded-3xl border border-white/5 bg-zinc-900/40 backdrop-blur-xl hover:border-cyan-500/30 hover:bg-zinc-900/60 transition-all duration-300"
                      >
                        <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
                          <div className="flex items-center gap-4">
                            <Avatar className="w-12 h-12 border border-white/10">
                              <AvatarImage src={mentor?.avatar} />
                              <AvatarFallback className="bg-zinc-800 text-zinc-400 font-bold">
                                {mentor?.username?.charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <h3 className="font-bold text-white text-lg">
                                {mentor?.username || "Mentor"}
                              </h3>
                              <p className="text-sm text-zinc-500">
                                {mentor?.email}
                              </p>
                            </div>
                          </div>
                          <span
                            className={cn(
                              "px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider h-fit w-fit border",
                              getStatusColor(session.status)
                            )}
                          >
                            {session.status}
                          </span>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-4 mb-6">
                          <div className="flex items-center gap-3 text-zinc-400 bg-white/5 p-3 rounded-xl border border-white/5">
                            <Calendar className="w-4 h-4 text-cyan-400" />
                            <span className="text-sm font-medium">
                              {new Date(session.startTime).toLocaleDateString(
                                undefined,
                                {
                                  weekday: "short",
                                  month: "short",
                                  day: "numeric",
                                }
                              )}{" "}
                              •{" "}
                              {new Date(session.startTime).toLocaleTimeString(
                                [],
                                { hour: "2-digit", minute: "2-digit" }
                              )}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-zinc-400 bg-white/5 p-3 rounded-xl border border-white/5">
                            <Clock className="w-4 h-4 text-purple-400" />
                            <span className="text-sm font-medium">
                              {Math.round(
                                (new Date(session.endTime).getTime() -
                                  new Date(session.startTime).getTime()) /
                                  60000
                              )}{" "}
                              minutes
                            </span>
                          </div>
                        </div>

                        {session.meetingLink &&
                          session.status === "ACCEPTED" && (
                            <div className="mb-4">
                              <a
                                href={session.meetingLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-center gap-2 w-full p-3 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 hover:bg-cyan-500/20 transition-all font-bold text-sm"
                              >
                                <VideoIcon className="w-4 h-4" />
                                Join Meeting
                              </a>
                            </div>
                          )}

                        {session.rejectionReason && (
                          <div className="mb-4 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20">
                            <p className="text-sm text-rose-300">
                              <span className="font-bold">
                                Rejection Reason:
                              </span>{" "}
                              {session.rejectionReason}
                            </p>
                          </div>
                        )}

                        {(session.status === "PENDING" ||
                          session.status === "ACCEPTED") && (
                          <div className="flex justify-end">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                              onClick={() => {
                                setSessionToCancel(session)
                                setCancelDialogOpen(true)
                              }}
                            >
                              Cancel Session
                            </Button>
                          </div>
                        )}
                      </motion.div>
                    )
                  })}
                </div>
              )}
            </AnimatePresence>
          </div>

          {/* Available Slots Section */}
          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="flex items-center gap-3"
            >
              <div className="h-8 w-1 bg-purple-500 rounded-full" />
              <h2 className="text-2xl font-bold text-white">Available Now</h2>
            </motion.div>

            <AnimatePresence>
              {availableSlots.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="rounded-3xl border border-white/5 bg-zinc-900/50 p-12 text-center backdrop-blur-sm"
                >
                  <div className="w-16 h-16 bg-zinc-900 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/10">
                    <Clock className="w-8 h-8 text-zinc-500" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">
                    No slots available
                  </h3>
                  <p className="text-zinc-400">
                    Check back later or browse other mentors to find available
                    times.
                  </p>
                </motion.div>
              ) : (
                <div className="space-y-4">
                  {availableSlots.map((slot, index) => {
                    const mentor =
                      typeof slot.mentorId === "object" ? slot.mentorId : null
                    return (
                      <motion.div
                        key={slot._id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 + index * 0.1 }}
                        className="group flex flex-col sm:flex-row items-center justify-between p-5 rounded-3xl border border-white/5 bg-zinc-900/40 backdrop-blur-xl hover:border-purple-500/30 hover:bg-zinc-900/60 transition-all duration-300"
                      >
                        <div className="flex items-start gap-4 mb-4 sm:mb-0 w-full sm:w-auto">
                          <Avatar className="w-10 h-10 border border-white/10">
                            <AvatarImage src={mentor?.avatar} />
                            <AvatarFallback className="bg-zinc-800 text-zinc-400 font-bold">
                              {mentor?.username?.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <h4 className="font-bold text-white">
                              {mentor?.username || "Mentor"}
                            </h4>
                            <div className="flex items-center gap-2 mt-1 text-sm text-zinc-400">
                              <Calendar className="w-3 h-3" />
                              <span>
                                {new Date(slot.startTime).toLocaleDateString(
                                  undefined,
                                  {
                                    month: "short",
                                    day: "numeric",
                                    weekday: "short",
                                  }
                                )}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-1 text-sm text-purple-400">
                              <Clock className="w-3 h-3" />
                              <span>
                                {new Date(slot.startTime).toLocaleTimeString(
                                  [],
                                  { hour: "2-digit", minute: "2-digit" }
                                )}{" "}
                                (
                                {Math.round(
                                  (new Date(slot.endTime).getTime() -
                                    new Date(slot.startTime).getTime()) /
                                    60000
                                )}
                                m)
                              </span>
                            </div>
                          </div>
                        </div>

                        <Button
                          onClick={() => {
                            setSelectedSlot(slot)
                            setBookingDialogOpen(true)
                          }}
                          className="w-full sm:w-auto bg-white/5 hover:bg-white/10 text-white border border-white/10 hover:border-purple-500/50 hover:text-purple-400 rounded-xl transition-all duration-300 font-semibold"
                        >
                          Book Slot
                        </Button>
                      </motion.div>
                    )
                  })}
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Booking Dialog */}
      <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
        <DialogContent className="bg-zinc-950 border-white/10 text-white sm:rounded-3xl p-0 overflow-hidden gap-0">
          <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/10 to-transparent pointer-events-none h-32" />

          <DialogHeader className="p-6 relative z-10 pb-2">
            <DialogTitle className="text-2xl font-bold">
              Confirm Booking
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              Review the session details before confirming.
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
                  <AvatarFallback className="bg-zinc-800 text-zinc-400 font-bold">
                    M
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="text-sm text-zinc-500 mb-1">Mentor</div>
                  <div className="font-bold text-white text-lg">
                    {typeof selectedSlot.mentorId === "object"
                      ? selectedSlot.mentorId.username
                      : "Mentor"}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-zinc-900 border border-white/5">
                  <div className="text-sm text-zinc-500 mb-2">Date & Time</div>
                  <div className="font-medium text-white">
                    {new Date(selectedSlot.startTime).toLocaleDateString()}
                    <br />
                    <span className="text-sm text-zinc-400">
                      {new Date(selectedSlot.startTime).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-zinc-900 border border-white/5">
                  <div className="text-sm text-zinc-500 mb-2">Duration</div>
                  <div className="font-medium text-white">
                    {Math.round(
                      (new Date(selectedSlot.endTime).getTime() -
                        new Date(selectedSlot.startTime).getTime()) /
                        60000
                    )}{" "}
                    minutes
                  </div>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="p-6 pt-0 bg-zinc-950 z-10">
            <Button
              variant="outline"
              onClick={() => setBookingDialogOpen(false)}
              className="border-white/10 bg-transparent text-white hover:bg-white/5 hover:text-white rounded-xl"
            >
              Cancel
            </Button>
            <Button
              onClick={handleBookSlot}
              disabled={bookingProcessing}
              className="bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-xl"
            >
              {bookingProcessing ? "Confirming..." : "Confirm Booking"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="bg-zinc-950 border-white/10 text-white sm:rounded-3xl p-6">
          <DialogHeader>
            <div className="w-12 h-12 rounded-full bg-rose-500/10 flex items-center justify-center mb-4 border border-rose-500/20">
              <XCircle className="w-6 h-6 text-rose-500" />
            </div>
            <DialogTitle className="text-xl font-bold">
              Cancel Session
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              Are you sure you want to cancel this session? This action cannot
              be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label
                htmlFor="cancelReason"
                className="text-zinc-300 mb-2 block"
              >
                Reason (Optional)
              </Label>
              <Textarea
                id="cancelReason"
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
                placeholder="Let the mentor know why..."
                className="bg-zinc-900 border-white/10 text-white resize-none h-24 focus:border-rose-500/50 focus:ring-rose-500/20 rounded-xl"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setCancelDialogOpen(false)}
              className="text-zinc-400 hover:text-white hover:bg-white/5 rounded-xl"
            >
              Keep Session
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancelSession}
              disabled={cancelling}
              className="bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl shadow-lg shadow-rose-500/20"
            >
              {cancelling ? "Cancelling..." : "Yes, Cancel Session"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
