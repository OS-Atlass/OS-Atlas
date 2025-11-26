"use client"

import { useState, useEffect } from "react"
import { AdminSidebar } from "@/components/admin/AdminSidebar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Plus, Edit, Trash2, CheckCircle2, XCircle } from "lucide-react"
import {
  fetchAdminPromoCodes,
  createAdminPromoCode,
  updateAdminPromoCode,
  deleteAdminPromoCode,
  PromoCode,
} from "@/lib/api"
import { toast } from "sonner"

// Using PromoCode interface from @/lib/api

export default function PromoCodesPage() {
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([])
  const [loading, setLoading] = useState(true)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingCode, setEditingCode] = useState<PromoCode | null>(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [filterActive, setFilterActive] = useState<boolean | undefined>(
    undefined
  )

  // Form state
  const [formData, setFormData] = useState({
    code: "",
    description: "",
    discountType: "percentage" as "percentage" | "fixed",
    discountValue: "",
    minAmount: "",
    maxDiscount: "",
    validFrom: "",
    validUntil: "",
    usageLimit: "",
    applicableTo: {
      subscription: true,
      mentor_listing: true,
      service: true,
    },
  })

  const getAdminToken = () => {
    return localStorage.getItem("admin_token") || ""
  }

  const loadPromoCodes = async () => {
    try {
      setLoading(true)
      const token = getAdminToken()
      const response = await fetchAdminPromoCodes(token, {
        page,
        limit: 50,
        isActive: filterActive,
      })
      setPromoCodes(response.promoCodes)
      setTotalPages(response.pagination.pages)
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load promo codes"
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPromoCodes()
  }, [page, filterActive])

  const handleCreate = async () => {
    try {
      if (!formData.code || !formData.validUntil) {
        toast.error("Code and valid until date are required")
        return
      }

      const token = getAdminToken()
      const data: {
        code: string
        type: "percentage" | "flat"
        value: number
        maxUses?: number
        expiresAt?: Date
        isActive?: boolean
      } = {
        code: formData.code,
        type: formData.discountType === "percentage" ? "percentage" : "flat",
        value: parseFloat(formData.discountValue),
        expiresAt: new Date(formData.validUntil),
        isActive: true,
      }

      if (formData.usageLimit) data.maxUses = parseInt(formData.usageLimit)

      await createAdminPromoCode(token, data)
      toast.success("Promo code created successfully")
      setIsCreateDialogOpen(false)
      resetForm()
      loadPromoCodes()
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create promo code"
      )
    }
  }

  const handleUpdate = async () => {
    if (!editingCode) return

    try {
      const token = getAdminToken()
      const data: Partial<{
        description: string
        discountValue: number
        minAmount: number
        maxDiscount: number
        usageLimit: number
        validFrom: string
        validUntil: string
        applicableTo: {
          subscription: boolean
          mentor_listing: boolean
          service: boolean
        }
        isActive: boolean
      }> = {}

      if (formData.description !== undefined)
        data.description = formData.description
      if (formData.discountValue)
        data.discountValue =
          formData.discountType === "percentage"
            ? parseFloat(formData.discountValue)
            : parseFloat(formData.discountValue)
      if (formData.minAmount) data.minAmount = parseFloat(formData.minAmount)
      if (formData.maxDiscount)
        data.maxDiscount = parseFloat(formData.maxDiscount)
      if (formData.validFrom) data.validFrom = formData.validFrom
      if (formData.validUntil) data.validUntil = formData.validUntil
      if (formData.usageLimit) data.usageLimit = parseInt(formData.usageLimit)
      if (formData.applicableTo) data.applicableTo = formData.applicableTo

      await updateAdminPromoCode(token, editingCode._id, data)
      toast.success("Promo code updated successfully")
      setEditingCode(null)
      resetForm()
      loadPromoCodes()
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update promo code"
      )
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this promo code?")) return

    try {
      const token = getAdminToken()
      await deleteAdminPromoCode(token, id)
      toast.success("Promo code deleted successfully")
      loadPromoCodes()
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete promo code"
      )
    }
  }

  const handleToggleActive = async (code: PromoCode) => {
    try {
      const token = getAdminToken()
      await updateAdminPromoCode(token, code._id, { isActive: !code.isActive })
      toast.success(
        `Promo code ${!code.isActive ? "activated" : "deactivated"}`
      )
      loadPromoCodes()
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update promo code"
      )
    }
  }

  const resetForm = () => {
    setFormData({
      code: "",
      description: "",
      discountType: "percentage",
      discountValue: "",
      minAmount: "",
      maxDiscount: "",
      validFrom: "",
      validUntil: "",
      usageLimit: "",
      applicableTo: {
        subscription: true,
        mentor_listing: true,
        service: true,
      },
    })
  }

  const openEditDialog = (code: PromoCode) => {
    setEditingCode(code)
    setFormData({
      code: code.code,
      description: code.description || "",
      discountType: code.discountType,
      discountValue:
        code.discountType === "percentage"
          ? code.discountValue.toString()
          : (code.discountValue / 100).toString(),
      minAmount: code.minAmount ? (code.minAmount / 100).toString() : "",
      maxDiscount: code.maxDiscount ? (code.maxDiscount / 100).toString() : "",
      validFrom: code.validFrom
        ? new Date(code.validFrom).toISOString().split("T")[0]
        : "",
      validUntil: new Date(code.validUntil).toISOString().split("T")[0],
      usageLimit: code.usageLimit?.toString() || "",
      applicableTo: {
        subscription: code.applicableTo?.subscription ?? true,
        mentor_listing: code.applicableTo?.mentor_listing ?? true,
        service: code.applicableTo?.service ?? true,
      },
    })
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const formatAmount = (amount: number, isPaise: boolean = false) => {
    const value = isPaise ? amount / 100 : amount
    return `₹${value.toFixed(2)}`
  }

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-[#0a0a0a] via-[#1a1528] to-[#0a0a0a]">
      <AdminSidebar />
      <div className="flex-1 ml-64 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">
                Promo Codes
              </h1>
              <p className="text-white/60">Create and manage discount codes</p>
            </div>
            <div className="flex gap-4">
              <Select
                value={
                  filterActive === undefined
                    ? "all"
                    : filterActive
                      ? "active"
                      : "inactive"
                }
                onValueChange={(value) => {
                  setFilterActive(
                    value === "all"
                      ? undefined
                      : value === "active"
                        ? true
                        : false
                  )
                  setPage(1)
                }}
              >
                <SelectTrigger className="w-40 bg-white/5 border-white/10 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Codes</SelectItem>
                  <SelectItem value="active">Active Only</SelectItem>
                  <SelectItem value="inactive">Inactive Only</SelectItem>
                </SelectContent>
              </Select>
              <Dialog
                open={isCreateDialogOpen}
                onOpenChange={setIsCreateDialogOpen}
              >
                <DialogTrigger asChild>
                  <Button className="bg-gradient-to-r from-[#b026ff] to-[#26efff] hover:opacity-90">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Promo Code
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-[#1a1528] border-white/10 text-white max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Create Promo Code</DialogTitle>
                    <DialogDescription className="text-white/60">
                      Create a new discount code for your users
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label>Code *</Label>
                      <Input
                        value={formData.code}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            code: e.target.value.toUpperCase(),
                          })
                        }
                        placeholder="SAVE20"
                        className="bg-white/5 border-white/10"
                      />
                    </div>
                    <div>
                      <Label>Description</Label>
                      <Textarea
                        value={formData.description}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            description: e.target.value,
                          })
                        }
                        placeholder="20% off on all subscriptions"
                        className="bg-white/5 border-white/10"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Discount Type *</Label>
                        <Select
                          value={formData.discountType}
                          onValueChange={(value: "percentage" | "fixed") =>
                            setFormData({ ...formData, discountType: value })
                          }
                        >
                          <SelectTrigger className="bg-white/5 border-white/10">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="percentage">
                              Percentage
                            </SelectItem>
                            <SelectItem value="fixed">Fixed Amount</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Discount Value *</Label>
                        <Input
                          type="number"
                          value={formData.discountValue}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              discountValue: e.target.value,
                            })
                          }
                          placeholder={
                            formData.discountType === "percentage"
                              ? "20"
                              : "100"
                          }
                          className="bg-white/5 border-white/10"
                        />
                        <p className="text-xs text-white/40 mt-1">
                          {formData.discountType === "percentage"
                            ? "Percentage (0-100)"
                            : "Amount in ₹"}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Minimum Amount (₹)</Label>
                        <Input
                          type="number"
                          value={formData.minAmount}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              minAmount: e.target.value,
                            })
                          }
                          placeholder="500"
                          className="bg-white/5 border-white/10"
                        />
                      </div>
                      {formData.discountType === "percentage" && (
                        <div>
                          <Label>Max Discount (₹)</Label>
                          <Input
                            type="number"
                            value={formData.maxDiscount}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                maxDiscount: e.target.value,
                              })
                            }
                            placeholder="500"
                            className="bg-white/5 border-white/10"
                          />
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Valid From</Label>
                        <Input
                          type="date"
                          value={formData.validFrom}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              validFrom: e.target.value,
                            })
                          }
                          className="bg-white/5 border-white/10"
                        />
                      </div>
                      <div>
                        <Label>Valid Until *</Label>
                        <Input
                          type="date"
                          value={formData.validUntil}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              validUntil: e.target.value,
                            })
                          }
                          className="bg-white/5 border-white/10"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <Label>Usage Limit</Label>
                      <Input
                        type="number"
                        value={formData.usageLimit}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            usageLimit: e.target.value,
                          })
                        }
                        placeholder="100 (leave empty for unlimited)"
                        className="bg-white/5 border-white/10"
                      />
                    </div>
                    <div>
                      <Label>Applicable To</Label>
                      <div className="space-y-2 mt-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm font-normal">
                            Subscriptions
                          </Label>
                          <Switch
                            checked={formData.applicableTo.subscription}
                            onCheckedChange={(checked) =>
                              setFormData({
                                ...formData,
                                applicableTo: {
                                  ...formData.applicableTo,
                                  subscription: checked,
                                },
                              })
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label className="text-sm font-normal">
                            Mentor Listings
                          </Label>
                          <Switch
                            checked={formData.applicableTo.mentor_listing}
                            onCheckedChange={(checked) =>
                              setFormData({
                                ...formData,
                                applicableTo: {
                                  ...formData.applicableTo,
                                  mentor_listing: checked,
                                },
                              })
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label className="text-sm font-normal">
                            Services
                          </Label>
                          <Switch
                            checked={formData.applicableTo.service}
                            onCheckedChange={(checked) =>
                              setFormData({
                                ...formData,
                                applicableTo: {
                                  ...formData.applicableTo,
                                  service: checked,
                                },
                              })
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setIsCreateDialogOpen(false)
                        resetForm()
                      }}
                      className="border-white/10"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleCreate}
                      className="bg-gradient-to-r from-[#b026ff] to-[#26efff]"
                    >
                      Create
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12 text-white/60">Loading...</div>
          ) : promoCodes.length === 0 ? (
            <div className="text-center py-12 text-white/60">
              No promo codes found
            </div>
          ) : (
            <>
              <div className="bg-white/5 rounded-lg border border-white/10 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/10">
                      <TableHead className="text-white">Code</TableHead>
                      <TableHead className="text-white">Description</TableHead>
                      <TableHead className="text-white">Discount</TableHead>
                      <TableHead className="text-white">Valid Period</TableHead>
                      <TableHead className="text-white">Usage</TableHead>
                      <TableHead className="text-white">Status</TableHead>
                      <TableHead className="text-white">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {promoCodes.map((code) => (
                      <TableRow key={code._id} className="border-white/10">
                        <TableCell className="text-white font-mono font-semibold">
                          {code.code}
                        </TableCell>
                        <TableCell className="text-white/80">
                          {code.description || "-"}
                        </TableCell>
                        <TableCell className="text-white">
                          {code.discountType === "percentage"
                            ? `${code.discountValue}%`
                            : formatAmount(code.discountValue, true)}
                          {code.minAmount && (
                            <div className="text-xs text-white/40">
                              Min: {formatAmount(code.minAmount, true)}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-white/80 text-sm">
                          <div>{formatDate(code.validFrom)}</div>
                          <div className="text-white/40">
                            to {formatDate(code.validUntil)}
                          </div>
                        </TableCell>
                        <TableCell className="text-white/80">
                          {code.usedCount}
                          {code.usageLimit ? ` / ${code.usageLimit}` : " / ∞"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={code.isActive ? "default" : "secondary"}
                            className={
                              code.isActive
                                ? "bg-green-500/20 text-green-300 border-green-500/30"
                                : "bg-gray-500/20 text-gray-300 border-gray-500/30"
                            }
                          >
                            {code.isActive ? (
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                            ) : (
                              <XCircle className="w-3 h-3 mr-1" />
                            )}
                            {code.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditDialog(code)}
                              className="text-white/60 hover:text-white"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleToggleActive(code)}
                              className="text-white/60 hover:text-white"
                            >
                              {code.isActive ? (
                                <XCircle className="w-4 h-4" />
                              ) : (
                                <CheckCircle2 className="w-4 h-4" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(code._id)}
                              className="text-red-400/60 hover:text-red-400"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {totalPages > 1 && (
                <div className="flex justify-center gap-2 mt-4">
                  <Button
                    variant="outline"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="border-white/10 text-white"
                  >
                    Previous
                  </Button>
                  <span className="flex items-center text-white/60">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="border-white/10 text-white"
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Edit Dialog */}
      {editingCode && (
        <Dialog
          open={!!editingCode}
          onOpenChange={(open) => !open && setEditingCode(null)}
        >
          <DialogContent className="bg-[#1a1528] border-white/10 text-white max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Promo Code</DialogTitle>
              <DialogDescription className="text-white/60">
                Update promo code: {editingCode.code}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="bg-white/5 border-white/10"
                />
              </div>
              <div>
                <Label>Discount Value</Label>
                <Input
                  type="number"
                  value={formData.discountValue}
                  onChange={(e) =>
                    setFormData({ ...formData, discountValue: e.target.value })
                  }
                  className="bg-white/5 border-white/10"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Minimum Amount (₹)</Label>
                  <Input
                    type="number"
                    value={formData.minAmount}
                    onChange={(e) =>
                      setFormData({ ...formData, minAmount: e.target.value })
                    }
                    className="bg-white/5 border-white/10"
                  />
                </div>
                {editingCode.discountType === "percentage" && (
                  <div>
                    <Label>Max Discount (₹)</Label>
                    <Input
                      type="number"
                      value={formData.maxDiscount}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          maxDiscount: e.target.value,
                        })
                      }
                      className="bg-white/5 border-white/10"
                    />
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Valid From</Label>
                  <Input
                    type="date"
                    value={formData.validFrom}
                    onChange={(e) =>
                      setFormData({ ...formData, validFrom: e.target.value })
                    }
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <Label>Valid Until</Label>
                  <Input
                    type="date"
                    value={formData.validUntil}
                    onChange={(e) =>
                      setFormData({ ...formData, validUntil: e.target.value })
                    }
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>
              <div>
                <Label>Usage Limit</Label>
                <Input
                  type="number"
                  value={formData.usageLimit}
                  onChange={(e) =>
                    setFormData({ ...formData, usageLimit: e.target.value })
                  }
                  className="bg-white/5 border-white/10"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setEditingCode(null)}
                className="border-white/10"
              >
                Cancel
              </Button>
              <Button
                onClick={handleUpdate}
                className="bg-gradient-to-r from-[#b026ff] to-[#26efff]"
              >
                Update
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
