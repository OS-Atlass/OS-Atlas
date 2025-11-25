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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { Calendar, Video, User, Clock, XCircle } from "lucide-react"
import Link from "next/link"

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

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      PENDING: "bg-yellow-100 text-yellow-800",
      ACCEPTED: "bg-green-100 text-green-800",
      REJECTED: "bg-red-100 text-red-800",
      CANCELLED: "bg-gray-100 text-gray-800",
      COMPLETED: "bg-blue-100 text-blue-800",
    }
    return variants[status] || "bg-gray-100 text-gray-800"
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">My Sessions</h1>
          <p className="text-muted-foreground">
            View and manage your mentoring sessions
          </p>
        </div>
        <Link href="/dashboard/mentors">
          <Button>
            <User className="h-4 w-4 mr-2" />
            Find Mentors
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">My Bookings</h2>
          {sessions.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">No sessions booked yet</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {sessions.map((session) => {
                const mentor =
                  typeof session.mentorId === "object" ? session.mentorId : null
                return (
                  <Card key={session._id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <User className="h-5 w-5" />
                          <div>
                            <CardTitle>
                              {mentor?.username || "Mentor"}
                            </CardTitle>
                            <CardDescription>{mentor?.email}</CardDescription>
                          </div>
                        </div>
                        <Badge className={getStatusBadge(session.status)}>
                          {session.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">
                            {new Date(session.startTime).toLocaleString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">
                            {Math.round(
                              (new Date(session.endTime).getTime() -
                                new Date(session.startTime).getTime()) /
                                60000
                            )}{" "}
                            minutes
                          </span>
                        </div>
                        {session.meetingLink && (
                          <div className="flex items-center gap-2">
                            <Video className="h-4 w-4 text-muted-foreground" />
                            <a
                              href={session.meetingLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-primary hover:underline"
                            >
                              Join Meeting
                            </a>
                          </div>
                        )}
                      </div>

                      {session.rejectionReason && (
                        <div className="p-4 bg-red-500/10 dark:bg-red-500/20 border border-red-500/30 dark:border-red-500/40 rounded-lg text-sm">
                          <strong className="text-red-700 dark:text-red-300 font-semibold">
                            Rejection Reason:
                          </strong>
                          <p className="text-red-800 dark:text-red-200 mt-1">
                            {session.rejectionReason}
                          </p>
                        </div>
                      )}

                      {session.cancellationReason && (
                        <div className="p-4 bg-gray-500/10 dark:bg-gray-500/20 border border-gray-500/30 dark:border-gray-500/40 rounded-lg text-sm">
                          <strong className="text-gray-700 dark:text-gray-300 font-semibold">
                            Cancellation Reason:
                          </strong>
                          <p className="text-gray-800 dark:text-gray-200 mt-1">
                            {session.cancellationReason}
                          </p>
                        </div>
                      )}

                      {(session.status === "PENDING" ||
                        session.status === "ACCEPTED") && (
                        <Button
                          variant="destructive"
                          onClick={() => {
                            setSessionToCancel(session)
                            setCancelDialogOpen(true)
                          }}
                        >
                          <XCircle className="h-4 w-4 mr-2" />
                          Cancel Session
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Available Slots</h2>
          {availableSlots.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">
                  No available slots at the moment
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {availableSlots.map((slot) => {
                const mentor =
                  typeof slot.mentorId === "object" ? slot.mentorId : null
                return (
                  <Card key={slot._id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">
                            {mentor?.username || "Mentor"}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {new Date(slot.startTime).toLocaleString()}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {Math.round(
                              (new Date(slot.endTime).getTime() -
                                new Date(slot.startTime).getTime()) /
                                60000
                            )}{" "}
                            minutes
                          </div>
                        </div>
                        <Button
                          onClick={() => {
                            setSelectedSlot(slot)
                            setBookingDialogOpen(true)
                          }}
                        >
                          Book This Slot
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Booking Dialog */}
      <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Book This Slot</DialogTitle>
            <DialogDescription>
              Are you sure you want to book this mentoring session?
            </DialogDescription>
          </DialogHeader>
          {selectedSlot && (
            <div className="space-y-2">
              <div>
                <strong>Mentor:</strong>{" "}
                {typeof selectedSlot.mentorId === "object"
                  ? selectedSlot.mentorId.username
                  : "Mentor"}
              </div>
              <div>
                <strong>Time:</strong>{" "}
                {new Date(selectedSlot.startTime).toLocaleString()}
              </div>
              <div>
                <strong>Duration:</strong>{" "}
                {Math.round(
                  (new Date(selectedSlot.endTime).getTime() -
                    new Date(selectedSlot.startTime).getTime()) /
                    60000
                )}{" "}
                minutes
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setBookingDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleBookSlot} disabled={bookingProcessing}>
              {bookingProcessing ? "Booking..." : "Confirm Booking"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Session</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel this session?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="cancelReason">Reason (Optional)</Label>
              <Textarea
                id="cancelReason"
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
                placeholder="Provide a reason for cancellation..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCancelDialogOpen(false)}
            >
              Back
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancelSession}
              disabled={cancelling}
            >
              {cancelling ? "Cancelling..." : "Cancel Session"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
