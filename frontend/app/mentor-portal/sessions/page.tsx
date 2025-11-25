"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { Calendar, Clock, User, Video, Check, X, Edit, XCircle } from "lucide-react"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000"

interface Session {
  _id: string
  studentId: {
    _id: string
    username: string
    email: string
    avatar?: string
  }
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "COMPLETED" | "CANCELLED"
  requestedDate: string
  requestedTime: string
  duration: number
  meetingLink?: string
  topic?: string
  createdAt: string
}

export default function MentorSessionsPage() {
  const { user, isAuthenticated } = useAuth()
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [acceptDialogOpen, setAcceptDialogOpen] = useState(false)
  const [rescheduleDialogOpen, setRescheduleDialogOpen] = useState(false)
  const [selectedSession, setSelectedSession] = useState<Session | null>(null)
  const [meetingLink, setMeetingLink] = useState("")
  const [rescheduleData, setRescheduleData] = useState({
    newDate: "",
    newStartTime: "",
    newEndTime: "",
    meetingLink: "",
  })

  useEffect(() => {
    if (isAuthenticated && user) {
      fetchSessions()
    }
  }, [isAuthenticated, user])

  const fetchSessions = async () => {
    try {
      const token = localStorage.getItem("access_token")
      if (!token) return

      const response = await fetch(`${API_BASE_URL}/api/sessions/my-sessions?role=mentor`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) throw new Error("Failed to fetch sessions")

      const data = await response.json()
      setSessions(data.sessions || [])
    } catch (error: any) {
      console.error("Error fetching sessions:", error)
      toast.error("Failed to load sessions")
    } finally {
      setLoading(false)
    }
  }

  const handleAccept = async (autoGenerate: boolean = false) => {
    if (!selectedSession) {
      toast.error("Please select a session")
      return
    }
    
    // If auto-generate, meeting link is optional
    if (!autoGenerate && !meetingLink.trim()) {
      toast.error("Please provide a meeting link or use auto-generate")
      return
    }

    try {
      const token = localStorage.getItem("access_token")
      if (!token) return

      // Find the slot for this session
      const slotResponse = await fetch(`${API_BASE_URL}/api/mentor-slots/my-slots`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (slotResponse.ok) {
        const slotData = await slotResponse.json()
        const slot = slotData.slots.find(
          (s: any) =>
            !s.isAvailable &&
            new Date(s.date).toDateString() === new Date(selectedSession.requestedDate).toDateString() &&
            s.startTime === selectedSession.requestedTime
        )

        if (slot) {
          const response = await fetch(`${API_BASE_URL}/api/mentor-slots/${slot._id}/accept`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ 
              meetingLink: autoGenerate ? "" : meetingLink.trim() 
            }),
          })

          if (!response.ok) {
            const data = await response.json()
            throw new Error(data.message || "Failed to accept session")
          }

          toast.success("Session accepted! Meeting link shared with student.")
          setAcceptDialogOpen(false)
          setSelectedSession(null)
          setMeetingLink("")
          fetchSessions()
          return
        }
      }

      // Fallback to old session accept method
      const response = await fetch(`${API_BASE_URL}/api/sessions/${selectedSession._id}/accept`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ 
          meetingLink: autoGenerate ? "" : meetingLink.trim() 
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to accept session")
      }

      toast.success("Session accepted! Meeting link shared with student.")
      setAcceptDialogOpen(false)
      setSelectedSession(null)
      setMeetingLink("")
      fetchSessions()
    } catch (error: any) {
      console.error("Error accepting session:", error)
      toast.error(error.message || "Failed to accept session")
    }
  }

  const handleReject = async (sessionId: string, reason?: string) => {
    try {
      const token = localStorage.getItem("access_token")
      if (!token) return

      const response = await fetch(`${API_BASE_URL}/api/sessions/${sessionId}/reject`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason }),
      })

      if (!response.ok) throw new Error("Failed to reject session")

      toast.success("Session rejected")
      fetchSessions()
    } catch (error: any) {
      console.error("Error rejecting session:", error)
      toast.error("Failed to reject session")
    }
  }

  const handleCancel = async (sessionId: string) => {
    // Find the slot for this session to cancel it
    try {
      const token = localStorage.getItem("auth_token") || localStorage.getItem("access_token")
      if (!token) return

      // First, try to find the slot
      const slotResponse = await fetch(`${API_BASE_URL}/api/mentor-slots/my-slots`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (slotResponse.ok) {
        const slotData = await slotResponse.json()
        const session = sessions.find((s) => s._id === sessionId)
        if (session) {
          const slot = slotData.slots.find(
            (s: any) =>
              !s.isAvailable &&
              new Date(s.date).toDateString() === new Date(session.requestedDate).toDateString() &&
              s.startTime === session.requestedTime
          )

          if (slot) {
            const reason = prompt("Reason for cancellation (optional):")
            if (reason === null) return // User cancelled

            const response = await fetch(`${API_BASE_URL}/api/mentor-slots/${slot._id}/cancel`, {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({ reason: reason || undefined }),
            })

            if (!response.ok) {
              const data = await response.json()
              throw new Error(data.message || "Failed to cancel session")
            }

            toast.success("Session cancelled and notifications sent")
            fetchSessions()
            return
          }
        }
      }

      // Fallback: just update session status if slot not found
      const response = await fetch(`${API_BASE_URL}/api/sessions/${sessionId}/reject`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason: "Cancelled by mentor" }),
      })

      if (!response.ok) throw new Error("Failed to cancel session")

      toast.success("Session cancelled")
      fetchSessions()
    } catch (error: any) {
      console.error("Error cancelling session:", error)
      toast.error(error.message || "Failed to cancel session")
    }
  }

  const handleReschedule = async () => {
    if (!selectedSession || !rescheduleData.newDate || !rescheduleData.newStartTime || !rescheduleData.newEndTime) {
      toast.error("Please fill in all required fields")
      return
    }

    try {
      const token = localStorage.getItem("access_token")
      if (!token) return

      // Find the slot for this session
      const slotResponse = await fetch(`${API_BASE_URL}/api/mentor-slots/my-slots`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (slotResponse.ok) {
        const slotData = await slotResponse.json()
        const slot = slotData.slots.find(
          (s: any) =>
            !s.isAvailable &&
            new Date(s.date).toDateString() === new Date(selectedSession.requestedDate).toDateString() &&
            s.startTime === selectedSession.requestedTime
        )

        if (slot) {
          const response = await fetch(`${API_BASE_URL}/api/mentor-slots/${slot._id}/reschedule`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              newDate: rescheduleData.newDate,
              newStartTime: rescheduleData.newStartTime,
              newEndTime: rescheduleData.newEndTime,
              meetingLink: rescheduleData.meetingLink?.trim() || undefined, // Auto-generate if empty
            }),
          })

          if (!response.ok) {
            const data = await response.json()
            throw new Error(data.message || "Failed to reschedule")
          }

          toast.success("Session rescheduled successfully!")
          setRescheduleDialogOpen(false)
          setSelectedSession(null)
          setRescheduleData({ newDate: "", newStartTime: "", newEndTime: "", meetingLink: "" })
          fetchSessions()
        }
      }
    } catch (error: any) {
      console.error("Error rescheduling session:", error)
      toast.error(error.message || "Failed to reschedule session")
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return <Badge variant="outline">Pending</Badge>
      case "ACCEPTED":
        return <Badge className="bg-green-500">Accepted</Badge>
      case "REJECTED":
        return <Badge variant="destructive">Rejected</Badge>
      case "COMPLETED":
        return <Badge className="bg-blue-500">Completed</Badge>
      case "CANCELLED":
        return <Badge variant="outline">Cancelled</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  const pendingSessions = sessions.filter((s) => s.status === "PENDING")
  const acceptedSessions = sessions.filter((s) => s.status === "ACCEPTED")

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">My Sessions</h1>
        <p className="text-muted-foreground">Manage your mentorship sessions</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{pendingSessions.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Accepted</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{acceptedSessions.length}</p>
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading sessions...</p>
        </div>
      ) : sessions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No session requests yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => (
            <Card key={session._id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <User className="w-5 h-5" />
                      {session.studentId.username}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">{session.studentId.email}</p>
                  </div>
                  {getStatusBadge(session.status)}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span>{new Date(session.requestedDate).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <span>{session.requestedTime} ({session.duration} minutes)</span>
                  </div>
                  {session.topic && (
                    <div>
                      <p className="text-sm font-semibold mb-1">Topic</p>
                      <p className="text-sm text-muted-foreground">{session.topic}</p>
                    </div>
                  )}
                  {session.status === "ACCEPTED" && session.meetingLink && (
                    <div>
                      <p className="text-sm font-semibold mb-1">Meeting Link</p>
                      <a
                        href={session.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
                      >
                        <Video className="w-4 h-4" />
                        {session.meetingLink}
                      </a>
                    </div>
                  )}
                  {session.status === "PENDING" && (
                    <div className="flex gap-2 pt-4 border-t">
                      <Dialog
                        open={acceptDialogOpen && selectedSession?._id === session._id}
                        onOpenChange={(open) => {
                          setAcceptDialogOpen(open)
                          if (!open) {
                            setSelectedSession(null)
                            setMeetingLink("")
                          }
                        }}
                      >
                        <DialogTrigger asChild>
                          <Button
                            onClick={() => {
                              setSelectedSession(session)
                              setAcceptDialogOpen(true)
                            }}
                            className="bg-green-500 hover:bg-green-600"
                          >
                            <Check className="w-4 h-4 mr-2" />
                            Accept
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Accept Session Request</DialogTitle>
                            <DialogDescription>
                              Accept this session. A meeting link will be automatically generated and shared with the student.
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <Label htmlFor="meetingLink">Meeting Link (Optional)</Label>
                              <Input
                                id="meetingLink"
                                type="url"
                                value={meetingLink}
                                onChange={(e) => setMeetingLink(e.target.value)}
                                placeholder="Leave empty to auto-generate (Google Meet)"
                              />
                              <p className="text-xs text-muted-foreground">
                                If left empty, a Google Meet link will be automatically generated and sent to both you and the student
                              </p>
                            </div>
                            <div className="flex gap-2 pt-4">
                              <Button 
                                onClick={() => handleAccept(!meetingLink.trim())} 
                                className="flex-1 bg-green-500 hover:bg-green-600"
                                type="button"
                              >
                                {meetingLink.trim() ? "Accept & Share Link" : "Accept & Auto-Generate Link"}
                              </Button>
                              <Button
                                variant="outline"
                                type="button"
                                onClick={() => {
                                  setAcceptDialogOpen(false)
                                  setSelectedSession(null)
                                  setMeetingLink("")
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                      <Dialog
                        open={rescheduleDialogOpen && selectedSession?._id === session._id}
                        onOpenChange={(open) => {
                          setRescheduleDialogOpen(open)
                          if (!open) {
                            setSelectedSession(null)
                            setRescheduleData({ newDate: "", newStartTime: "", newEndTime: "", meetingLink: "" })
                          }
                        }}
                      >
                        <DialogTrigger asChild>
                          <Button
                            onClick={() => {
                              setSelectedSession(session)
                              setRescheduleDialogOpen(true)
                            }}
                            variant="outline"
                            type="button"
                          >
                            <Edit className="w-4 h-4 mr-2" />
                            Reschedule
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Reschedule Session</DialogTitle>
                            <DialogDescription>
                              Change the date and time for this session. A new meeting link will be automatically generated.
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <Label htmlFor="newDate">New Date *</Label>
                              <Input
                                id="newDate"
                                type="date"
                                value={rescheduleData.newDate}
                                onChange={(e) =>
                                  setRescheduleData({ ...rescheduleData, newDate: e.target.value })
                                }
                                min={new Date().toISOString().split("T")[0]}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="newStartTime">New Start Time *</Label>
                              <Input
                                id="newStartTime"
                                type="time"
                                value={rescheduleData.newStartTime}
                                onChange={(e) =>
                                  setRescheduleData({ ...rescheduleData, newStartTime: e.target.value })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="newEndTime">New End Time *</Label>
                              <Input
                                id="newEndTime"
                                type="time"
                                value={rescheduleData.newEndTime}
                                onChange={(e) =>
                                  setRescheduleData({ ...rescheduleData, newEndTime: e.target.value })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="rescheduleMeetingLink">Meeting Link (optional)</Label>
                              <Input
                                id="rescheduleMeetingLink"
                                type="url"
                                value={rescheduleData.meetingLink}
                                onChange={(e) =>
                                  setRescheduleData({ ...rescheduleData, meetingLink: e.target.value })
                                }
                                placeholder="Leave empty to auto-generate (Google Meet)"
                              />
                              <p className="text-xs text-muted-foreground">
                                If left empty, a new Google Meet link will be automatically generated
                              </p>
                            </div>
                            <div className="flex gap-2 pt-4">
                              <Button onClick={handleReschedule} className="flex-1" type="button">
                                Reschedule
                              </Button>
                              <Button
                                variant="outline"
                                type="button"
                                onClick={() => {
                                  setRescheduleDialogOpen(false)
                                  setSelectedSession(null)
                                  setRescheduleData({ newDate: "", newStartTime: "", newEndTime: "", meetingLink: "" })
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                      <Button
                        onClick={() => handleReject(session._id)}
                        variant="destructive"
                        type="button"
                      >
                        <X className="w-4 h-4 mr-2" />
                        Reject
                      </Button>
                    </div>
                  )}
                  {session.status === "ACCEPTED" && (
                    <div className="flex gap-2 pt-4 border-t">
                      <Dialog
                        open={rescheduleDialogOpen && selectedSession?._id === session._id}
                        onOpenChange={(open) => {
                          setRescheduleDialogOpen(open)
                          if (!open) {
                            setSelectedSession(null)
                            setRescheduleData({ newDate: "", newStartTime: "", newEndTime: "", meetingLink: "" })
                          }
                        }}
                      >
                        <DialogTrigger asChild>
                          <Button
                            onClick={() => {
                              setSelectedSession(session)
                              setRescheduleDialogOpen(true)
                            }}
                            variant="outline"
                            type="button"
                          >
                            <Edit className="w-4 h-4 mr-2" />
                            Reschedule
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Reschedule Session</DialogTitle>
                            <DialogDescription>
                              Change the date and time for this session. A new meeting link will be automatically generated.
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <Label htmlFor="newDate">New Date *</Label>
                              <Input
                                id="newDate"
                                type="date"
                                value={rescheduleData.newDate}
                                onChange={(e) =>
                                  setRescheduleData({ ...rescheduleData, newDate: e.target.value })
                                }
                                min={new Date().toISOString().split("T")[0]}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="newStartTime">New Start Time *</Label>
                              <Input
                                id="newStartTime"
                                type="time"
                                value={rescheduleData.newStartTime}
                                onChange={(e) =>
                                  setRescheduleData({ ...rescheduleData, newStartTime: e.target.value })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="newEndTime">New End Time *</Label>
                              <Input
                                id="newEndTime"
                                type="time"
                                value={rescheduleData.newEndTime}
                                onChange={(e) =>
                                  setRescheduleData({ ...rescheduleData, newEndTime: e.target.value })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="rescheduleMeetingLink">Meeting Link (optional)</Label>
                              <Input
                                id="rescheduleMeetingLink"
                                type="url"
                                value={rescheduleData.meetingLink}
                                onChange={(e) =>
                                  setRescheduleData({ ...rescheduleData, meetingLink: e.target.value })
                                }
                                placeholder="Leave empty to auto-generate (Google Meet)"
                              />
                              <p className="text-xs text-muted-foreground">
                                If left empty, a new Google Meet link will be automatically generated
                              </p>
                            </div>
                            <div className="flex gap-2 pt-4">
                              <Button onClick={handleReschedule} className="flex-1" type="button">
                                Reschedule
                              </Button>
                              <Button
                                variant="outline"
                                type="button"
                                onClick={() => {
                                  setRescheduleDialogOpen(false)
                                  setSelectedSession(null)
                                  setRescheduleData({ newDate: "", newStartTime: "", newEndTime: "", meetingLink: "" })
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                      <Button
                        onClick={() => handleCancel(session._id)}
                        variant="outline"
                        className="border-orange-500 text-orange-500 hover:bg-orange-500/10"
                        type="button"
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

