"use client"

import { useEffect, useState } from "react"
import { getToken } from "@/lib/auth"
import { getMentorSlots, createSlot, deleteSlot, type Slot } from "@/lib/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { Calendar, Plus, Trash2, Clock, User } from "lucide-react"
import { acceptSession, rejectSession, rescheduleSession, cancelSession } from "@/lib/api"

export default function MentorSlotsPage() {
  const [slots, setSlots] = useState<Slot[]>([])
  const [loading, setLoading] = useState(true)
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [startTime, setStartTime] = useState("")
  const [endTime, setEndTime] = useState("")
  const [processing, setProcessing] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null)
  const [actionDialog, setActionDialog] = useState<
    "accept" | "reject" | "reschedule" | "cancel" | null
  >(null)
  const [meetingLink, setMeetingLink] = useState("")
  const [reason, setReason] = useState("")
  const [newStartTime, setNewStartTime] = useState("")
  const [newEndTime, setNewEndTime] = useState("")

  useEffect(() => {
    fetchSlots()
  }, [])

  const fetchSlots = async () => {
    const token = getToken()
    if (!token) return

    try {
      const response = await getMentorSlots(token)
      setSlots(response.slots)
    } catch (error: any) {
      toast.error(error.message || "Failed to fetch slots")
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSlot = async () => {
    if (!startTime || !endTime) {
      toast.error("Please provide both start and end times")
      return
    }

    const token = getToken()
    if (!token) return

    setProcessing(true)
    try {
      await createSlot(token, {
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
      })
      toast.success("Slot created successfully")
      setCreateDialogOpen(false)
      setStartTime("")
      setEndTime("")
      fetchSlots()
    } catch (error: any) {
      // Show detailed error message for overlap conflicts
      if (error.message?.includes("overlaps") || error.message?.includes("409")) {
        const errorData = (error as any).response?.data || {};
        if (errorData.message) {
          toast.error(errorData.message, { duration: 6000 })
        } else {
          toast.error("This time slot overlaps with an existing slot. Please choose a different time.", { duration: 6000 })
        }
      } else {
        toast.error(error.message || "Failed to create slot")
      }
    } finally {
      setProcessing(false)
    }
  }

  const handleDeleteSlot = async (slotId: string) => {
    const token = getToken()
    if (!token) return

    if (!confirm("Are you sure you want to delete this slot?")) return

    try {
      await deleteSlot(token, slotId)
      toast.success("Slot deleted successfully")
      fetchSlots()
    } catch (error: any) {
      toast.error(error.message || "Failed to delete slot")
    }
  }

  const handleSlotAction = async (slot: Slot, action: string) => {
    if (!slot.sessionId) return

    const token = getToken()
    if (!token) return

    setProcessing(true)
    try {
      if (action === "accept") {
        await acceptSession(token, slot.sessionId as string, meetingLink || undefined)
        toast.success("Session accepted")
      } else if (action === "reject") {
        await rejectSession(token, slot.sessionId as string, reason || undefined)
        toast.success("Session rejected")
      } else if (action === "reschedule") {
        await rescheduleSession(token, slot.sessionId as string, {
          newStartTime,
          newEndTime,
          meetingLink: meetingLink || undefined,
        })
        toast.success("Session rescheduled")
      } else if (action === "cancel") {
        await cancelSession(token, slot.sessionId as string, reason || undefined)
        toast.success("Session cancelled")
      }
      setActionDialog(null)
      setSelectedSlot(null)
      setMeetingLink("")
      setReason("")
      setNewStartTime("")
      setNewEndTime("")
      fetchSlots()
    } catch (error: any) {
      toast.error(error.message || `Failed to ${action} session`)
    } finally {
      setProcessing(false)
    }
  }

  const groupedSlots = slots.reduce((acc, slot) => {
    const date = new Date(slot.startTime).toLocaleDateString()
    if (!acc[date]) acc[date] = []
    acc[date].push(slot)
    return acc
  }, {} as Record<string, Slot[]>)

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
          <h1 className="text-3xl font-bold mb-2">Time Slots</h1>
          <p className="text-muted-foreground">Manage your available time slots</p>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Slot
        </Button>
      </div>

      {Object.keys(groupedSlots).length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">No slots created yet</p>
            <Button onClick={() => setCreateDialogOpen(true)}>Create Your First Slot</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedSlots)
            .sort((a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime())
            .map(([date, dateSlots]) => (
              <Card key={date}>
                <CardHeader>
                  <CardTitle>{date}</CardTitle>
                  <CardDescription>
                    {dateSlots.length} slot{dateSlots.length !== 1 ? "s" : ""}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {dateSlots.map((slot) => (
                      <div
                        key={slot._id}
                        className="flex items-center justify-between p-4 border rounded-lg"
                      >
                        <div className="flex items-center gap-4">
                          <Clock className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <div className="font-medium">
                              {new Date(slot.startTime).toLocaleTimeString()} -{" "}
                              {new Date(slot.endTime).toLocaleTimeString()}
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
                        </div>
                        <div className="flex items-center gap-3">
                          {slot.isBooked ? (
                            <>
                              <Badge className="bg-yellow-100 text-yellow-800">
                                Booked
                              </Badge>
                              {typeof slot.sessionId === "object" && slot.sessionId && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedSlot(slot)
                                    setActionDialog("accept")
                                  }}
                                >
                                  Manage
                                </Button>
                              )}
                            </>
                          ) : (
                            <>
                              <Badge className="bg-green-100 text-green-800">
                                Available
                              </Badge>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => handleDeleteSlot(slot._id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
        </div>
      )}

      {/* Create Slot Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Slot</DialogTitle>
            <DialogDescription>
              Add a new time slot when you're available for mentoring.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="startTime">Start Time</Label>
              <Input
                id="startTime"
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="endTime">End Time</Label>
              <Input
                id="endTime"
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateSlot} disabled={processing}>
              {processing ? "Creating..." : "Create Slot"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

