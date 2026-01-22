"use client"

import { useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Sparkles, Zap, TrendingUp, Award, X } from "lucide-react"
import { toast } from "sonner"

interface TrialPopupProps {
  open: boolean
  onClose: () => void
}

export function TrialPopup({ open, onClose }: TrialPopupProps) {
  const { token, refreshUser } = useAuth()
  const [activating, setActivating] = useState(false)

  const handleActivateTrial = async () => {
    if (!token) {
      toast.error("Please log in to activate trial")
      return
    }

    setActivating(true)
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "https://os-atlas-backend-689708011722.us-central1.run.app"}/user/activate-trial`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      )

      const data = await response.json()

      if (response.ok) {
        toast.success("🎉 Trial Activated!", {
          description: "You now have 7 days of Pro access. Enjoy all premium features!",
          duration: 5000,
        })
        await refreshUser() // Refresh user data to update subscription status
        // Clear dismissal flag since trial is now activated
        if (window.localStorage) {
          const userId = JSON.parse(localStorage.getItem("user") || "{}")._id
          if (userId) {
            localStorage.removeItem(`trial_popup_dismissed_${userId}`)
          }
        }
        onClose()
      } else {
        toast.error(data.message || "Failed to activate trial")
      }
    } catch (error) {
      console.error("Error activating trial:", error)
      toast.error("Failed to activate trial. Please try again.")
    } finally {
      setActivating(false)
    }
  }



  // Prevent closing the popup by clicking outside or pressing escape
  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen && !activating) {
      // Don't allow closing unless activating
      // This maintains the modal behavior as required
      return;
    }
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange} modal={true}>
      <div className="fixed inset-0 z-[500] flex items-center justify-center p-4">
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <div className="sm:max-w-2xl bg-black border border-white/10 text-white overflow-hidden p-0 rounded-lg shadow-lg relative z-[501] w-full max-w-lg translate-x-0 translate-y-0">
          {/* Background gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 via-transparent to-purple-500/10 pointer-events-none" />

          <div className="relative p-8 pt-8">
            <DialogHeader className="space-y-4 text-center">
              <div className="mx-auto w-16 h-16 bg-gradient-to-br from-cyan-500/20 to-purple-500/20 rounded-2xl flex items-center justify-center border border-cyan-500/30">
                <Sparkles className="w-8 h-8 text-cyan-400" />
              </div>

              <DialogTitle className="text-3xl font-bold">
                <span className="bg-gradient-to-r from-cyan-400 via-white to-purple-400 bg-clip-text text-transparent">
                  Start Your 7-Day Free Trial!
                </span>
              </DialogTitle>

              <DialogDescription className="text-zinc-400 text-base">
                Unlock all Pro features for 7 days, completely free. No credit card required.
              </DialogDescription>
            </DialogHeader>

            {/* Features Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-8">
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-cyan-500/30 transition-colors">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-cyan-500/10 rounded-lg border border-cyan-500/20">
                    <TrendingUp className="w-5 h-5 text-cyan-400" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-white mb-1">Advanced Analytics</h4>
                    <p className="text-sm text-zinc-500">Track your GitHub contributions and performance metrics</p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-purple-500/30 transition-colors">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-purple-500/10 rounded-lg border border-purple-500/20">
                    <Zap className="w-5 h-5 text-purple-400" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-white mb-1">Priority Access</h4>
                    <p className="text-sm text-zinc-500">Get early access to new features and updates</p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-emerald-500/30 transition-colors">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                    <Award className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-white mb-1">Enhanced Statistics</h4>
                    <p className="text-sm text-zinc-500">Detailed insights about organizations and programs</p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-amber-500/30 transition-colors">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-amber-500/10 rounded-lg border border-amber-500/20">
                    <Sparkles className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-white mb-1">All Free Features</h4>
                    <p className="text-sm text-zinc-500">Plus Organizations, Timeline, Programs & Wishlist</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Trial Info Banner */}
            <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-cyan-500/10 to-purple-500/10 border border-cyan-500/20">
              <p className="text-center text-sm text-zinc-300">
                ✨ <span className="font-semibold text-white">7 days of Pro access</span> • No payment required • Cancel anytime
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-3">
              <Button
                onClick={handleActivateTrial}
                disabled={activating}
                className="w-full h-12 bg-gradient-to-r from-cyan-500 to-purple-500 hover:from-cyan-600 hover:to-purple-600 text-white font-bold text-base rounded-xl shadow-[0_0_30px_rgba(6,182,212,0.3)] hover:shadow-[0_0_40px_rgba(6,182,212,0.5)] transition-all duration-300"
              >
                {activating ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2" />
                    Activating Trial...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 mr-2" />
                    Start My 7-Day Free Trial
                  </>
                )}
              </Button>
            </div>

            <p className="text-center text-xs text-zinc-600 mt-4">
              No commitment. Cancel anytime during your trial.
            </p>
          </div>
        </div>
      </div>
    </Dialog>
  )
}
