"use client"

import { useEffect, useState } from "react"
import { getToken } from "@/lib/auth"
import {
  getSessions,
  acceptSession,
  rejectSession,
  rescheduleSession,
  cancelSession,
  type Session,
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import {
  CheckCircle,
  XCircle,
  Calendar,
  Clock,
  Video,
  User,
} from "lucide-react"

export default function MentorSessionsPage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [selectedSession, setSelectedSession] = useState<Session | null>(null)
  const [actionDialog, setActionDialog] = useState<
    "accept" | "reject" | "reschedule" | "cancel" | null
  >(null)
  const [meetingLink, setMeetingLink] = useState("")
  const [reason, setReason] = useState("")
  const [newStartTime, setNewStartTime] = useState("")
  const [newEndTime, setNewEndTime] = useState("")
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    fetchSessions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter])

  const fetchSessions = async () => {
    const token = getToken()
    if (!token) return

    try {
      const response = await getSessions(
        token,
        "mentor",
        statusFilter === "all" ? undefined : statusFilter
      )
      setSessions(response.sessions)
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to fetch sessions"
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleAccept = async () => {
    if (!selectedSession) return
    const token = getToken()
    if (!token) return

    setProcessing(true)
    try {
      await acceptSession(token, selectedSession._id, meetingLink || undefined)
      toast.success("Session accepted successfully")
      setActionDialog(null)
      setSelectedSession(null)
      setMeetingLink("")
      fetchSessions()
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to accept session"
      toast.error(errorMessage)
    } finally {
      setProcessing(false)
    }
  }

  const handleReject = async () => {
    if (!selectedSession) return
    const token = getToken()
    if (!token) return

    setProcessing(true)
    try {
      await rejectSession(token, selectedSession._id, reason || undefined)
      toast.success("Session rejected")
      setActionDialog(null)
      setSelectedSession(null)
      setReason("")
      fetchSessions()
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to reject session"
      toast.error(errorMessage)
    } finally {
      setProcessing(false)
    }
  }

  const handleReschedule = async () => {
    if (!selectedSession || !newStartTime || !newEndTime) {
      toast.error("Please provide new start and end times")
      return
    }
    const token = getToken()
    if (!token) return

    setProcessing(true)
    try {
      await rescheduleSession(token, selectedSession._id, {
        newStartTime,
        newEndTime,
        meetingLink: meetingLink || undefined,
      })
      toast.success("Session rescheduled successfully")
      setActionDialog(null)
      setSelectedSession(null)
      setNewStartTime("")
      setNewEndTime("")
      setMeetingLink("")
      fetchSessions()
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to reschedule session"
      toast.error(errorMessage)
    } finally {
      setProcessing(false)
    }
  }

  const handleCancel = async () => {
    if (!selectedSession) return
    const token = getToken()
    if (!token) return

    setProcessing(true)
    try {
      await cancelSession(token, selectedSession._id, reason || undefined)
      toast.success("Session cancelled")
      setActionDialog(null)
      setSelectedSession(null)
      setReason("")
      fetchSessions()
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to cancel session"
      toast.error(errorMessage)
    } finally {
      setProcessing(false)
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
          <h1 className="text-3xl font-bold mb-2">Sessions</h1>
          <p className="text-muted-foreground">
            Manage your mentoring sessions
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={statusFilter === "all" ? "default" : "outline"}
            onClick={() => setStatusFilter("all")}
          >
            All
          </Button>
          <Button
            variant={statusFilter === "PENDING" ? "default" : "outline"}
            onClick={() => setStatusFilter("PENDING")}
          >
            Pending
          </Button>
          <Button
            variant={statusFilter === "ACCEPTED" ? "default" : "outline"}
            onClick={() => setStatusFilter("ACCEPTED")}
          >
            Accepted
          </Button>
        </div>
      </div>

      {sessions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No sessions found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {sessions.map((session) => {
            const mentee =
              typeof session.menteeId === "object" ? session.menteeId : null
            return (
              <Card key={session._id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <User className="h-5 w-5" />
                      <div>
                        <CardTitle>{mentee?.username || "Student"}</CardTitle>
                        <CardDescription>{mentee?.email}</CardDescription>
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

                  <div className="flex gap-2 flex-wrap">
                    {session.status === "PENDING" && (
                      <>
                        <Button
                          onClick={() => {
                            setSelectedSession(session)
                            setActionDialog("accept")
                          }}
                          className="flex-1 sm:flex-initial"
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Accept
                        </Button>
                        <Button
                          variant="destructive"
                          onClick={() => {
                            setSelectedSession(session)
                            setActionDialog("reject")
                          }}
                          className="flex-1 sm:flex-initial"
                        >
                          <XCircle className="h-4 w-4 mr-2" />
                          Reject
                        </Button>
                      </>
                    )}
                    {(session.status === "ACCEPTED" ||
                      session.status === "PENDING") && (
                      <>
                        <Button
                          variant="outline"
                          onClick={() => {
                            setSelectedSession(session)
                            setNewStartTime(session.startTime)
                            setNewEndTime(session.endTime)
                            setActionDialog("reschedule")
                          }}
                        >
                          <Calendar className="h-4 w-4 mr-2" />
                          Reschedule
                        </Button>
                        <Button
                          variant="destructive"
                          onClick={() => {
                            setSelectedSession(session)
                            setActionDialog("cancel")
                          }}
                        >
                          Cancel
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Accept Dialog */}
      <Dialog
        open={actionDialog === "accept"}
        onOpenChange={() => setActionDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Accept Session</DialogTitle>
            <DialogDescription>
              Accept this booking request. A meeting link will be auto-generated
              if not provided.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="meetingLink">Meeting Link</Label>
              <Input
                id="meetingLink"
                value={meetingLink}
                onChange={(e) => setMeetingLink(e.target.value)}
                placeholder="https://meet.jit.si/room-name (optional)"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {meetingLink
                  ? "Using your provided link"
                  : "Leave empty to auto-generate a Jitsi Meet link"}
              </p>
            </div>
            {!meetingLink && (
              <div className="p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <p className="text-sm text-blue-900 dark:text-blue-100">
                  <strong>Note:</strong> A Jitsi Meet link will be automatically
                  generated if you leave this field empty.
                  <br />
                  Jitsi Meet is free, open-source, and requires no setup!
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog(null)}>
              Cancel
            </Button>
            <Button onClick={handleAccept} disabled={processing}>
              {processing ? "Processing..." : "Accept"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog
        open={actionDialog === "reject"}
        onOpenChange={() => setActionDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Session</DialogTitle>
            <DialogDescription>
              Reject this booking request. The slot will become available again.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="rejectReason">Reason (Optional)</Label>
              <Textarea
                id="rejectReason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Provide a reason for rejection..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={processing}
            >
              {processing ? "Processing..." : "Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reschedule Dialog */}
      <Dialog
        open={actionDialog === "reschedule"}
        onOpenChange={() => setActionDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reschedule Session</DialogTitle>
            <DialogDescription>
              Choose a new date and time for this session.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="newStartTime">New Start Time</Label>
              <Input
                id="newStartTime"
                type="datetime-local"
                value={newStartTime}
                onChange={(e) => setNewStartTime(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="newEndTime">New End Time</Label>
              <Input
                id="newEndTime"
                type="datetime-local"
                value={newEndTime}
                onChange={(e) => setNewEndTime(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="rescheduleMeetingLink">
                Meeting Link (Optional)
              </Label>
              <Input
                id="rescheduleMeetingLink"
                value={meetingLink}
                onChange={(e) => setMeetingLink(e.target.value)}
                placeholder="https://meet.jit.si/room-name (optional)"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Leave empty to auto-generate a new Jitsi Meet link
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog(null)}>
              Cancel
            </Button>
            <Button onClick={handleReschedule} disabled={processing}>
              {processing ? "Processing..." : "Reschedule"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Dialog */}
      <Dialog
        open={actionDialog === "cancel"}
        onOpenChange={() => setActionDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Session</DialogTitle>
            <DialogDescription>
              Cancel this session. The slot will become available again.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="cancelReason">Reason (Optional)</Label>
              <Textarea
                id="cancelReason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Provide a reason for cancellation..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog(null)}>
              Back
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancel}
              disabled={processing}
            >
              {processing ? "Processing..." : "Cancel Session"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
