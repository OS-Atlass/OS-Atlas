"use client"

import { useState, useEffect, useCallback } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import {
  CreditCard as CreditCardIcon,
  Plus,
  Trash2,
  Star,
  StarOff,
  Edit,
  Shield,
} from "lucide-react"

interface CreditCard {
  _id: string
  cardholderName: string
  cardType: "visa" | "mastercard" | "amex" | "discover" | "other"
  last4Digits: string
  expiryMonth: number
  expiryYear: number
  isDefault: boolean
  createdAt: string
  updatedAt: string
}

export function CreditCardManager() {
  const { token } = useAuth()
  const [cards, setCards] = useState<CreditCard[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [editingCard, setEditingCard] = useState<CreditCard | null>(null)

  // Form state for adding/editing cards
  const [formData, setFormData] = useState({
    cardholderName: "",
    cardNumber: "",
    expiryMonth: "",
    expiryYear: "",
    isDefault: false,
  })

  // Fetch credit cards
  const fetchCards = useCallback(async () => {
    if (!token) return

    try {
      console.log("🔄 Fetching credit cards...")
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "https://os-atlas-backend-689708011722.us-central1.run.app"}/api/credit-cards`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      )

      if (response.ok) {
        const data = await response.json()
        console.log("✅ Credit cards received:", data.cards)
        setCards(data.cards || [])
      } else {
        console.log("⚠️ Failed to fetch credit cards")
        toast.error("Failed to load credit cards")
      }
    } catch (error) {
      console.error("❌ Error fetching credit cards:", error)
      toast.error("Failed to load credit cards")
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    if (token) {
      fetchCards()
    }
  }, [token, fetchCards])

  // Debug modal state
  useEffect(() => {
    console.log("🔄 Add dialog state changed:", showAddDialog)
  }, [showAddDialog])

  // Reset form
  const resetForm = () => {
    setFormData({
      cardholderName: "",
      cardNumber: "",
      expiryMonth: "",
      expiryYear: "",
      isDefault: false,
    })
    setEditingCard(null)
  }

  // Handle add card
  const handleAddCard = async () => {
    if (!token) return

    setSaving(true)
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "https://os-atlas-backend-689708011722.us-central1.run.app"}/api/credit-cards`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        }
      )

      if (response.ok) {
        await response.json()
        console.log("✅ Credit card added successfully")
        toast.success("Credit card added successfully")
        setShowAddDialog(false)
        resetForm()
        await fetchCards()
      } else {
        const errorData = await response.json()
        toast.error(errorData.message || "Failed to add credit card")
      }
    } catch (error) {
      console.error("Error adding credit card:", error)
      toast.error("Failed to add credit card")
    } finally {
      setSaving(false)
    }
  }

  // Handle edit card
  const handleEditCard = async () => {
    if (!token || !editingCard) return

    setSaving(true)
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "https://os-atlas-backend-689708011722.us-central1.run.app"}/api/credit-cards/${editingCard._id}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            cardholderName: formData.cardholderName,
            expiryMonth: formData.expiryMonth,
            expiryYear: formData.expiryYear,
          }),
        }
      )

      if (response.ok) {
        toast.success("Credit card updated successfully")
        resetForm()
        await fetchCards()
      } else {
        const errorData = await response.json()
        toast.error(errorData.message || "Failed to update credit card")
      }
    } catch (error) {
      console.error("Error updating credit card:", error)
      toast.error("Failed to update credit card")
    } finally {
      setSaving(false)
    }
  }

  // Handle delete card
  const handleDeleteCard = async (cardId: string) => {
    if (!token) return

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "https://os-atlas-backend-689708011722.us-central1.run.app"}/api/credit-cards/${cardId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      )

      if (response.ok) {
        toast.success("Credit card deleted successfully")
        await fetchCards()
      } else {
        const errorData = await response.json()
        toast.error(errorData.message || "Failed to delete credit card")
      }
    } catch (error) {
      console.error("Error deleting credit card:", error)
      toast.error("Failed to delete credit card")
    }
  }

  // Handle set default card
  const handleSetDefault = async (cardId: string) => {
    if (!token) return

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "https://os-atlas-backend-689708011722.us-central1.run.app"}/api/credit-cards/${cardId}/set-default`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      )

      if (response.ok) {
        toast.success("Default card updated successfully")
        await fetchCards()
      } else {
        const errorData = await response.json()
        toast.error(errorData.message || "Failed to set default card")
      }
    } catch (error) {
      console.error("Error setting default card:", error)
      toast.error("Failed to set default card")
    }
  }

  // Start editing a card
  const startEdit = (card: CreditCard) => {
    setEditingCard(card)
    setFormData({
      cardholderName: card.cardholderName,
      cardNumber: "", // Don't populate card number for security
      expiryMonth: card.expiryMonth.toString(),
      expiryYear: card.expiryYear.toString(),
      isDefault: card.isDefault,
    })
  }

  // Get card type display name
  const getCardTypeName = (type: string) => {
    switch (type) {
      case "visa":
        return "Visa"
      case "mastercard":
        return "Mastercard"
      case "amex":
        return "American Express"
      case "discover":
        return "Discover"
      default:
        return "Credit Card"
    }
  }

  // Get card type color
  const getCardTypeColor = (type: string) => {
    switch (type) {
      case "visa":
        return "bg-blue-600"
      case "mastercard":
        return "bg-red-600"
      case "amex":
        return "bg-green-600"
      case "discover":
        return "bg-orange-600"
      default:
        return "bg-gray-600"
    }
  }

  // Generate year options
  const currentYear = new Date().getFullYear()
  const yearOptions = Array.from({ length: 20 }, (_, i) => currentYear + i)

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="animate-pulse space-y-4">
          <div className="h-32 bg-muted rounded"></div>
          <div className="h-32 bg-muted rounded"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Payment Methods</h3>
          <p className="text-sm text-muted-foreground">
            Manage your saved credit cards
          </p>
        </div>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button
              onClick={() => {
                console.log("🔄 Add Card button clicked")
                resetForm()
                setShowAddDialog(true)
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Card
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto z-50">
            <DialogHeader>
              <DialogTitle>Add Credit Card</DialogTitle>
              <DialogDescription>
                Add a new credit card to your account
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="cardholderName">Cardholder Name</Label>
                <Input
                  id="cardholderName"
                  value={formData.cardholderName}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      cardholderName: e.target.value,
                    }))
                  }
                  placeholder="John Doe"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="cardNumber">Card Number</Label>
                <Input
                  id="cardNumber"
                  value={formData.cardNumber}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      cardNumber: e.target.value,
                    }))
                  }
                  placeholder="1234 5678 9012 3456"
                  maxLength={19}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="expiryMonth">Expiry Month</Label>
                  <Select
                    value={formData.expiryMonth}
                    onValueChange={(value) =>
                      setFormData((prev) => ({ ...prev, expiryMonth: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Month" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 12 }, (_, i) => i + 1).map(
                        (month) => (
                          <SelectItem key={month} value={month.toString()}>
                            {month.toString().padStart(2, "0")}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expiryYear">Expiry Year</Label>
                  <Select
                    value={formData.expiryYear}
                    onValueChange={(value) =>
                      setFormData((prev) => ({ ...prev, expiryYear: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Year" />
                    </SelectTrigger>
                    <SelectContent>
                      {yearOptions.map((year) => (
                        <SelectItem key={year} value={year.toString()}>
                          {year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isDefault"
                  checked={formData.isDefault}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      isDefault: e.target.checked,
                    }))
                  }
                  className="rounded"
                />
                <Label htmlFor="isDefault">Set as default card</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddCard} disabled={saving}>
                {saving ? "Adding..." : "Add Card"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Security Notice */}
      <div className="p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
        <div className="flex items-start gap-2">
          <Shield className="h-4 w-4 text-blue-600 mt-0.5" />
          <div>
            <p className="text-sm text-blue-900 dark:text-blue-100">
              <strong>Secure Storage:</strong> Your credit card information is
              encrypted and stored securely. We never store your full card
              number.
            </p>
          </div>
        </div>
      </div>

      {/* Credit Cards List */}
      {cards.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CreditCardIcon className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              No credit cards saved
            </h3>
            <p className="text-muted-foreground text-center mb-4">
              Add a credit card to make payments easier
            </p>
            <Button
              onClick={() => {
                console.log("🔄 Add Your First Card button clicked")
                resetForm()
                setShowAddDialog(true)
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Card
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {cards.map((card) => (
            <Card
              key={card._id}
              className={card.isDefault ? "ring-2 ring-primary" : ""}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div
                      className={`w-12 h-8 rounded ${getCardTypeColor(card.cardType)} flex items-center justify-center`}
                    >
                      <CreditCardIcon className="h-4 w-4 text-white" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold">
                          {getCardTypeName(card.cardType)} ••••{" "}
                          {card.last4Digits}
                        </h4>
                        {card.isDefault && (
                          <Badge variant="default" className="text-xs">
                            <Star className="h-3 w-3 mr-1" />
                            Default
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {card.cardholderName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Expires {card.expiryMonth.toString().padStart(2, "0")}/
                        {card.expiryYear}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    {!card.isDefault && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSetDefault(card._id)}
                      >
                        <StarOff className="h-4 w-4 mr-1" />
                        Set Default
                      </Button>
                    )}

                    <Dialog>
                      <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => startEdit(card)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                          <DialogTitle>Edit Credit Card</DialogTitle>
                          <DialogDescription>
                            Update your credit card information
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="editCardholderName">
                              Cardholder Name
                            </Label>
                            <Input
                              id="editCardholderName"
                              value={formData.cardholderName}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  cardholderName: e.target.value,
                                }))
                              }
                              placeholder="John Doe"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="editExpiryMonth">
                                Expiry Month
                              </Label>
                              <Select
                                value={formData.expiryMonth}
                                onValueChange={(value) =>
                                  setFormData((prev) => ({
                                    ...prev,
                                    expiryMonth: value,
                                  }))
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Month" />
                                </SelectTrigger>
                                <SelectContent>
                                  {Array.from(
                                    { length: 12 },
                                    (_, i) => i + 1
                                  ).map((month) => (
                                    <SelectItem
                                      key={month}
                                      value={month.toString()}
                                    >
                                      {month.toString().padStart(2, "0")}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="space-y-2">
                              <Label htmlFor="editExpiryYear">
                                Expiry Year
                              </Label>
                              <Select
                                value={formData.expiryYear}
                                onValueChange={(value) =>
                                  setFormData((prev) => ({
                                    ...prev,
                                    expiryYear: value,
                                  }))
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Year" />
                                </SelectTrigger>
                                <SelectContent>
                                  {yearOptions.map((year) => (
                                    <SelectItem
                                      key={year}
                                      value={year.toString()}
                                    >
                                      {year}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => resetForm()}>
                            Cancel
                          </Button>
                          <Button onClick={handleEditCard} disabled={saving}>
                            {saving ? "Updating..." : "Update Card"}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteCard(card._id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
