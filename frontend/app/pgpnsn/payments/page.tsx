"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  fetchAdminPaymentStats,
  fetchAdminPayments,
  fetchAdminPayouts,
  completePayout,
  fetchCommissionConfig,
  updateCommissionConfig,
  AdminPaymentStats,
  AdminPaymentsResponse,
  AdminPayoutsResponse,
  CommissionConfig,
  AdminPayment,
} from "@/lib/api"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { AdminSidebar } from "@/components/admin/AdminSidebar"

export default function AdminPaymentsPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<AdminPaymentStats | null>(null)
  const [payments, setPayments] = useState<AdminPayment[]>([])
  const [payouts, setPayouts] = useState<AdminPayoutsResponse["payouts"]>([])
  const [commissionConfig, setCommissionConfig] =
    useState<CommissionConfig | null>(null)
  const [paymentPage, setPaymentPage] = useState(1)
  const [payoutPage] = useState(1)
  const [paymentPagination, setPaymentPagination] = useState<
    AdminPaymentsResponse["pagination"] | null
  >(null)
  const [paymentFilter, setPaymentFilter] = useState<{
    type?: string
    status?: string
  }>({})
  const [payoutFilter, setPayoutFilter] = useState<{ status?: string }>({})
  const [commissionDialogOpen, setCommissionDialogOpen] = useState(false)
  const [commissionForm, setCommissionForm] = useState({
    type: "percentage" as "percentage" | "flat",
    value: 10,
    isActive: true,
  })

  useEffect(() => {
    const adminToken = localStorage.getItem("admin_token")
    if (!adminToken) {
      router.push("/pgpnsn/login")
      return
    }
    loadData(adminToken)
  }, [router, paymentPage, payoutPage, paymentFilter, payoutFilter])

  const loadData = async (token: string) => {
    try {
      setLoading(true)
      const [statsData, paymentsData, payoutsData, commissionData] =
        await Promise.all([
          fetchAdminPaymentStats(token),
          fetchAdminPayments(token, {
            ...paymentFilter,
            page: paymentPage,
            limit: 20,
          }),
          fetchAdminPayouts(token, {
            ...payoutFilter,
            page: payoutPage,
            limit: 20,
          }),
          fetchCommissionConfig(token),
        ])
      setStats(statsData)
      setPayments(paymentsData.payments)
      setPaymentPagination(paymentsData.pagination)
      setPayouts(payoutsData.payouts)
      setCommissionConfig(commissionData)
      setCommissionForm({
        type: commissionData.type,
        value: commissionData.value,
        isActive: commissionData.isActive,
      })
    } catch (error: unknown) {
      console.error("Failed to load payment data:", error)
      toast.error(
        error instanceof Error ? error.message : "Failed to load payment data"
      )
    } finally {
      setLoading(false)
    }
  }

  const handleCompletePayout = async (payoutId: string) => {
    const token = localStorage.getItem("admin_token")
    if (!token) return

    try {
      await completePayout(token, payoutId)
      toast.success("Payout marked as completed")
      loadData(token)
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Failed to complete payout"
      )
    }
  }

  const handleUpdateCommission = async () => {
    const token = localStorage.getItem("admin_token")
    if (!token) return

    try {
      await updateCommissionConfig(token, commissionForm)
      toast.success("Commission configuration updated")
      setCommissionDialogOpen(false)
      loadData(token)
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update commission"
      )
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen bg-[#0A0416]">
        <AdminSidebar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-[#0A0416]">
      <AdminSidebar />
      <div className="flex-1 overflow-auto ml-64">
        <div className="max-w-[1600px] mx-auto px-6 py-8">
          <h1 className="text-3xl font-bold text-white mb-8">
            Payment Management
          </h1>

          {/* Stats */}
          {stats && (
            <div className="grid md:grid-cols-4 gap-4 mb-8">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Total Revenue</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">₹{stats.revenue.total}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Total Commission</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">
                    ₹{stats.commission.total}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Pending Payouts</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">₹{stats.payouts.pending}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Completed Payouts</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">
                    ₹{stats.payouts.completed}
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Commission Config */}
          <Card className="mb-8">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Commission Configuration</CardTitle>
                  <CardDescription>
                    Current:{" "}
                    {commissionConfig?.type === "percentage"
                      ? `${commissionConfig.value}%`
                      : `₹${(commissionConfig?.value ?? 0) / 100}`}
                  </CardDescription>
                </div>
                <Dialog
                  open={commissionDialogOpen}
                  onOpenChange={setCommissionDialogOpen}
                >
                  <DialogTrigger asChild>
                    <Button>Update Commission</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Update Commission</DialogTitle>
                      <DialogDescription>
                        Set the platform commission rate
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>Type</Label>
                        <Select
                          value={commissionForm.type}
                          onValueChange={(value: "percentage" | "flat") =>
                            setCommissionForm({
                              ...commissionForm,
                              type: value,
                            })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="percentage">
                              Percentage
                            </SelectItem>
                            <SelectItem value="flat">Flat Amount</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>
                          Value{" "}
                          {commissionForm.type === "percentage"
                            ? "(0-100)"
                            : "(in paise)"}
                        </Label>
                        <Input
                          type="number"
                          value={commissionForm.value}
                          onChange={(e) =>
                            setCommissionForm({
                              ...commissionForm,
                              value: parseFloat(e.target.value),
                            })
                          }
                          min={0}
                          max={
                            commissionForm.type === "percentage"
                              ? 100
                              : undefined
                          }
                        />
                      </div>
                      <Button onClick={handleUpdateCommission}>Update</Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
          </Card>

          {/* Payments */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>All Payments</CardTitle>
              <CardDescription>
                Complete payment details with user information, timestamps, and
                transaction IDs
              </CardDescription>
              <div className="flex gap-2 mt-4">
                <Select
                  value={paymentFilter.type || "all"}
                  onValueChange={(value) =>
                    setPaymentFilter({
                      ...paymentFilter,
                      type: value === "all" ? undefined : value,
                    })
                  }
                >
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="subscription">Subscription</SelectItem>
                    <SelectItem value="mentor_listing">
                      Mentor Listing
                    </SelectItem>
                    <SelectItem value="service">Service</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={paymentFilter.status || "all"}
                  onValueChange={(value) =>
                    setPaymentFilter({
                      ...paymentFilter,
                      status: value === "all" ? undefined : value,
                    })
                  }
                >
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="success">Success</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="text-left p-3 text-sm font-semibold text-white/80">
                        Date & Time
                      </th>
                      <th className="text-left p-3 text-sm font-semibold text-white/80">
                        Username
                      </th>
                      <th className="text-left p-3 text-sm font-semibold text-white/80">
                        Email
                      </th>
                      <th className="text-left p-3 text-sm font-semibold text-white/80">
                        Type
                      </th>
                      <th className="text-left p-3 text-sm font-semibold text-white/80">
                        Amount
                      </th>
                      <th className="text-left p-3 text-sm font-semibold text-white/80">
                        Plan/Details
                      </th>
                      <th className="text-left p-3 text-sm font-semibold text-white/80">
                        Razorpay Order ID
                      </th>
                      <th className="text-left p-3 text-sm font-semibold text-white/80">
                        Razorpay Payment ID
                      </th>
                      <th className="text-left p-3 text-sm font-semibold text-white/80">
                        Commission
                      </th>
                      <th className="text-left p-3 text-sm font-semibold text-white/80">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.length === 0 ? (
                      <tr>
                        <td
                          colSpan={10}
                          className="text-center p-8 text-white/60"
                        >
                          No payments found
                        </td>
                      </tr>
                    ) : (
                      payments.map((payment) => (
                        <tr
                          key={payment._id}
                          className="border-b border-white/5 hover:bg-white/5 transition-colors"
                        >
                          <td className="p-3 text-sm text-white/90">
                            <div>
                              <div>
                                {new Date(
                                  payment.createdAt
                                ).toLocaleDateString()}
                              </div>
                              <div className="text-xs text-white/60">
                                {new Date(
                                  payment.createdAt
                                ).toLocaleTimeString()}
                              </div>
                            </div>
                          </td>
                          <td className="p-3 text-sm text-white/90">
                            {typeof payment.userId === "object"
                              ? payment.userId.username
                              : "N/A"}
                          </td>
                          <td className="p-3 text-sm text-white/90">
                            {typeof payment.userId === "object"
                              ? payment.userId.email
                              : "N/A"}
                          </td>
                          <td className="p-3 text-sm text-white/90">
                            <Badge variant="outline" className="capitalize">
                              {payment.type?.replace("_", " ") || "N/A"}
                            </Badge>
                          </td>
                          <td className="p-3 text-sm text-white/90 font-medium">
                            ₹{(payment.amount / 100).toFixed(2)}
                          </td>
                          <td className="p-3 text-sm text-white/90">
                            {payment.type === "subscription" &&
                            payment.metadata?.planType ? (
                              <Badge variant="secondary" className="capitalize">
                                {payment.metadata.planType}
                                {payment.metadata.isUpgrade && " (Upgrade)"}
                              </Badge>
                            ) : payment.type === "service" ? (
                              <div className="text-xs">
                                <div>
                                  Service:{" "}
                                  {payment.metadata?.serviceId || "N/A"}
                                </div>
                                {payment.metadata?.mentorId && (
                                  <div className="text-white/60">
                                    Mentor ID:{" "}
                                    {payment.metadata.mentorId || "N/A"}
                                  </div>
                                )}
                              </div>
                            ) : payment.type === "mentor_listing" ? (
                              <span className="text-xs text-white/60">
                                Mentor Listing Fee
                              </span>
                            ) : (
                              "N/A"
                            )}
                          </td>
                          <td className="p-3 text-sm text-white/60 font-mono text-xs">
                            {payment.razorpayOrderId || "N/A"}
                          </td>
                          <td className="p-3 text-sm text-white/60 font-mono text-xs">
                            {payment.razorpayPaymentId || "Pending"}
                          </td>
                          <td className="p-3 text-sm text-white/90">
                            {payment.commission
                              ? `₹${(payment.commission / 100).toFixed(2)}`
                              : "N/A"}
                            {payment.commission && payment.mentorReceives && (
                              <div className="text-xs text-white/60">
                                Mentor: ₹
                                {(payment.mentorReceives / 100).toFixed(2)}
                              </div>
                            )}
                          </td>
                          <td className="p-3">
                            <Badge
                              variant={
                                payment.status === "success"
                                  ? "default"
                                  : payment.status === "pending"
                                    ? "secondary"
                                    : "destructive"
                              }
                            >
                              {payment.status}
                            </Badge>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {paymentPagination && (
                <div className="mt-4 flex items-center justify-between text-sm text-white/60">
                  <div>
                    Showing{" "}
                    {(paymentPagination.page - 1) * paymentPagination.limit + 1}{" "}
                    to{" "}
                    {Math.min(
                      paymentPagination.page * paymentPagination.limit,
                      paymentPagination.total
                    )}{" "}
                    of {paymentPagination.total} payment(s)
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPaymentPage((p) => Math.max(1, p - 1))}
                      disabled={paymentPage === 1}
                    >
                      Previous
                    </Button>
                    <span className="text-white/60 px-2">
                      Page {paymentPagination.page} of {paymentPagination.pages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPaymentPage((p) => p + 1)}
                      disabled={paymentPage >= paymentPagination.pages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payouts */}
          <Card>
            <CardHeader>
              <CardTitle>Payouts</CardTitle>
              <Select
                value={payoutFilter.status || "all"}
                onValueChange={(value) =>
                  setPayoutFilter({
                    ...payoutFilter,
                    status: value === "all" ? undefined : value,
                  })
                }
              >
                <SelectTrigger className="w-40 mt-4">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {payouts.map((payout) => (
                  <div
                    key={payout._id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div>
                      <p className="font-medium">
                        {payout.mentorId?.username} - ₹{payout.amount / 100}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(payout.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          payout.status === "completed"
                            ? "default"
                            : payout.status === "pending"
                              ? "secondary"
                              : "destructive"
                        }
                      >
                        {payout.status}
                      </Badge>
                      {payout.status === "pending" && (
                        <Button
                          size="sm"
                          onClick={() => handleCompletePayout(payout._id)}
                        >
                          Mark Complete
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
