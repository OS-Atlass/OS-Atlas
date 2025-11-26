"use client"

import { useEffect, useState } from "react"
import { createPaymentOrder, verifyPayment, validatePromoCode } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, X, Tag } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

declare global {
  interface Window {
    Razorpay: {
      new (options: {
        key: string
        amount: number
        currency: string
        name: string
        description: string
        order_id: string
        handler: (response: {
          razorpay_payment_id: string
          razorpay_order_id: string
          razorpay_signature: string
        }) => void
        prefill?: { name?: string; email?: string }
        theme?: { color?: string }
      }): { open(): void }
    }
  }
}

interface RazorpayCheckoutProps {
  amount: number // Amount in rupees
  type: "subscription" | "mentor_listing" | "service"
  planType?: "pro" | "premium"
  duration?: "monthly" | "quarterly" | "half-yearly"
  mentorId?: string
  serviceId?: string
  isUpgrade?: boolean
  teamSize?: number
  teamMemberEmails?: string[]
  onSuccess?: () => void
  onError?: (error: string) => void
  buttonText?: string
  className?: string
}

export function RazorpayCheckout({
  amount,
  type,
  planType,
  duration,
  mentorId,
  serviceId,
  isUpgrade,
  teamSize,
  teamMemberEmails,
  onSuccess,
  onError,
  buttonText,
  className,
}: RazorpayCheckoutProps) {
  const { token } = useAuth()
  const [loading, setLoading] = useState(false)
  const [razorpayLoaded, setRazorpayLoaded] = useState(false)
  const [promoCode, setPromoCode] = useState("")
  const [validatingPromo, setValidatingPromo] = useState(false)
  const [promoValidation, setPromoValidation] = useState<{
    isValid: boolean
    discountAmount: number
    finalAmount: number
    discountInRupees: number
    finalAmountInRupees: number
  } | null>(null)
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null)

  useEffect(() => {
    // Load Razorpay script
    const script = document.createElement("script")
    script.src = "https://checkout.razorpay.com/v1/checkout.js"
    script.async = true
    script.onload = () => {
      setRazorpayLoaded(true)
    }
    script.onerror = () => {
      console.error("Failed to load Razorpay script")
      onError?.("Failed to load payment gateway")
    }
    document.body.appendChild(script)

    return () => {
      // Cleanup script on unmount
      const existingScript = document.querySelector(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
      )
      if (existingScript) {
        document.body.removeChild(existingScript)
      }
    }
  }, [onError])

  const handlePayment = async () => {
    if (!token) {
      console.error("No authentication token available")
      onError?.("Please log in to make a payment")
      return
    }

    console.log(
      "Creating payment order with token:",
      token.substring(0, 20) + "..."
    )

    if (!razorpayLoaded || !window.Razorpay) {
      onError?.("Payment gateway is still loading. Please try again.")
      return
    }

    setLoading(true)

    try {
      // Create order on backend
      console.log("Calling createPaymentOrder with:", {
        type,
        planType,
        mentorId,
        serviceId,
        promoCode: appliedPromoCode,
      })
      const orderData = await createPaymentOrder(token, {
        type,
        planType,
        duration,
        mentorId,
        serviceId,
        isUpgrade,
        teamSize,
        teamMemberEmails,
        promoCode: appliedPromoCode || undefined,
      })
      console.log("Order created successfully:", orderData)

      // Open Razorpay checkout
      const razorpayKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
      if (!razorpayKey) {
        throw new Error("Razorpay key not configured")
      }

      const options = {
        key: razorpayKey,
        amount: orderData.amount, // Amount in paise
        currency: orderData.currency || "INR",
        name: "OS Atlas",
        description: getPaymentDescription(type, planType, duration),
        order_id: orderData.orderId,
        handler: async function (response: {
          razorpay_payment_id: string
          razorpay_order_id: string
          razorpay_signature: string
        }) {
          try {
            // Verify payment on backend
            await verifyPayment(token, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            })

            onSuccess?.()
          } catch (error: unknown) {
            console.error("Payment verification failed:", error)
            onError?.(
              error instanceof Error
                ? error.message
                : "Payment verification failed"
            )
          } finally {
            setLoading(false)
          }
        },
        prefill: {
          name: "",
          email: "",
          contact: "",
        },
        theme: {
          color: "#6366f1",
        },
        modal: {
          ondismiss: function () {
            setLoading(false)
          },
        },
      }

      const razorpay = new window.Razorpay(options)
      razorpay.open()
    } catch (error: unknown) {
      console.error("Payment initiation failed:", error)
      const errorMessage =
        error instanceof Error
          ? error.message
          : typeof error === "string"
            ? error
            : "Failed to initiate payment"
      console.error("Full error details:", error)
      onError?.(errorMessage)
      setLoading(false)
    }
  }

  const handlePromoCodeValidation = async () => {
    if (!promoCode.trim()) {
      toast.error("Please enter a promo code", {
        duration: 3000,
      })
      return
    }

    if (!token) {
      toast.error("Please log in to validate promo code", {
        duration: 3000,
      })
      return
    }

    setValidatingPromo(true)
    try {
      console.log(
        "Validating promo code:",
        promoCode.trim(),
        "for amount:",
        amount,
        "type:",
        type
      )
      const validation = await validatePromoCode(token, promoCode.trim())
      console.log("Validation result:", validation)

      if (validation.valid && validation.promoCode) {
        // Calculate discount based on promo code
        const discountAmount =
          validation.promoCode.discountType === "percentage"
            ? Math.min(
                (amount * validation.promoCode.discountValue) / 100,
                validation.promoCode.maxDiscount || Infinity
              )
            : validation.promoCode.discountValue
        const finalAmount = Math.max(0, amount - discountAmount)

        setPromoValidation({
          isValid: true,
          discountAmount,
          finalAmount,
          discountInRupees: discountAmount / 100,
          finalAmountInRupees: finalAmount / 100,
        })
        setAppliedPromoCode(promoCode.trim().toUpperCase())
        toast.success(
          `Promo code applied! You save ₹${(discountAmount / 100).toFixed(2)}`,
          {
            duration: 4000,
          }
        )
      } else {
        // Show specific error message from backend
        setPromoValidation(null)
        setAppliedPromoCode(null)
        const errorMessage = validation.message || "Invalid promo code"
        console.log("Showing error toast:", errorMessage)
        toast.error(errorMessage, {
          duration: 6000, // Show for 6 seconds so user can read it
          description: "Please check the promo code requirements",
        })
      }
    } catch (error: unknown) {
      console.error("Promo code validation error:", error)
      const errorMessage =
        error instanceof Error ? error.message : "Failed to validate promo code"
      toast.error(errorMessage, {
        duration: 6000,
        description: "Please try again or contact support",
      })
      setPromoValidation(null)
      setAppliedPromoCode(null)
    } finally {
      setValidatingPromo(false)
    }
  }

  const removePromoCode = () => {
    setPromoCode("")
    setPromoValidation(null)
    setAppliedPromoCode(null)
  }

  const getPaymentDescription = (
    type: string,
    planType?: string,
    duration?: string
  ): string => {
    if (type === "subscription") {
      if (planType === "premium") {
        return `Premium Subscription - ${duration ? `${duration} plan` : "monthly"}`
      }
      return `Pro Subscription - ${duration ? `${duration} plan` : "monthly"}`
    }
    if (type === "mentor_listing") {
      return "Mentor Listing Fee - ₹999/year"
    }
    if (type === "service") {
      return `Mentor Service - ₹${amount}`
    }
    return "Payment"
  }

  const finalAmount = promoValidation?.finalAmountInRupees || amount

  return (
    <div className="space-y-4">
      {/* Promo Code Section */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Have a promo code?</Label>
        {appliedPromoCode ? (
          <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
            <Tag className="w-4 h-4 text-green-400" />
            <span className="flex-1 text-sm font-mono font-semibold text-green-300">
              {appliedPromoCode}
            </span>
            <span className="text-sm text-green-300">
              -₹{promoValidation?.discountInRupees.toFixed(2)}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={removePromoCode}
              className="h-6 w-6 p-0 text-green-300 hover:text-red-400"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex gap-2">
              <Input
                type="text"
                placeholder="Enter promo code"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    handlePromoCodeValidation()
                  }
                }}
                className="flex-1"
              />
              <Button
                onClick={handlePromoCodeValidation}
                disabled={validatingPromo || !promoCode.trim()}
                variant="outline"
                size="sm"
              >
                {validatingPromo ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  "Apply"
                )}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Amount Display */}
      <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
        <span className="text-sm text-white/60">Amount:</span>
        <div className="text-right">
          {promoValidation && (
            <div className="text-sm text-white/40 line-through">
              ₹{amount.toFixed(2)}
            </div>
          )}
          <div className="text-lg font-semibold text-white">
            ₹{finalAmount.toFixed(2)}
          </div>
          {promoValidation && (
            <div className="text-xs text-green-400">
              You save ₹{promoValidation.discountInRupees.toFixed(2)}
            </div>
          )}
        </div>
      </div>

      {/* Pay Button */}
      <Button
        onClick={handlePayment}
        disabled={loading || !razorpayLoaded}
        variant="outline"
        className={cn(
          "w-full bg-background text-foreground border-border hover:bg-accent hover:text-accent-foreground",
          className
        )}
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Processing...
          </>
        ) : (
          buttonText || `Pay ₹${finalAmount.toFixed(2)}`
        )}
      </Button>
    </div>
  )
}
