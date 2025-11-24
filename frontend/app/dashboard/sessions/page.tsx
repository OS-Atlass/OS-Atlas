"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import { Calendar, Clock, User, Video, BookOpen } from "lucide-react"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000"

interface Mentor {
  _id: string
  username: string
  email: string
  avatar?: string
}

interface Slot {
  _id: string
  mentorId: {
    _id: string
    username: string
    email: string
    avatar?: string
  }
  date: string
  startTime: string
  endTime: string
  duration: number
  isAvailable: boolean
}

interface Session {
  _id: string
  studentId: {
    _id: string
    username: string
    email: string
    avatar?: string
  }
  mentorId: {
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

export default function SessionsPage() {
  const { user, isAuthenticated } = useAuth()
  const [sessions, setSessions] = useState<Session[]>([])
  const [mentors, setMentors] = useState<Mentor[]>([])
  const [availableSlots, setAvailableSlots] = useState<Slot[]>([])
  const [loading, setLoading] = useState(true)
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null)
  const [topic, setTopic] = useState("")

  useEffect(() => {
    if (isAuthenticated && user) {
      fetchSessions()
      fetchAvailableSlots()
    }
  }, [isAuthenticated, user])

  const fetchSessions = async () => {
    try {
      const token = localStorage.getItem("access_token")
      if (!token) return

      const response = await fetch(`${API_BASE_URL}/api/sessions/my-sessions?role=student`, {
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

  const fetchAvailableSlots = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/mentor-slots/available`)
      if (!response.ok) throw new Error("Failed to fetch available slots")

      const data = await response.json()
      setAvailableSlots(data.slots || [])

      // Extract unique mentors from slots
      const uniqueMentors = new Map()
      data.slots.forEach((slot: Slot) => {
        if (slot.mentorId && !uniqueMentors.has(slot.mentorId._id)) {
          uniqueMentors.set(slot.mentorId._id, slot.mentorId)
        }
      })
      setMentors(Array.from(uniqueMentors.values()))
    } catch (error: any) {
      console.error("Error fetching available slots:", error)
    }
  }

  const handleBookSlot = async () => {
    if (!selectedSlot) {
      toast.error("Please select a slot")
      return
    }

    try {
      const token = localStorage.getItem("access_token")
      if (!token) {
        toast.error("Please log in to book a slot")
        return
      }

      const response = await fetch(`${API_BASE_URL}/api/mentor-slots/book`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          slotId: selectedSlot._id,
          topic: topic,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to book slot")
      }

      toast.success("Slot booked successfully! Waiting for mentor confirmation.")
      setBookingDialogOpen(false)
      setSelectedSlot(null)
      setTopic("")
      fetchSessions()
      fetchAvailableSlots()
    } catch (error: any) {
      console.error("Error booking slot:", error)
      toast.error(error.message || "Failed to book slot")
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

  if (!isAuthenticated) {
    return (
      <div className="p-8 text-center">
        <p className="text-muted-foreground">Please log in to view your sessions</p>
      </div>
    )
  }

  // Group slots by mentor
  const slotsByMentor = availableSlots.reduce((acc, slot) => {
    const mentorId = slot.mentorId._id
    if (!acc[mentorId]) {
      acc[mentorId] = {
        mentor: slot.mentorId,
        slots: [],
      }
    }
    acc[mentorId].slots.push(slot)
    return acc
  }, {} as Record<string, { mentor: Mentor; slots: Slot[] }>)

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Mentorship Sessions</h1>
        <p className="text-muted-foreground">Book sessions with mentors or view your existing sessions</p>
      </div>

      <Tabs defaultValue="book" className="w-full">
        <TabsList>
          <TabsTrigger value="book">Book Session</TabsTrigger>
          <TabsTrigger value="my-sessions">My Sessions</TabsTrigger>
        </TabsList>

        <TabsContent value="book" className="mt-6">
          <div className="mb-6">
            <h2 className="text-2xl font-bold mb-4">Available Mentors & Slots</h2>
            {loading ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">Loading available slots...</p>
              </div>
            ) : Object.keys(slotsByMentor).length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">No mentors with available slots at the moment.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-6">
                {Object.values(slotsByMentor).map(({ mentor, slots }) => (
                  <Card key={mentor._id}>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <User className="w-5 h-5" />
                        {mentor.username}
                      </CardTitle>
                      <CardDescription>{mentor.email}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {slots.map((slot) => (
                          <Card
                            key={slot._id}
                            className="cursor-pointer hover:border-primary transition-colors"
                            onClick={() => {
                              setSelectedSlot(slot)
                              setBookingDialogOpen(true)
                            }}
                          >
                            <CardContent className="p-4">
                              <div className="space-y-2">
                                <div className="flex items-center gap-2 text-sm">
                                  <Calendar className="w-4 h-4 text-muted-foreground" />
                                  <span>{new Date(slot.date).toLocaleDateString()}</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm">
                                  <Clock className="w-4 h-4 text-muted-foreground" />
                                  <span>{slot.startTime} - {slot.endTime}</span>
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {slot.duration} minutes
                                </div>
                                <Button className="w-full mt-2" size="sm">
                                  <BookOpen className="w-4 h-4 mr-2" />
                                  Book This Slot
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Book Session</DialogTitle>
                <DialogDescription>
                  {selectedSlot && (
                    <>
                      Book a session with {selectedSlot.mentorId.username} on{" "}
                      {new Date(selectedSlot.date).toLocaleDateString()} at {selectedSlot.startTime}
                    </>
                  )}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                {selectedSlot && (
                  <div className="p-4 bg-muted rounded-lg space-y-2">
                    <p className="text-sm">
                      <strong>Mentor:</strong> {selectedSlot.mentorId.username}
                    </p>
                    <p className="text-sm">
                      <strong>Date:</strong> {new Date(selectedSlot.date).toLocaleDateString()}
                    </p>
                    <p className="text-sm">
                      <strong>Time:</strong> {selectedSlot.startTime} - {selectedSlot.endTime}
                    </p>
                    <p className="text-sm">
                      <strong>Duration:</strong> {selectedSlot.duration} minutes
                    </p>
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="topic">Topic (optional)</Label>
                  <Textarea
                    id="topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="What would you like to discuss?"
                    rows={3}
                  />
                </div>
                <div className="flex gap-2 pt-4">
                  <Button onClick={handleBookSlot} className="flex-1">
                    Book Session
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setBookingDialogOpen(false)
                      setSelectedSlot(null)
                      setTopic("")
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="my-sessions" className="mt-6">
          <div>

            {loading ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">Loading sessions...</p>
              </div>
            ) : sessions.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">No sessions found. Book your first session!</p>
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
                      {session.mentorId.username}
                    </CardTitle>
                    <CardDescription>{session.mentorId.email}</CardDescription>
                  </div>
                  {getStatusBadge(session.status)}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span>
                      {new Date(session.requestedDate).toLocaleDateString()}
                    </span>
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
                      <a
                        href={session.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
                      >
                        <Video className="w-4 h-4" />
                        Join Meeting
                      </a>
                    </div>
                  )}
                </div>
              </CardContent>
                </Card>
                ))}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

