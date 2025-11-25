"use client"

import { useEffect, useState } from "react"
import { getToken } from "@/lib/auth"
import { getAvailableSlots, bookSlot, type Slot } from "@/lib/api"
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { toast } from "sonner"
import { Calendar, Clock, Search, BookOpen } from "lucide-react"
import Link from "next/link"

export default function MentorsPage() {
  const [slots, setSlots] = useState<Slot[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null)
  const [bookingProcessing, setBookingProcessing] = useState(false)

  useEffect(() => {
    fetchSlots()
  }, [])

  const fetchSlots = async () => {
    try {
      const response = await getAvailableSlots()
      setSlots(response.slots)
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Failed to fetch available slots"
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
      fetchSlots()
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to book slot"
      toast.error(errorMessage)
    } finally {
      setBookingProcessing(false)
    }
  }

  // Group slots by mentor
  const slotsByMentor = slots.reduce(
    (acc, slot) => {
      const mentorId =
        typeof slot.mentorId === "object" ? slot.mentorId._id : slot.mentorId
      const mentor = typeof slot.mentorId === "object" ? slot.mentorId : null

      if (!acc[mentorId]) {
        acc[mentorId] = {
          mentor,
          slots: [],
        }
      }
      acc[mentorId].slots.push(slot)
      return acc
    },
    {} as Record<
      string,
      {
        mentor: {
          _id: string
          username: string
          email: string
          avatar?: string
        } | null
        slots: Slot[]
      }
    >
  )

  // Filter by search query
  const filteredMentors = Object.entries(slotsByMentor).filter(([, data]) => {
    if (!searchQuery) return true
    const mentor = data.mentor
    const query = searchQuery.toLowerCase()
    return (
      mentor?.username?.toLowerCase().includes(query) ||
      mentor?.email?.toLowerCase().includes(query)
    )
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading mentors...</div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Find a Mentor</h1>
          <p className="text-muted-foreground">
            Browse available mentors and book a mentoring session
          </p>
        </div>
        <Link href="/dashboard/sessions">
          <Button variant="outline">
            <BookOpen className="h-4 w-4 mr-2" />
            My Sessions
          </Button>
        </Link>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search mentors by name or email..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {filteredMentors.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-2">
              {searchQuery
                ? "No mentors found matching your search"
                : "No mentors with available slots at the moment"}
            </p>
            {!searchQuery && (
              <p className="text-sm text-muted-foreground">
                Check back later or encourage mentors to create available slots!
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredMentors.map(([mentorId, { mentor, slots: mentorSlots }]) => (
            <Card key={mentorId} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarImage src={mentor?.avatar} alt={mentor?.username} />
                    <AvatarFallback>
                      {mentor?.username?.charAt(0).toUpperCase() || "M"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <CardTitle className="text-lg">
                      {mentor?.username || "Mentor"}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {mentor?.email}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                    <Calendar className="h-4 w-4" />
                    <span>
                      {mentorSlots.length} Available Slot
                      {mentorSlots.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  {mentorSlots.slice(0, 3).map((slot) => (
                    <div
                      key={slot._id}
                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent transition-colors"
                    >
                      <div className="flex-1">
                        <div className="font-medium text-sm">
                          {new Date(slot.startTime).toLocaleDateString()}
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1">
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
                        </div>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => {
                          setSelectedSlot(slot)
                          setBookingDialogOpen(true)
                        }}
                      >
                        Book
                      </Button>
                    </div>
                  ))}
                  {mentorSlots.length > 3 && (
                    <p className="text-xs text-muted-foreground text-center">
                      +{mentorSlots.length - 3} more slot
                      {mentorSlots.length - 3 !== 1 ? "s" : ""}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Booking Dialog */}
      <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Book This Slot</DialogTitle>
            <DialogDescription>
              Confirm your booking for this mentoring session
            </DialogDescription>
          </DialogHeader>
          {selectedSlot && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <Avatar>
                  <AvatarImage
                    src={
                      typeof selectedSlot.mentorId === "object"
                        ? selectedSlot.mentorId.avatar
                        : undefined
                    }
                  />
                  <AvatarFallback>
                    {typeof selectedSlot.mentorId === "object"
                      ? selectedSlot.mentorId.username
                          ?.charAt(0)
                          .toUpperCase() || "M"
                      : "M"}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-medium">
                    {typeof selectedSlot.mentorId === "object"
                      ? selectedSlot.mentorId.username
                      : "Mentor"}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {typeof selectedSlot.mentorId === "object"
                      ? selectedSlot.mentorId.email
                      : ""}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">
                    {new Date(selectedSlot.startTime).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">
                    Duration:{" "}
                    {Math.round(
                      (new Date(selectedSlot.endTime).getTime() -
                        new Date(selectedSlot.startTime).getTime()) /
                        60000
                    )}{" "}
                    minutes
                  </span>
                </div>
              </div>

              <div className="p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <p className="text-sm text-blue-900 dark:text-blue-100">
                  <strong>Note:</strong> After booking, the mentor will review
                  your request. You&apos;ll receive a notification once they
                  accept or reject it.
                </p>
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
    </div>
  )
}
