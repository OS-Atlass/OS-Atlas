"use client"

import { useEffect, useState, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import {
    fetchAdminSubscriptions,
    updateAdminSubscription,
    cancelAdminSubscription,
    AuthError,
} from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import {
    Search,
    Edit,
    Trash2,
    ChevronLeft,
    ChevronRight,
    Settings,
    Calendar,
} from "lucide-react"
import Image from "next/image"
import { AdminSidebar } from "@/components/admin/AdminSidebar"
import { CompassLoader } from "@/components/ui/compass-loader"

interface SubscriptionUser {
    _id: string
    username: string
    email: string
    avatar: string
    subscriptionPlan: string
    subscriptionStatus: string
    subscriptionExpiry?: string
    trialUsed: boolean
    trialEndDate?: string
    createdAt: string
    totalActiveTime: number
}

export default function AdminSubscriptionsPage() {
    const router = useRouter()
    const [users, setUsers] = useState<SubscriptionUser[]>([])
    const [loading, setLoading] = useState(true)
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [search, setSearch] = useState("")
    const [planFilter, setPlanFilter] = useState("all")
    const [statusFilter, setStatusFilter] = useState("all")

    const [selectedUser, setSelectedUser] = useState<SubscriptionUser | null>(null)

    const [editDialogOpen, setEditDialogOpen] = useState(false)
    const [cancelDialogOpen, setCancelDialogOpen] = useState(false)

    const [editForm, setEditForm] = useState<{
        plan: string
        status: string
        expiryDate: string
    }>({
        plan: "free",
        status: "active",
        expiryDate: "",
    })

    const [saving, setSaving] = useState(false)
    const [adminToken, setAdminToken] = useState<string | null>(null)

    // Monitor inactivity
    useAdminInactivity()

    useEffect(() => {
        const token = localStorage.getItem("admin_token")
        if (!token) {
            router.push("/pgpnsn/login")
            return
        }
        setAdminToken(token)
    }, [router])

    const loadSubscriptions = useCallback(async () => {
        if (!adminToken) return
        try {
            setLoading(true)
            const data = await fetchAdminSubscriptions(
                adminToken,
                page,
                50,
                search || undefined,
                planFilter,
                statusFilter
            )
            setUsers(data.users)
            setTotalPages(data.pagination.pages)
        } catch (err: unknown) {
            console.error("Error loading subscriptions:", err)

            // Handle auth errors
            // (Using simple logic here as copied from users page pattern)
            if (err instanceof AuthError || (err as any)?.status === 401) {
                localStorage.removeItem("admin_token")
                router.push("/pgpnsn/login")
            }
        } finally {
            setLoading(false)
        }
    }, [adminToken, page, search, planFilter, statusFilter, router])

    useEffect(() => {
        if (!adminToken) return
        loadSubscriptions()
    }, [adminToken, page, search, planFilter, statusFilter, loadSubscriptions])

    const handleOpenEditDialog = (user: SubscriptionUser) => {
        setSelectedUser(user)

        // Format expiry date for input type="date"
        let expiryDate = ""
        if (user.subscriptionExpiry) {
            expiryDate = new Date(user.subscriptionExpiry).toISOString().split('T')[0]
        } else if (user.trialEndDate && new Date(user.trialEndDate) > new Date()) {
            // If trial active but no sub expiry, pre-fill trial end? 
            // Maybe not, kept simple.
        }

        setEditForm({
            plan: user.subscriptionPlan,
            status: user.subscriptionStatus,
            expiryDate,
        })
        setEditDialogOpen(true)
    }

    const handleUpdateSubscription = async () => {
        if (!selectedUser || !adminToken) return

        setSaving(true)
        try {
            // Convert expiryDate string to null if empty, or keep string
            const payload = {
                plan: editForm.plan,
                status: editForm.status,
                expiryDate: editForm.expiryDate || null,
            }

            await updateAdminSubscription(adminToken, selectedUser._id, payload)
            setEditDialogOpen(false)
            loadSubscriptions()
            // Optional: Toast success
            alert("Subscription updated successfully")
        } catch (err: any) {
            console.error("Error updating subscription:", err)
            alert(err.message || "Failed to update subscription")
        } finally {
            setSaving(false)
        }
    }

    const handleCancelSubscription = async () => {
        if (!selectedUser || !adminToken) return

        setSaving(true)
        try {
            await cancelAdminSubscription(adminToken, selectedUser._id)
            setCancelDialogOpen(false)
            loadSubscriptions()
            alert("Subscription cancelled successfully")
        } catch (err: any) {
            console.error("Error cancelling subscription:", err)
            alert(err.message || "Failed to cancel subscription")
        } finally {
            setSaving(false)
        }
    }

    const getPlanBadgeColor = (plan: string) => {
        switch (plan) {
            case "premium": return "bg-purple-500/10 text-purple-400"
            case "pro": return "bg-cyan-500/10 text-cyan-400"
            case "free": return "bg-gray-500/10 text-gray-400"
            default: return "bg-gray-500/10 text-gray-400"
        }
    }

    const getStatusBadgeColor = (status: string) => {
        switch (status) {
            case "active": return "bg-emerald-500/10 text-emerald-400"
            case "cancelled": return "bg-rose-500/10 text-rose-400"
            case "expired": return "bg-orange-500/10 text-orange-400"
            case "pending": return "bg-yellow-500/10 text-yellow-400"
            default: return "bg-gray-500/10 text-gray-400"
        }
    }

    return (
        <div className="flex min-h-screen bg-[#0A0416]">
            <AdminSidebar /> {/* Assuming it doesn't need props for now or default is fine */}

            <div className="flex-1 overflow-auto ml-64">
                <div className="max-w-[1600px] mx-auto px-6 py-8">
                    {/* Header */}
                    <div className="mb-8 pb-6 border-b border-white/5">
                        <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent mb-2">
                            Subscription Management
                        </h1>
                        <p className="text-white/50 text-sm">
                            Manage user plans, status, and cancellations
                        </p>
                    </div>

                    {/* Filters */}
                    <div className="mb-6 flex gap-4 flex-wrap">
                        <div className="flex-1 min-w-[300px] relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/40 w-4 h-4" />
                            <Input
                                placeholder="Search by username or email..."
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value)
                                    setPage(1)
                                }}
                                className="pl-10 bg-[#1A1528]/60 border-white/5 text-white placeholder:text-white/20 focus:border-[#b026ff]/50 focus:ring-[#b026ff]/20 h-12 rounded-xl backdrop-blur-xl"
                            />
                        </div>

                        <select
                            value={planFilter}
                            onChange={(e) => {
                                setPlanFilter(e.target.value)
                                setPage(1)
                            }}
                            className="px-4 py-2 bg-[#1A1528]/60 border border-white/5 rounded-xl text-white/80 focus:outline-none focus:border-[#b026ff]/50 backdrop-blur-xl h-12 min-w-[140px]"
                        >
                            <option value="all">All Plans</option>
                            <option value="free">Free</option>
                            <option value="pro">Pro</option>
                            <option value="premium">Premium</option>
                        </select>

                        <select
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value)
                                setPage(1)
                            }}
                            className="px-4 py-2 bg-[#1A1528]/60 border border-white/5 rounded-xl text-white/80 focus:outline-none focus:border-[#b026ff]/50 backdrop-blur-xl h-12 min-w-[140px]"
                        >
                            <option value="all">All Status</option>
                            <option value="active">Active</option>
                            <option value="cancelled">Cancelled</option>
                            <option value="expired">Expired</option>
                            <option value="pending">Pending</option>
                        </select>
                    </div>

                    {/* Table */}
                    <div className="rounded-3xl bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 overflow-hidden">
                        <Table>
                            <TableHeader>
                                <TableRow className="border-white/5 hover:bg-white/5">
                                    <TableHead className="text-xs font-medium text-white/40 uppercase tracking-wider pl-6">User</TableHead>
                                    <TableHead className="text-xs font-medium text-white/40 uppercase tracking-wider">Plan</TableHead>
                                    <TableHead className="text-xs font-medium text-white/40 uppercase tracking-wider">Status</TableHead>
                                    <TableHead className="text-xs font-medium text-white/40 uppercase tracking-wider">Expires / Renews</TableHead>
                                    <TableHead className="text-xs font-medium text-white/40 uppercase tracking-wider text-right pr-6">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center">
                                            <CompassLoader />
                                        </TableCell>
                                    </TableRow>
                                ) : users.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center text-white/40">
                                            No subscriptions found matching criteria
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    users.map((user) => (
                                        <TableRow key={user._id} className="border-white/5 hover:bg-white/5 transition-colors">
                                            <TableCell className="pl-6">
                                                <div className="flex items-center gap-3">
                                                    <div className="relative w-10 h-10 rounded-full overflow-hidden ring-2 ring-white/10">
                                                        <Image
                                                            src={user.avatar || "/logo.png"}
                                                            alt={user.username}
                                                            fill
                                                            className="object-cover"
                                                            unoptimized
                                                        />
                                                    </div>
                                                    <div>
                                                        <div className="text-white font-medium">{user.username}</div>
                                                        <div className="text-white/40 text-xs">{user.email}</div>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="secondary" className={`${getPlanBadgeColor(user.subscriptionPlan)} border-0 capitalize`}>
                                                    {user.subscriptionPlan}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="secondary" className={`${getStatusBadgeColor(user.subscriptionStatus)} border-0 capitalize`}>
                                                    {user.subscriptionStatus}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-white/60 text-sm">
                                                {user.subscriptionExpiry
                                                    ? new Date(user.subscriptionExpiry).toLocaleDateString()
                                                    : user.trialEndDate && new Date(user.trialEndDate) > new Date()
                                                        ? `Trial ends ${new Date(user.trialEndDate).toLocaleDateString()}`
                                                        : "-"
                                                }
                                            </TableCell>
                                            <TableCell className="text-right pr-6">
                                                <div className="flex gap-2 justify-end">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-white/40 hover:text-white hover:bg-white/10"
                                                        onClick={() => handleOpenEditDialog(user)}
                                                        title="Edit Plan"
                                                    >
                                                        <Edit className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-white/40 hover:text-rose-400 hover:bg-rose-500/10"
                                                        onClick={() => {
                                                            setSelectedUser(user)
                                                            setCancelDialogOpen(true)
                                                        }}
                                                        title="Cancel Subscription"
                                                        disabled={user.subscriptionPlan === 'free' || user.subscriptionStatus === 'cancelled'}
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>

                        {/* Pagination */}
                        <div className="flex items-center justify-between p-6 border-t border-white/5">
                            <p className="text-white/40 text-sm">
                                Page {page} of {totalPages || 1}
                            </p>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                    className="bg-transparent border-white/10 text-white hover:bg-white/5 disabled:opacity-30"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                    disabled={page === totalPages}
                                    className="bg-transparent border-white/10 text-white hover:bg-white/5 disabled:opacity-30"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Edit Dialog */}
            <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
                <DialogContent className="bg-[#1A1528]/90 backdrop-blur-xl border-white/10 text-white">
                    <DialogHeader>
                        <DialogTitle>Edit Subscription</DialogTitle>
                        <DialogDescription className="text-white/40">
                            Manage plan for {selectedUser?.username}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm text-white/60">Plan</label>
                                <select
                                    value={editForm.plan}
                                    onChange={(e) => setEditForm({ ...editForm, plan: e.target.value })}
                                    className="w-full bg-white/5 border border-white/10 rounded-md px-3 py-2 text-white focus:outline-none focus:border-[#b026ff]/50"
                                >
                                    <option value="free" className="bg-[#1A1528]">Free</option>
                                    <option value="pro" className="bg-[#1A1528]">Pro</option>
                                    <option value="premium" className="bg-[#1A1528]">Premium</option>
                                </select>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm text-white/60">Status</label>
                                <select
                                    value={editForm.status}
                                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                                    className="w-full bg-white/5 border border-white/10 rounded-md px-3 py-2 text-white focus:outline-none focus:border-[#b026ff]/50"
                                >
                                    <option value="active" className="bg-[#1A1528]">Active</option>
                                    <option value="pending" className="bg-[#1A1528]">Pending</option>
                                    <option value="cancelled" className="bg-[#1A1528]">Cancelled</option>
                                    <option value="expired" className="bg-[#1A1528]">Expired</option>
                                </select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm text-white/60">Expiry Date</label>
                            <div className="relative">
                                <Input
                                    type="date"
                                    value={editForm.expiryDate}
                                    onChange={(e) => setEditForm({ ...editForm, expiryDate: e.target.value })}
                                    className="bg-white/5 border-white/10 text-white focus:border-[#b026ff]/50 [color-scheme:dark]"
                                />
                            </div>
                            <p className="text-xs text-white/30">Leave empty for no specific expiry (lifetime)</p>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3">
                        <Button
                            variant="ghost"
                            onClick={() => setEditDialogOpen(false)}
                            className="hover:bg-white/5 text-white/60 hover:text-white"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleUpdateSubscription}
                            disabled={saving}
                            className="bg-[#b026ff] hover:bg-[#b026ff]/90 text-white"
                        >
                            {saving ? "Saving..." : "Save Changes"}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Cancel Confirmation Dialog */}
            <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
                <DialogContent className="bg-[#1A1528]/90 backdrop-blur-xl border-white/10 text-white">
                    <DialogHeader>
                        <DialogTitle>Cancel Subscription</DialogTitle>
                        <DialogDescription className="text-white/40">
                            Are you sure you want to cancel the subscription for <span className="text-white font-medium">{selectedUser?.username}</span>?
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-2">
                        <p className="text-sm text-yellow-500/80 bg-yellow-500/10 p-3 rounded-lg border border-yellow-500/20">
                            This will immediately set the status to "Cancelled" and expire the subscription.
                        </p>
                    </div>

                    <div className="flex justify-end gap-3 mt-2">
                        <Button
                            variant="ghost"
                            onClick={() => setCancelDialogOpen(false)}
                            className="hover:bg-white/5 text-white/60 hover:text-white"
                        >
                            Keep Subscription
                        </Button>
                        <Button
                            onClick={handleCancelSubscription}
                            disabled={saving}
                            className="bg-rose-600 hover:bg-rose-700 text-white"
                        >
                            {saving ? "Cancelling..." : "Confirm Cancellation"}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )
}
