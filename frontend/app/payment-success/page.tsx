"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { CheckCircle2, Loader2, AlertCircle } from "lucide-react"
import { Navbar } from "@/components/landing_page/Navbar"
import { Footer } from "@/components/landing_page/Footer"

interface PendingPaymentPlan {
  planKey: string
  planName: string
  billingPeriod: string
  amount: number
}

function PaymentSuccessPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const {
    isAuthenticated,
    token,
    authStatus,
    loading: authLoading,
    waitForAuth,
  } = useAuth()
  const [paymentId, setPaymentId] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isVerified, setIsVerified] = useState(false)
  const [planInfo, setPlanInfo] = useState<PendingPaymentPlan | null>(null)
  const [paymentRequestId, setPaymentRequestId] = useState<string | null>(null)

  useEffect(() => {
    // After returning from Razorpay, AuthContext may briefly be in a loading/cached state.
    // Don't treat that as "logged out" — wait for verification before redirecting.
    if (authLoading || authStatus === "loading") return

    // If we *know* auth is invalid, then redirect to login.
    if (authStatus === "invalid" && !isAuthenticated) {
      toast.error("Please login to submit payment details")
      const next = `/payment-success${window.location.search || ""}${window.location.hash || ""}`
      router.push(`/login?redirect=${encodeURIComponent(next)}`)
      return
    }

    // Get plan info from localStorage
    const storedPlan = localStorage.getItem("pending_payment_plan")
    if (storedPlan) {
      try {
        const plan = JSON.parse(storedPlan)
        setPlanInfo(plan)
      } catch (error) {
        console.error("Error parsing plan info:", error)
        toast.error(
          "Invalid payment information. Please try again from the pricing page."
        )
        router.push("/pricing")
      }
    } else {
      toast.error(
        "No payment information found. Please try again from the pricing page."
      )
      router.push("/pricing")
    }
  }, [authLoading, authStatus, isAuthenticated, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!paymentId.trim()) {
      toast.error("Please enter your Payment ID")
      return
    }

    if (!planInfo) {
      toast.error("Missing payment information. Please try again.")
      return
    }

    // If auth is still settling, wait a moment (prevents false "logged out" right after redirect).
    if (
      !isAuthenticated &&
      (authStatus === "cached" || authStatus === "loading")
    ) {
      try {
        const ok = await waitForAuth?.(6000)
        if (!ok) {
          toast.error("Please login to submit payment details")
          const next = `/payment-success${window.location.search || ""}${window.location.hash || ""}`
          router.push(`/login?redirect=${encodeURIComponent(next)}`)
          return
        }
      } catch {
        // ignore and proceed to the token check below
      }
    }

    if (!token) {
      toast.error(
        "Your session is not ready yet. Please try again in a moment."
      )
      return
    }

    setIsSubmitting(true)

    try {
      const API_BASE_URL =
        process.env.NEXT_PUBLIC_API_BASE_URL ||
        "https://os-atlas-backend-689708011722.us-central1.run.app"

      const response = await fetch(`${API_BASE_URL}/api/payment-requests`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          planKey: planInfo.planKey,
          utr: paymentId.trim(),
          amount: planInfo.amount,
          razorpayPaymentId:
            searchParams.get("razorpay_payment_id") || undefined,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to submit payment request")
      }

      // Success
      setIsVerified(true)
      setPaymentRequestId(data.paymentRequest?.id)

      // Clear stored plan info
      localStorage.removeItem("pending_payment_plan")

      toast.success(
        "Payment request submitted successfully! Admin will review and approve within 24 hours."
      )
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Something went wrong"
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!planInfo) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
      </div>
    )
  }

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-black relative overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-cyan-500/10 blur-[120px] rounded-full opacity-50" />
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-24 relative z-10">
          <div className="max-w-2xl mx-auto">
            <Card className="bg-zinc-900/50 border-zinc-800 backdrop-blur-xl">
              <CardHeader>
                <div className="flex items-center gap-3 mb-2">
                  {isVerified ? (
                    <CheckCircle2 className="w-8 h-8 text-green-500" />
                  ) : (
                    <AlertCircle className="w-8 h-8 text-cyan-500" />
                  )}
                  <CardTitle className="text-2xl text-white">
                    {isVerified
                      ? "Payment Request Submitted"
                      : "Verify Your Payment"}
                  </CardTitle>
                </div>
                <CardDescription className="text-zinc-400">
                  {isVerified
                    ? "Your payment request has been submitted. Admin will review and approve within 24 hours."
                    : "Please enter your Payment ID to verify your payment."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isVerified ? (
                  <div className="space-y-6">
                    <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
                      <p className="text-green-400 text-sm font-medium">
                        ✓ Payment request submitted successfully
                      </p>
                      {paymentRequestId && (
                        <p className="text-zinc-400 text-xs mt-2">
                          Request ID: {paymentRequestId}
                        </p>
                      )}
                    </div>

                    <div className="space-y-4">
                      <div>
                        <Label className="text-zinc-400">Plan</Label>
                        <p className="text-white font-semibold">
                          {planInfo.planName}
                        </p>
                      </div>
                      <div>
                        <Label className="text-zinc-400">Billing Period</Label>
                        <p className="text-white font-semibold capitalize">
                          {planInfo.billingPeriod
                            .replace(/([A-Z])/g, " $1")
                            .trim()}
                        </p>
                      </div>
                      <div>
                        <Label className="text-zinc-400">Amount Paid</Label>
                        <p className="text-white font-semibold">
                          ₹{planInfo.amount}
                        </p>
                      </div>
                      <div>
                        <Label className="text-zinc-400">Payment ID</Label>
                        <p className="text-white font-semibold font-mono">
                          {paymentId}
                        </p>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-zinc-800">
                      <p className="text-sm text-zinc-400 mb-4">
                        You will receive an email notification once your account
                        has been upgraded. Access will be granted within 24
                        hours after admin approval.
                      </p>
                      <Button
                        onClick={() => router.push("/dashboard")}
                        className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold"
                      >
                        Go to Dashboard
                      </Button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-4">
                      <div className="p-4 bg-zinc-800/50 rounded-lg border border-zinc-700">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <Label className="text-zinc-400">Plan</Label>
                            <p className="text-white font-semibold">
                              {planInfo.planName}
                            </p>
                          </div>
                          <div>
                            <Label className="text-zinc-400">Amount</Label>
                            <p className="text-white font-semibold">
                              ₹{planInfo.amount}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div>
                        <Label
                          htmlFor="paymentId"
                          className="text-white mb-2 block"
                        >
                          Payment ID <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="paymentId"
                          type="text"
                          value={paymentId}
                          onChange={(e) => setPaymentId(e.target.value)}
                          placeholder="Enter your Payment ID"
                          className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-500"
                          required
                          disabled={isSubmitting}
                        />
                        <p className="text-xs text-zinc-500 mt-2">
                          You can find your Payment ID in the payment
                          confirmation email.
                        </p>
                      </div>
                    </div>

                    <Button
                      type="submit"
                      className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold h-12"
                      disabled={isSubmitting || !paymentId.trim()}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        "Verify Payment"
                      )}
                    </Button>

                    <p className="text-xs text-zinc-500 text-center">
                      By submitting, you confirm that you have completed the
                      payment. Admin will verify and approve your request within
                      24 hours.
                    </p>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      <Footer />
    </>
  )
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-black flex items-center justify-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-cyan-500 border-t-transparent"></div>
        </div>
      }
    >
      <PaymentSuccessPageContent />
    </Suspense>
  )
}
