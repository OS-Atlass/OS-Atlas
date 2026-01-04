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
    <div className="container mx-auto p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white mb-3 tracking-tight">Find a Mentor</h1>
          <p className="text-lg text-zinc-400">
            Browse available mentors and book a mentoring session
          </p>
        </div>
        <Link href="/dashboard/sessions">
          <Button variant="outline" className="bg-zinc-900/60 border-zinc-800 text-white hover:bg-zinc-800 hover:text-white">
            <BookOpen className="h-4 w-4 mr-2" />
            My Sessions
          </Button>
        </Link>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-zinc-500" />
        <Input
          placeholder="Search mentors by name or email..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 bg-zinc-900/60 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-purple-500/30 h-12 text-base"
        />
      </div>

      {filteredMentors.length === 0 ? (
        <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-12 text-center">
          <p className="text-zinc-400 text-lg mb-2">
            {searchQuery
              ? "No mentors found matching your search"
              : "No mentors with available slots at the moment"}
          </p>
          {!searchQuery && (
            <p className="text-sm text-zinc-500">
              Check back later or encourage mentors to create available slots!
            </p>
          )}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredMentors.map(([mentorId, { mentor, slots: mentorSlots }]) => (
            <div key={mentorId} className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6 hover:border-purple-500/30 transition-all duration-300 hover:shadow-[0_0_30px_rgba(168,85,247,0.1)] group">
              <div className="flex items-center gap-4 mb-6">
                <Avatar className="h-12 w-12 border-2 border-zinc-800">
                  <AvatarImage src={mentor?.avatar} alt={mentor?.username} />
                  <AvatarFallback className="bg-zinc-800 text-zinc-400">
                    {mentor?.username?.charAt(0).toUpperCase() || "M"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-bold text-white truncate">
                    {mentor?.username || "Mentor"}
                  </h3>
                  <p className="text-sm text-zinc-400 truncate">
                    {mentor?.email}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex items-center gap-2 text-sm text-purple-400 font-medium mb-3">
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
                      className="flex items-center justify-between p-3 border border-zinc-800 rounded-xl bg-zinc-900/40 hover:bg-zinc-800/60 transition-colors group/slot"
                    >
                      <div className="flex-1">
                        <div className="font-medium text-sm text-zinc-200">
                          {new Date(slot.startTime).toLocaleDateString()}
                        </div>
                        <div className="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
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
                        className="bg-zinc-800 text-white hover:bg-purple-600 hover:text-white border border-zinc-700 hover:border-purple-500 transition-all"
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
                    <p className="text-xs text-zinc-500 text-center pt-1">
                      +{mentorSlots.length - 3} more slot
                      {mentorSlots.length - 3 !== 1 ? "s" : ""}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Booking Dialog */}
      <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
        <DialogContent className="bg-zinc-950 border-zinc-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Book This Slot</DialogTitle>
            <DialogDescription className="text-zinc-400">
              Confirm your booking for this mentoring session
            </DialogDescription>
          </DialogHeader>
          {selectedSlot && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 bg-zinc-900/60 border border-zinc-800 rounded-xl">
                <Avatar className="border border-zinc-700">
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
                  <div className="font-bold text-white">
                    {typeof selectedSlot.mentorId === "object"
                      ? selectedSlot.mentorId.username
                      : "Mentor"}
                  </div>
                  <div className="text-sm text-zinc-400">
                    {typeof selectedSlot.mentorId === "object"
                      ? selectedSlot.mentorId.email
                      : ""}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-purple-400" />
                  <span className="text-sm text-zinc-300">
                    {new Date(selectedSlot.startTime).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-purple-400" />
                  <span className="text-sm text-zinc-300">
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

              <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <p className="text-sm text-blue-300">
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
              className="border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white"
            >
              Cancel
            </Button>
            <Button onClick={handleBookSlot} disabled={bookingProcessing} className="bg-purple-600 hover:bg-purple-700 text-white">
              {bookingProcessing ? "Booking..." : "Confirm Booking"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
