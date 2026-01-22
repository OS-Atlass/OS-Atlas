import { Sparkles, Lock, Zap, Crown } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "sonner"

interface FeatureLockedProps {
    featureName: string;
    requiredPlan?: "Pro" | "Premium";
}

export function FeatureLocked({ featureName, requiredPlan = "Pro" }: FeatureLockedProps) {
    const { token, refreshUser, user } = useAuth()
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
                await refreshUser()
                // Force reload to update feature access state in parent components
                window.location.reload()

                if (window.localStorage) {
                    const userId = JSON.parse(localStorage.getItem("user") || "{}")._id
                    if (userId) {
                        localStorage.removeItem(`trial_popup_dismissed_${userId}`)
                    }
                }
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

    const canActivateTrial = requiredPlan === "Pro" && user && !user.trialUsed;

    return (
        <div className="flex flex-col items-center justify-center min-h-[70vh] p-4 animate-in fade-in duration-700">
            {/* Minimal Circular Container */}
            <div className="w-16 h-16 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-6">
                <Lock className="w-6 h-6 text-zinc-400" />
            </div>

            {/* Typography */}
            <h2 className="text-2xl font-bold text-white mb-2 tracking-tight">
                {featureName} Locked
            </h2>

            <p className="text-zinc-500 mb-8 max-w-[340px] text-center leading-relaxed">
                This feature is available exclusively on the <span className="text-white font-medium">{requiredPlan}</span> plan.
            </p>

            {/* Conditional Badges & Actions */}
            {canActivateTrial ? (
                <div className="flex flex-col items-center gap-4 w-full max-w-xs">
                    <Button
                        onClick={handleActivateTrial}
                        disabled={activating}
                        className="w-full h-11 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-semibold rounded-full transition-all shadow-[0_0_20px_-5px_rgba(6,182,212,0.5)] border-none"
                    >
                        {activating ? (
                            <>
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-black mr-2" />
                                Activating...
                            </>
                        ) : (
                            <>
                                <Zap className="w-4 h-4 mr-2" />
                                Start 7-Day Free Trial
                            </>
                        )}
                    </Button>
                    <p className="text-xs text-zinc-600">No commitment. Cancel anytime.</p>
                </div>
            ) : requiredPlan === "Premium" ? (
                <div className="flex flex-col items-center gap-4 w-full max-w-xs">
                    <Button className="w-full h-11 bg-gradient-to-r from-amber-200 to-yellow-400 hover:from-amber-300 hover:to-yellow-500 text-black font-bold rounded-full border-none shadow-lg shadow-amber-900/20">
                        <Crown className="w-4 h-4 mr-2 fill-black/20" />
                        Upgrade to Premium
                    </Button>
                </div>
            ) : (
                <Button variant="outline" className="h-11 px-8 rounded-full border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-900">
                    Upgrade to Pro
                </Button>
            )}
        </div>
    )
}
