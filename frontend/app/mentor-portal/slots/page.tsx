"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { Calendar, Clock, User, Plus, Edit } from "lucide-react"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000"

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

export default function MentorSlotsPage() {
  const { user, isAuthenticated } = useAuth()
  const [slots, setSlots] = useState<Slot[]>([])
  const [loading, setLoading] = useState(true)
  const [slotDialogOpen, setSlotDialogOpen] = useState(false)
  const [editingSlot, setEditingSlot] = useState<Slot | null>(null)
  const [slotData, setSlotData] = useState({
    date: "",
    startTime: "",
    endTime: "",
    duration: "60",
  })

  useEffect(() => {
    if (isAuthenticated && user) {
      fetchSlots()
    }
  }, [isAuthenticated, user])

  const fetchSlots = async () => {
    try {
      const token = localStorage.getItem("access_token")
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
      toast.error("Failed to load slots")
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSlot = async () => {
    if (!slotData.date || !slotData.startTime || !slotData.endTime) {
      toast.error("Please fill in all fields")
      return
    }

    try {
      const token = localStorage.getItem("access_token")
      if (!token) return

      const response = await fetch(`${API_BASE_URL}/api/mentor-slots/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          date: slotData.date,
          startTime: slotData.startTime,
          endTime: slotData.endTime,
          duration: parseInt(slotData.duration),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to create slot")
      }

      toast.success("Slot created successfully!")
      setSlotDialogOpen(false)
      setSlotData({ date: "", startTime: "", endTime: "", duration: "60" })
      fetchSlots()
    } catch (error: any) {
      console.error("Error creating slot:", error)
      toast.error(error.message || "Failed to create slot")
    }
  }

  // Group slots by date
  const slotsByDate = slots.reduce((acc, slot) => {
    const dateKey = new Date(slot.date).toLocaleDateString()
    if (!acc[dateKey]) {
      acc[dateKey] = []
    }
    acc[dateKey].push(slot)
    return acc
  }, {} as Record<string, Slot[]>)

  const availableSlots = slots.filter((s) => s.isAvailable)
  const bookedSlots = slots.filter((s) => !s.isAvailable)

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">My Slots</h1>
          <p className="text-muted-foreground">Manage your available time slots for mentorship</p>
        </div>
        <Dialog open={slotDialogOpen} onOpenChange={setSlotDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => {
              setEditingSlot(null)
              setSlotData({ date: "", startTime: "", endTime: "", duration: "60" })
            }}>
              <Plus className="w-4 h-4 mr-2" />
              Create Slot
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingSlot ? "Edit Slot" : "Create Available Slot"}</DialogTitle>
              <DialogDescription>Add a time slot when you're available for mentorship</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="date">Date *</Label>
                <Input
                  id="date"
                  type="date"
                  value={slotData.date}
                  onChange={(e) => setSlotData({ ...slotData, date: e.target.value })}
                  min={new Date().toISOString().split("T")[0]}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="startTime">Start Time *</Label>
                <Input
                  id="startTime"
                  type="time"
                  value={slotData.startTime}
                  onChange={(e) => setSlotData({ ...slotData, startTime: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endTime">End Time *</Label>
                <Input
                  id="endTime"
                  type="time"
                  value={slotData.endTime}
                  onChange={(e) => setSlotData({ ...slotData, endTime: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (minutes)</Label>
                <Input
                  id="duration"
                  type="number"
                  value={slotData.duration}
                  onChange={(e) => setSlotData({ ...slotData, duration: e.target.value })}
                  min="15"
                  step="15"
                />
              </div>
              <div className="flex gap-2 pt-4">
                <Button onClick={handleCreateSlot} className="flex-1">
                  {editingSlot ? "Update Slot" : "Create Slot"}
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
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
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

      {loading ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading slots...</p>
        </div>
      ) : Object.keys(slotsByDate).length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No slots created yet. Create your first available slot!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(slotsByDate)
            .sort(([dateA], [dateB]) => new Date(dateA).getTime() - new Date(dateB).getTime())
            .map(([date, dateSlots]) => (
              <div key={date}>
                <h2 className="text-xl font-bold mb-4">{date}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {dateSlots.map((slot) => (
                    <Card key={slot._id}>
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <CardTitle className="text-lg">
                            {slot.startTime} - {slot.endTime}
                          </CardTitle>
                          {slot.isAvailable ? (
                            <Badge variant="outline">Available</Badge>
                          ) : (
                            <Badge className="bg-blue-500">Booked</Badge>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-sm">
                            <Clock className="w-4 h-4 text-muted-foreground" />
                            <span>{slot.duration} minutes</span>
                          </div>
                          {!slot.isAvailable && slot.bookedBy && (
                            <div className="flex items-center gap-2 text-sm">
                              <User className="w-4 h-4 text-muted-foreground" />
                              <span>Booked by: {slot.bookedBy.username}</span>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  )
}

