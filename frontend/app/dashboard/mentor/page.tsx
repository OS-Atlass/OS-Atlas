"use client"

import { useEffect, useState, useCallback } from "react"
import { useAuth } from "@/contexts/AuthContext"
import {
  fetchMentorProfile,
  fetchMentorEarnings,
  addMentorService,
  updateMentorService,
  deleteMentorService,
  type Mentor,
  type MentorService,
  type MentorEarnings,
} from "@/lib/api"
import { RazorpayCheckout } from "@/components/RazorpayCheckout"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Check, X, Plus, Edit, Trash2, Loader2 } from "lucide-react"
import { toast } from "sonner"

export default function MentorDashboardPage() {
  const { token, refreshUser } = useAuth()
  const [mentor, setMentor] = useState<Mentor | null>(null)
  const [earnings, setEarnings] = useState<MentorEarnings | null>(null)
  const [loading, setLoading] = useState(true)
  const [serviceDialogOpen, setServiceDialogOpen] = useState(false)
  const [editingService, setEditingService] = useState<MentorService | null>(
    null
  )
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    description: "",
    duration: "",
  })

  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      const [mentorData, earningsData] = await Promise.all([
        fetchMentorProfile(token!),
        fetchMentorEarnings(token!),
      ])
      setMentor(mentorData)
      setEarnings(earningsData)
    } catch (error: unknown) {
      console.error("Failed to load mentor data:", error)
      toast.error(
        error instanceof Error ? error.message : "Failed to load mentor data"
      )
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    if (token) {
      loadData()
    }
  }, [token, loadData])

  const isListingActive = () => {
    if (!mentor?.listingPaidTill) return false
    return new Date(mentor.listingPaidTill) > new Date()
  }

  const handleListingPaymentSuccess = async () => {
    toast.success("Listing fee paid successfully!")
    await refreshUser()
    await loadData()
  }

  const handleAddService = async () => {
    try {
      if (!formData.name || !formData.price) {
        toast.error("Name and price are required")
        return
      }

      if (editingService) {
        await updateMentorService(token!, editingService._id, {
          name: formData.name,
          price: parseFloat(formData.price),
          description: formData.description || undefined,
          duration: formData.duration ? parseInt(formData.duration) : undefined,
        })
        toast.success("Service updated successfully")
      } else {
        await addMentorService(token!, {
          name: formData.name,
          price: parseFloat(formData.price),
          description: formData.description || undefined,
          duration: formData.duration ? parseInt(formData.duration) : undefined,
        })
        toast.success("Service added successfully")
      }

      setServiceDialogOpen(false)
      setEditingService(null)
      setFormData({ name: "", price: "", description: "", duration: "" })
      await loadData()
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save service"
      )
    }
  }

  const handleEditService = (service: MentorService) => {
    setEditingService(service)
    setFormData({
      name: service.name,
      price: (service.price / 100).toString(),
      description: service.description || "",
      duration: service.duration?.toString() || "",
    })
    setServiceDialogOpen(true)
  }

  const handleDeleteService = async (serviceId: string) => {
    if (!confirm("Are you sure you want to delete this service?")) return

    try {
      await deleteMentorService(token!, serviceId)
      toast.success("Service deleted successfully")
      await loadData()
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete service"
      )
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!mentor) {
    return (
      <div className="container mx-auto py-8 px-4 max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle>Become a Mentor</CardTitle>
            <CardDescription>
              Pay ₹999/year to activate your mentor listing
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RazorpayCheckout
              amount={999}
              type="mentor_listing"
              onSuccess={handleListingPaymentSuccess}
              onError={(error) => toast.error(error)}
              buttonText="Pay Listing Fee"
              className="w-full"
            />
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <h1 className="text-3xl font-bold mb-8">Mentor Dashboard</h1>

      {/* Listing Status */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Listing Status</CardTitle>
        </CardHeader>
        <CardContent>
          {isListingActive() ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant="default" className="bg-green-500">
                  <Check className="h-3 w-3 mr-1" />
                  Active
                </Badge>
                <span className="text-sm text-muted-foreground">
                  Expires on:{" "}
                  {mentor.listingPaidTill
                    ? new Date(mentor.listingPaidTill).toLocaleDateString()
                    : "N/A"}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant="destructive">
                  <X className="h-3 w-3 mr-1" />
                  Expired
                </Badge>
              </div>
              <RazorpayCheckout
                amount={999}
                type="mentor_listing"
                onSuccess={handleListingPaymentSuccess}
                onError={(error) => toast.error(error)}
                buttonText="Renew Listing"
                className="w-full"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Earnings */}
      {earnings && (
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Earnings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Total Earnings</p>
                <p className="text-2xl font-bold">₹{earnings.totalEarnings}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Pending Payouts</p>
                <p className="text-2xl font-bold">₹{earnings.pendingPayouts}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Services */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Your Services</CardTitle>
              <CardDescription>
                Manage your mentor services and pricing
              </CardDescription>
            </div>
            <Dialog
              open={serviceDialogOpen}
              onOpenChange={(open) => {
                setServiceDialogOpen(open)
                if (!open) {
                  setEditingService(null)
                  setFormData({
                    name: "",
                    price: "",
                    description: "",
                    duration: "",
                  })
                }
              }}
            >
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Service
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {editingService ? "Edit Service" : "Add New Service"}
                  </DialogTitle>
                  <DialogDescription>
                    Add a service that students can book
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="name">Service Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder="e.g., 1-on-1 Mentoring Session"
                    />
                  </div>
                  <div>
                    <Label htmlFor="price">Price (₹) *</Label>
                    <Input
                      id="price"
                      type="number"
                      value={formData.price}
                      onChange={(e) =>
                        setFormData({ ...formData, price: e.target.value })
                      }
                      placeholder="500"
                    />
                  </div>
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          description: e.target.value,
                        })
                      }
                      placeholder="Describe what students will get..."
                    />
                  </div>
                  <div>
                    <Label htmlFor="duration">Duration (minutes)</Label>
                    <Input
                      id="duration"
                      type="number"
                      value={formData.duration}
                      onChange={(e) =>
                        setFormData({ ...formData, duration: e.target.value })
                      }
                      placeholder="60"
                    />
                  </div>
                  <Button onClick={handleAddService} className="w-full">
                    {editingService ? "Update Service" : "Add Service"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {mentor.services.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No services added yet. Add your first service to get started.
            </p>
          ) : (
            <div className="space-y-4">
              {mentor.services.map((service) => (
                <div
                  key={service._id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">{service.name}</h3>
                      {!service.isActive && (
                        <Badge variant="secondary">Inactive</Badge>
                      )}
                    </div>
                    {service.description && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {service.description}
                      </p>
                    )}
                    <div className="flex items-center gap-4 mt-2">
                      <span className="text-sm font-medium">
                        ₹{service.price / 100}
                      </span>
                      {service.duration && (
                        <span className="text-sm text-muted-foreground">
                          {service.duration} minutes
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditService(service)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteService(service._id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
