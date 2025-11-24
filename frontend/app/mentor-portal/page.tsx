"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { Calendar, Clock, User, Video, Check, X, Plus, XCircle } from "lucide-react"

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

interface Slot {
  _id: string
  date: string
  startTime: string
  endTime: string
  duration: number
  isAvailable: boolean
  bookedBy?: {
    _id: string
    username: string
    email: string
  }
}

export default function MentorPortalDashboard() {
  const { user, isAuthenticated } = useAuth()
  const [sessions, setSessions] = useState<Session[]>([])
  const [slots, setSlots] = useState<Slot[]>([])
  const [loading, setLoading] = useState(true)
  const [accepting, setAccepting] = useState(false)
  const [acceptDialogOpen, setAcceptDialogOpen] = useState(false)
  const [slotDialogOpen, setSlotDialogOpen] = useState(false)
  const [selectedSession, setSelectedSession] = useState<Session | Slot | null>(null)
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null)
  const [meetingLink, setMeetingLink] = useState("")
  const [newSlot, setNewSlot] = useState({
    date: "",
    startTime: "",
    endTime: "",
    duration: "60",
  })

  useEffect(() => {
    if (isAuthenticated && user) {
      fetchSessions()
      fetchSlots()
    }
  }, [isAuthenticated, user])

  const fetchSessions = async () => {
    try {
      // Try both token keys for compatibility
      const token = localStorage.getItem("auth_token") || localStorage.getItem("access_token")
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
    }
  }

  const fetchSlots = async () => {
    try {
      // Try both token keys for compatibility
      const token = localStorage.getItem("auth_token") || localStorage.getItem("access_token")
      if (!token) return

      const response = await fetch(`${API_BASE_URL}/api/mentor-slots/my-slots`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) throw new Error("Failed to fetch slots")

      const data = await response.json()
      setSlots(data.slots || [])
    } catch (error: any) {
      console.error("Error fetching slots:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSlot = async () => {
    if (!newSlot.date || !newSlot.startTime || !newSlot.endTime) {
      toast.error("Please fill in all fields")
      return
    }

    try {
      // Try both token keys for compatibility
      const token = localStorage.getItem("auth_token") || localStorage.getItem("access_token")
      if (!token) return

      const response = await fetch(`${API_BASE_URL}/api/mentor-slots/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          date: newSlot.date,
          startTime: newSlot.startTime,
          endTime: newSlot.endTime,
          duration: parseInt(newSlot.duration),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to create slot")
      }

      toast.success("Slot created successfully!")
      setSlotDialogOpen(false)
      setNewSlot({ date: "", startTime: "", endTime: "", duration: "60" })
      fetchSlots()
    } catch (error: any) {
      console.error("Error creating slot:", error)
      toast.error(error.message || "Failed to create slot")
    }
  }

  const handleAcceptSlot = async (slotId: string, autoGenerate: boolean = false) => {
    // If auto-generate, meeting link is optional
    if (!autoGenerate && !meetingLink.trim()) {
      toast.error("Please provide a meeting link or use auto-generate")
      return
    }

    if (accepting) {
      console.log("⏸️ Already processing, ignoring duplicate click")
      return
    }

    setAccepting(true)
    try {
      // Try both token keys for compatibility
      const token = localStorage.getItem("auth_token") || localStorage.getItem("access_token")
      if (!token) {
        toast.error("You must be logged in to accept slots")
        setAccepting(false)
        return
      }

      console.log("🔍 Accepting slot:", { slotId, autoGenerate, meetingLink: meetingLink.trim() || "auto-generate", tokenLength: token.length })

      const response = await fetch(`${API_BASE_URL}/api/mentor-slots/${slotId}/accept`, {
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
        console.error("❌ Accept slot error:", { status: response.status, data })
        throw new Error(data.message || data.error || "Failed to accept slot")
      }

      console.log("✅ Slot accepted successfully:", data)
      toast.success("Slot accepted! Meeting link automatically generated and shared with student.")
      setAcceptDialogOpen(false)
      setMeetingLink("")
      setSelectedSession(null)
      setSelectedSlotId(null)
      await fetchSlots()
      await fetchSessions()
    } catch (error: any) {
      console.error("Error accepting slot:", error)
      toast.error(error.message || "Failed to accept slot")
    } finally {
      setAccepting(false)
    }
  }

  const handleRejectSlot = async (slotId: string) => {
    try {
      // Try both token keys for compatibility
      const token = localStorage.getItem("auth_token") || localStorage.getItem("access_token")
      if (!token) return

      const response = await fetch(`${API_BASE_URL}/api/mentor-slots/${slotId}/reject`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) throw new Error("Failed to reject slot")

      toast.success("Slot rejected")
      fetchSlots()
      fetchSessions()
    } catch (error: any) {
      console.error("Error rejecting slot:", error)
      toast.error("Failed to reject slot")
    }
  }

  const handleCancelSlot = async (slotId: string) => {
    const reason = prompt("Reason for cancellation (optional):")
    if (reason === null) return // User cancelled the prompt

    try {
      // Try both token keys for compatibility
      const token = localStorage.getItem("auth_token") || localStorage.getItem("access_token")
      if (!token) return

      const response = await fetch(`${API_BASE_URL}/api/mentor-slots/${slotId}/cancel`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason: reason || undefined }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || "Failed to cancel slot")
      }

      toast.success("Slot cancelled and notifications sent")
      fetchSlots()
      fetchSessions()
    } catch (error: any) {
      console.error("Error cancelling slot:", error)
      toast.error(error.message || "Failed to cancel slot")
    }
  }

  const pendingSessions = sessions.filter((s) => s.status === "PENDING")
  const acceptedSessions = sessions.filter((s) => s.status === "ACCEPTED")
  const availableSlots = slots.filter((s) => s.isAvailable)
  const bookedSlots = slots.filter((s) => !s.isAvailable)

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Mentor Dashboard</h1>
          <p className="text-muted-foreground">Manage your mentorship sessions and slots</p>
        </div>
        <Dialog open={slotDialogOpen} onOpenChange={setSlotDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Create Slot
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Available Slot</DialogTitle>
              <DialogDescription>Add a time slot when you're available for mentorship</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="date">Date *</Label>
                <Input
                  id="date"
                  type="date"
                  value={newSlot.date}
                  onChange={(e) => setNewSlot({ ...newSlot, date: e.target.value })}
                  min={new Date().toISOString().split("T")[0]}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="startTime">Start Time *</Label>
                <Input
                  id="startTime"
                  type="time"
                  value={newSlot.startTime}
                  onChange={(e) => setNewSlot({ ...newSlot, startTime: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endTime">End Time *</Label>
                <Input
                  id="endTime"
                  type="time"
                  value={newSlot.endTime}
                  onChange={(e) => setNewSlot({ ...newSlot, endTime: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (minutes)</Label>
                <Input
                  id="duration"
                  type="number"
                  value={newSlot.duration}
                  onChange={(e) => setNewSlot({ ...newSlot, duration: e.target.value })}
                  min="15"
                  step="15"
                />
              </div>
              <div className="flex gap-2 pt-4">
                <Button onClick={handleCreateSlot} className="flex-1">
                  Create Slot
                </Button>
                <Button variant="outline" onClick={() => setSlotDialogOpen(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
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
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Available Slots</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{availableSlots.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Booked Slots</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{bookedSlots.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Booked Slots Requiring Action */}
      {bookedSlots.length > 0 && (
        <div className="mb-6">
          <h2 className="text-2xl font-bold mb-4">Booked Slots</h2>
          <div className="space-y-4">
            {bookedSlots.map((slot) => (
              <Card key={slot._id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <User className="w-5 h-5" />
                        {slot.bookedBy?.username || "Student"}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        {slot.bookedBy?.email}
                      </p>
                    </div>
                    <Badge variant="outline">Booked</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                      <span>{new Date(slot.date).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                      <span>{slot.startTime} - {slot.endTime} ({slot.duration} minutes)</span>
                    </div>
                    <div className="flex gap-2 pt-4 border-t">
                      <Dialog
                        open={acceptDialogOpen && selectedSlotId === slot._id}
                        onOpenChange={(open) => {
                          setAcceptDialogOpen(open)
                          if (!open) {
                            setMeetingLink("")
                            setSelectedSlotId(null)
                            setSelectedSession(null)
                          }
                        }}
                      >
                        <DialogTrigger asChild>
                          <Button
                            onClick={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              setSelectedSlotId(slot._id)
                              setSelectedSession(slot as any)
                              setAcceptDialogOpen(true)
                            }}
                            className="bg-green-500 hover:bg-green-600"
                            type="button"
                          >
                            <Check className="w-4 h-4 mr-2" />
                            Accept & Add Link
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Accept Slot</DialogTitle>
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
                                onClick={async (e) => {
                                  e.preventDefault()
                                  e.stopPropagation()
                                  const slotId = slot._id || (slot as any).id
                                  if (!slotId) {
                                    toast.error("Invalid slot ID")
                                    return
                                  }
                                  console.log("🔍 Button clicked, accepting slot:", slotId)
                                  await handleAcceptSlot(slotId, !meetingLink.trim())
                                }}
                                className="flex-1 bg-green-500 hover:bg-green-600"
                                type="button"
                                disabled={accepting || loading}
                              >
                                {loading ? "Processing..." : (meetingLink.trim() ? "Accept & Share Link" : "Accept & Auto-Generate Link")}
                              </Button>
                              <Button
                                variant="outline"
                                type="button"
                                onClick={() => {
                                  setAcceptDialogOpen(false)
                                  setMeetingLink("")
                                  setSelectedSession(null)
                                  setSelectedSlotId(null)
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                      <Button
                        onClick={() => handleRejectSlot(slot._id)}
                        variant="destructive"
                      >
                        <X className="w-4 h-4 mr-2" />
                        Reject
                      </Button>
                      <Button
                        onClick={() => handleCancelSlot(slot._id)}
                        variant="outline"
                        className="border-orange-500 text-orange-500 hover:bg-orange-500/10"
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Cancel
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Available Slots */}
      {availableSlots.length > 0 && (
        <div>
          <h2 className="text-2xl font-bold mb-4">Available Slots</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {availableSlots.map((slot) => (
              <Card key={slot._id}>
                <CardHeader>
                  <CardTitle className="text-lg">Available</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                      <span>{new Date(slot.date).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                      <span>{slot.startTime} - {slot.endTime}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {loading && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      )}

      {!loading && bookedSlots.length === 0 && availableSlots.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No slots yet. Create your first available slot!</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

