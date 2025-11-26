"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { fetchPaymentHistory, PaymentHistoryResponse } from "@/lib/api"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Loader2 } from "lucide-react"

export default function PaymentsPage() {
  const { token, isAuthenticated } = useAuth()
  const [loading, setLoading] = useState(false)
  const [paymentHistory, setPaymentHistory] = useState<
    PaymentHistoryResponse["payments"]
  >([])

  useEffect(() => {
    if (token) {
      loadPaymentHistory()
    }
  }, [token])

  const loadPaymentHistory = async () => {
    try {
      setLoading(true)
      const data = await fetchPaymentHistory(token!)
      setPaymentHistory(data.payments || [])
    } catch (error: unknown) {
      console.error("Failed to load payment history:", error)
    } finally {
      setLoading(false)
    }
  }

  // Show message if not authenticated
  if (!isAuthenticated || !token) {
    return (
      <div className="container mx-auto py-8 px-4 max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle>Authentication Required</CardTitle>
            <CardDescription>
              Please log in to access payment history
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20 py-12 px-4">
      <div className="container mx-auto max-w-6xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Payment History</h1>
          <p className="text-muted-foreground">
            View all your payment transactions and subscription history
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Payments</CardTitle>
            <CardDescription>
              Your complete payment transaction history
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : paymentHistory.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">
                  No payment history found
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Your payment transactions will appear here once you make a
                  payment.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {paymentHistory.map((payment) => (
                  <div
                    key={payment._id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <p className="font-semibold text-lg">
                          {payment.metadata?.planType
                            ? payment.metadata.planType
                                .charAt(0)
                                .toUpperCase() +
                              payment.metadata.planType.slice(1)
                            : payment.type === "subscription"
                              ? "Subscription"
                              : payment.type === "mentor_listing"
                                ? "Mentor Listing"
                                : payment.type === "service"
                                  ? "Service Payment"
                                  : "Payment"}{" "}
                          {payment.metadata?.planType &&
                            payment.metadata?.duration && (
                              <span className="text-sm font-normal text-muted-foreground">
                                (
                                {payment.metadata.duration
                                  .charAt(0)
                                  .toUpperCase() +
                                  payment.metadata.duration.slice(1)}
                                )
                              </span>
                            )}
                        </p>
                        {payment.metadata?.teamSize && (
                          <Badge variant="secondary" className="text-xs">
                            Team ({payment.metadata.teamSize} members)
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-col gap-1">
                        <p className="text-sm text-muted-foreground">
                          {new Date(payment.createdAt).toLocaleDateString(
                            "en-US",
                            {
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            }
                          )}
                        </p>
                        {payment.razorpayOrderId && (
                          <p className="text-xs text-muted-foreground">
                            Order ID: {payment.razorpayOrderId}
                          </p>
                        )}
                        {payment.razorpayPaymentId && (
                          <p className="text-xs text-muted-foreground">
                            Payment ID: {payment.razorpayPaymentId}
                          </p>
                        )}
                        {payment.promoCode && (
                          <p className="text-xs text-muted-foreground">
                            Promo Code: {payment.promoCode.code}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right ml-4">
                      <p className="font-bold text-xl mb-2">
                        ₹{(payment.amount / 100).toFixed(2)}
                      </p>
                      {payment.originalAmount &&
                        payment.originalAmount !== payment.amount && (
                          <p className="text-sm text-muted-foreground line-through mb-1">
                            ₹{(payment.originalAmount / 100).toFixed(2)}
                          </p>
                        )}
                      <Badge
                        variant={
                          payment.status === "success"
                            ? "default"
                            : payment.status === "pending"
                              ? "secondary"
                              : "destructive"
                        }
                        className="text-xs"
                      >
                        {payment.status.charAt(0).toUpperCase() +
                          payment.status.slice(1)}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
