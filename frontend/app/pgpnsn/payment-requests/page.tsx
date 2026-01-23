"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import { AdminSidebar } from "@/components/admin/AdminSidebar"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { CheckCircle2, XCircle, Loader2, AlertCircle, Copy } from "lucide-react"
import { toast } from "sonner"
import { API_BASE_URL } from "@/lib/api"

interface PaymentRequest {
  _id: string
  userId: {
    _id: string
    username: string
    email: string
    avatar?: string
  } | null
  planKey: string
  planName: string
  billingPeriod: string
  amount: number
  utr: string
  status: "pending" | "approved" | "rejected"
  razorpayPaymentId?: string
  adminNotes?: string
  approvedBy?: {
    username: string
    email: string
  }
  approvedAt?: string
  rejectedAt?: string
  createdAt: string
  updatedAt: string
}

export default function AdminPaymentRequestsPage() {
  const router = useRouter()
  const [adminToken, setAdminToken] = useState<string | null>(null)
  const [requests, setRequests] = useState<PaymentRequest[]>([])
  const [loading, setLoading] = useState(true)

  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "approved" | "rejected"
  >("pending")
  const [actionDialog, setActionDialog] = useState<{
    open: boolean
    request: PaymentRequest | null
    action: "approve" | "reject" | null
  }>({
    open: false,
    request: null,
    action: null,
  })
  const [adminNotes, setAdminNotes] = useState("")
  const [processing, setProcessing] = useState(false)

  useAdminInactivity()

  useEffect(() => {
    const token = localStorage.getItem("admin_token")
    if (!token) {
      router.push("/pgpnsn/login")
      return
    }
    setAdminToken(token)
  }, [router])

  useEffect(() => {
    if (adminToken) {
      loadRequests()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken, statusFilter])

  const loadRequests = async () => {
    if (!adminToken) return

    try {
      setLoading(true)

      const status = statusFilter === "all" ? "" : statusFilter
      const response = await fetch(
        `${API_BASE_URL}/api/payment-requests/admin?status=${status}`,
        {
          headers: {
            Authorization: `Bearer ${adminToken}`,
          },
          credentials: "include",
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch payment requests")
      }

      setRequests(data.requests || [])

      // Count pending requests
    } catch (error: unknown) {
      console.error("Error loading payment requests:", error)
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to load payment requests"
      )
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async () => {
    if (!actionDialog.request || !adminToken) return

    setProcessing(true)
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/payment-requests/${actionDialog.request._id}/approve`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            adminNotes: adminNotes || undefined,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to approve payment request")
      }

      toast.success(
        "Payment request approved and user account upgraded successfully"
      )
      setActionDialog({ open: false, request: null, action: null })
      setAdminNotes("")
      loadRequests()
    } catch (error: unknown) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to approve payment request"
      )
    } finally {
      setProcessing(false)
    }
  }

  const handleReject = async () => {
    if (!actionDialog.request || !adminToken) return

    if (!adminNotes.trim()) {
      toast.error("Please provide a reason for rejection")
      return
    }

    setProcessing(true)
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/payment-requests/${actionDialog.request._id}/reject`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            adminNotes: adminNotes,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to reject payment request")
      }

      toast.success("Payment request rejected")
      setActionDialog({ open: false, request: null, action: null })
      setAdminNotes("")
      loadRequests()
    } catch (error: unknown) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to reject payment request"
      )
    } finally {
      setProcessing(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">
            Pending
          </Badge>
        )
      case "approved":
        return (
          <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
            Approved
          </Badge>
        )
      case "rejected":
        return (
          <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
            Rejected
          </Badge>
        )
      default:
        return <Badge>{status}</Badge>
    }
  }

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success("Copied to clipboard")
  }

  return (
    <div className="flex min-h-screen bg-[#0A0416]">
      <AdminSidebar />

      <div className="flex-1 overflow-auto ml-64">
        <div className="max-w-[1600px] mx-auto px-6 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">
              Payment Requests
            </h1>
            <p className="text-zinc-400">
              Review and manage payment requests from users
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex gap-2 mb-6">
            {(["all", "pending", "approved", "rejected"] as const).map(
              (status) => (
                <Button
                  key={status}
                  variant={statusFilter === status ? "default" : "outline"}
                  onClick={() => setStatusFilter(status)}
                  className="capitalize"
                >
                  {status}
                </Button>
              )
            )}
          </div>

          {/* Requests List */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
            </div>
          ) : requests.length === 0 ? (
            <Card className="bg-zinc-900/50 border-zinc-800">
              <CardContent className="py-12 text-center">
                <AlertCircle className="w-12 h-12 text-zinc-500 mx-auto mb-4" />
                <p className="text-zinc-400">No payment requests found</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {requests.map((request) => (
                <Card
                  key={request._id}
                  className="bg-zinc-900/50 border-zinc-800 hover:border-zinc-700 transition-colors"
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <CardTitle className="text-white">
                            {request.planName} - {request.billingPeriod}
                          </CardTitle>
                          {getStatusBadge(request.status)}
                        </div>
                        <CardDescription className="text-zinc-400">
                          Requested by {request.userId?.username || "Unknown"} (
                          {request.userId?.email || "N/A"})
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      <div>
                        <p className="text-xs text-zinc-500 mb-1">Amount</p>
                        <p className="text-white font-semibold">
                          ₹{request.amount}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500 mb-1">Payment ID</p>
                        <div className="flex items-center gap-2 block">
                          <p className="text-white font-mono text-sm">
                            {request.utr}
                          </p>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-zinc-400 hover:text-white"
                            onClick={() => handleCopy(request.utr)}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500 mb-1">Requested</p>
                        <p className="text-white text-sm">
                          {new Date(request.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500 mb-1">Plan Key</p>
                        <p className="text-white text-sm font-mono">
                          {request.planKey}
                        </p>
                      </div>
                    </div>

                    {request.adminNotes && (
                      <div className="mb-4 p-3 bg-zinc-800/50 rounded-lg">
                        <p className="text-xs text-zinc-500 mb-1">
                          Admin Notes
                        </p>
                        <p className="text-zinc-300 text-sm">
                          {request.adminNotes}
                        </p>
                      </div>
                    )}

                    {request.status === "pending" && (
                      <div className="flex gap-2">
                        <Button
                          onClick={() =>
                            setActionDialog({
                              open: true,
                              request,
                              action: "approve",
                            })
                          }
                          className="bg-green-500 hover:bg-green-600 text-white"
                          size="sm"
                        >
                          <CheckCircle2 className="w-4 h-4 mr-2" />
                          Approve
                        </Button>
                        <Button
                          onClick={() =>
                            setActionDialog({
                              open: true,
                              request,
                              action: "reject",
                            })
                          }
                          variant="destructive"
                          size="sm"
                        >
                          <XCircle className="w-4 h-4 mr-2" />
                          Reject
                        </Button>
                      </div>
                    )}

                    {request.status === "approved" && request.approvedAt && (
                      <p className="text-xs text-green-400">
                        Approved on{" "}
                        {new Date(request.approvedAt).toLocaleString()}
                        {request.approvedBy &&
                          ` by ${request.approvedBy.username}`}
                      </p>
                    )}

                    {request.status === "rejected" && request.rejectedAt && (
                      <p className="text-xs text-red-400">
                        Rejected on{" "}
                        {new Date(request.rejectedAt).toLocaleString()}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Action Dialog */}
      <Dialog
        open={actionDialog.open}
        onOpenChange={(open) => {
          if (!open) {
            setActionDialog({ open: false, request: null, action: null })
            setAdminNotes("")
          }
        }}
      >
        <DialogContent className="bg-zinc-900 border-zinc-800">
          <DialogHeader>
            <DialogTitle className="text-white">
              {actionDialog.action === "approve" ? "Approve" : "Reject"} Payment
              Request
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              {actionDialog.action === "approve"
                ? "This will upgrade the user's account to the selected plan. Are you sure?"
                : "Please provide a reason for rejection. This is required."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {actionDialog.request && (
              <div className="p-4 bg-zinc-800/50 rounded-lg space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-zinc-400">User:</span>
                  <span className="text-white">
                    {actionDialog.request!.userId?.username || "Unknown"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Plan:</span>
                  <span className="text-white">
                    {actionDialog.request!.planName} (
                    {actionDialog.request!.billingPeriod})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Amount:</span>
                  <span className="text-white">
                    ₹{actionDialog.request!.amount}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-zinc-400">Payment ID:</span>
                  <div className="flex items-center gap-2">
                    <span className="text-white font-mono">
                      {actionDialog.request!.utr}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-zinc-400 hover:text-white"
                      onClick={() => handleCopy(actionDialog.request!.utr)}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            )}
            <div>
              <label className="text-sm text-zinc-400 mb-2 block">
                Admin Notes{" "}
                {actionDialog.action === "reject" && (
                  <span className="text-red-500">*</span>
                )}
              </label>
              <Textarea
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder={
                  actionDialog.action === "approve"
                    ? "Optional notes for approval..."
                    : "Reason for rejection (required)..."
                }
                className="bg-zinc-800 border-zinc-700 text-white"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setActionDialog({ open: false, request: null, action: null })
                setAdminNotes("")
              }}
              disabled={processing}
            >
              Cancel
            </Button>
            <Button
              onClick={
                actionDialog.action === "approve" ? handleApprove : handleReject
              }
              disabled={
                processing ||
                (actionDialog.action === "reject" && !adminNotes.trim())
              }
              className={
                actionDialog.action === "approve"
                  ? "bg-green-500 hover:bg-green-600"
                  : "bg-red-500 hover:bg-red-600"
              }
            >
              {processing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : actionDialog.action === "approve" ? (
                "Approve"
              ) : (
                "Reject"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
