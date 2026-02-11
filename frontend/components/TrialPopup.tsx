"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Dialog } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Sparkles, Check, X, ShieldCheck } from "lucide-react"
import { toast } from "sonner"

interface TrialPopupProps {
  open: boolean
  onClose: () => void
}

export function TrialPopup({ open, onClose }: TrialPopupProps) {
  const { token, user } = useAuth()
  const [activating, setActivating] = useState(false)
  const [trialDays, setTrialDays] = useState(7) // Default to 7 days

  // Check if user is a lead on mount
  useEffect(() => {
    const checkIfLead = async () => {
      if (!user?.email || !token) {
        return
      }

      try {
        const API_BASE_URL =
          process.env.NEXT_PUBLIC_API_BASE_URL ||
          "https://os-atlas-backend-689708011722.us-central1.run.app"

        const response = await fetch(
          `${API_BASE_URL}/api/leads/check/${encodeURIComponent(user.email)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )

        if (response.ok) {
          const data = await response.json()
          setTrialDays(data.isLead ? 14 : 7)
        }
      } catch (error) {
        console.error("Error checking lead status:", error)
        // Default to 7 days on error
      }
    }

    if (open) {
      checkIfLead()
    }
  }, [open, user?.email, token])

  const handleStartTrialPayment = async () => {
    if (!token) {
      toast.error("Please log in to start trial")
      return
    }

    setActivating(true)
    try {
      const planKey = `trial_${trialDays}days`
      const displayName = `${trialDays}-Day Pro Trial`
      const amount = 1 // 1 Rupee

      // Call backend API to create payment link
      const API_BASE_URL =
        process.env.NEXT_PUBLIC_API_BASE_URL ||
        "https://os-atlas-backend-689708011722.us-central1.run.app"

      const response = await fetch(`${API_BASE_URL}/api/payment-links/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          planKey,
          amount,
          planName: displayName,
          billingPeriod: `${trialDays}days`,
          callbackUrl: window.location.origin + "/iygafbiugaff",
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to create payment link")
      }

      // Store plan info in localStorage so payment-success page can access it
      localStorage.setItem(
        "pending_payment_plan",
        JSON.stringify({
          planKey,
          planName: displayName,
          billingPeriod: `${trialDays}days`,
          amount,
        })
      )

      // Redirect to Razorpay payment link
      if (data.shortUrl) {
        window.location.href = data.shortUrl
      } else {
        toast.error("Payment link created but no URL found.")
      }
    } catch (error: unknown) {
      console.error("Error starting trial payment:", error)
      const message =
        error instanceof Error
          ? error.message
          : "Failed to initiate payment. Please try again."
      toast.error(message)
      setActivating(false)
    }
    // Note: We don't setActivating(false) on success because we are redirecting
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen && !activating) {
      onClose()
    }
  }

  if (!open) return null

  return (
    <Dialog open={open} onOpenChange={handleOpenChange} modal={true}>
      <div className="fixed inset-0 z-[500] flex items-center justify-center p-4">
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
          onClick={() => !activating && onClose()}
        />

        {/* Modal Card */}
        <div className="relative w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden z-[501] animate-in fade-in zoom-in-95 duration-200">
          {/* Close Button */}
          <button
            onClick={onClose}
            disabled={activating}
            className="absolute top-4 right-4 p-2 rounded-full text-zinc-500 hover:text-white hover:bg-zinc-800 transition-colors z-20"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Header Image / Pattern */}
          <div className="h-32 bg-gradient-to-br from-cyan-950/50 via-zinc-900 to-purple-950/50 relative">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(6,182,212,0.15),transparent_60%)]" />
            <div className="absolute -bottom-10 left-1/2 -translate-x-1/2">
              <div className="w-20 h-20 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center shadow-lg transform rotate-3">
                <Sparkles className="w-10 h-10 text-cyan-400" />
              </div>
            </div>
          </div>

          <div className="pt-14 px-8 pb-8 text-center">
            <h2 className="text-2xl font-bold text-white mb-2">
              Unlock the Full Experience
            </h2>
            <p className="text-zinc-400 text-sm mb-8 max-w-sm mx-auto">
              Get {trialDays} days of unrestricted access to professional
              features.
              {trialDays === 14 && (
                <span className="block mt-1 text-cyan-400 font-semibold">
                  🎉 Extended trial for early supporters!
                </span>
              )}
            </p>

            <div className="space-y-4 mb-8 text-left max-w-[300px] mx-auto">
              <div className="flex items-center gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-cyan-500/10 flex items-center justify-center">
                  <Check className="w-3.5 h-3.5 text-cyan-400" />
                </div>
                <span className="text-sm font-medium text-zinc-300">
                  Advanced Analytics & Metrics
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-cyan-500/10 flex items-center justify-center">
                  <Check className="w-3.5 h-3.5 text-cyan-400" />
                </div>
                <span className="text-sm font-medium text-zinc-300">
                  Track & Compare Organizations
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-cyan-500/10 flex items-center justify-center">
                  <Check className="w-3.5 h-3.5 text-cyan-400" />
                </div>
                <span className="text-sm font-medium text-zinc-300">
                  Priority Access to Features
                </span>
              </div>
            </div>

            <Button
              onClick={handleStartTrialPayment}
              disabled={activating}
              className="w-full h-12 bg-white text-black hover:bg-zinc-200 font-bold rounded-xl transition-all shadow-[0_0_20px_-5px_rgba(255,255,255,0.3)] disabled:opacity-50"
            >
              {activating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-black mr-2" />
                  Processing...
                </>
              ) : (
                `Get ${trialDays} Days Trial for ₹1`
              )}
            </Button>

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-zinc-500">
              <ShieldCheck className="w-3 h-3" />
              <span>Secure payment • Cancel anytime</span>
            </div>
          </div>
        </div>
      </div>
    </Dialog>
  )
}
