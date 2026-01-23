"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { CheckCircle2, Loader2, PlayCircle } from "lucide-react"
import { toast } from "sonner"
import { Navbar } from "@/components/landing_page/Navbar"
import { Footer } from "@/components/landing_page/Footer"

function VerificationContent() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const { isAuthenticated, token, refreshUser, loading: authLoading } = useAuth()
    const [isVerifying, setIsVerifying] = useState(false)
    const [isSuccess, setIsSuccess] = useState(false)

    const paymentId = searchParams.get("razorpay_payment_id")

    useEffect(() => {
        if (!authLoading && !isAuthenticated) {
            // Allow brief moment for auth to stabilize, but if truly not logged in, redirect
            // Ideally we'd redirect to login, but let's see if we can just show a message first
            // toast.error("Please log in to verify payment")
        }
    }, [authLoading, isAuthenticated])

    const handleVerify = async () => {
        if (!paymentId) {
            toast.error("No payment ID found. Please verify you completed the payment.")
            return
        }

        if (!token) {
            toast.error("Authentication required. Please log in.")
            return
        }

        setIsVerifying(true)

        try {
            const API_BASE_URL =
                process.env.NEXT_PUBLIC_API_BASE_URL ||
                "https://os-atlas-backend-689708011722.us-central1.run.app"

            const response = await fetch(`${API_BASE_URL}/user/activate-trial-payment`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    razorpayPaymentId: paymentId
                }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.message || "Activation failed")
            }

            await refreshUser()
            setIsSuccess(true)
            toast.success("Trial Activated Successfully! 🎉")

            // Optional: Redirect after delay
            setTimeout(() => {
                router.push("/dashboard")
            }, 3000)

        } catch (error: any) {
            console.error("Verification failed:", error)
            toast.error(error.message || "Failed to verify payment")
        } finally {
            setIsVerifying(false)
        }
    }

    if (isSuccess) {
        return (
            <div className="flex flex-col items-center justify-center p-8 text-center space-y-6 animate-in fade-in zoom-in-95 duration-500">
                <div className="w-24 h-24 bg-green-500/10 rounded-full flex items-center justify-center mb-4 border border-green-500/20">
                    <CheckCircle2 className="w-12 h-12 text-green-500" />
                </div>
                <h1 className="text-3xl font-bold text-white">Payment Successful!</h1>
                <p className="text-zinc-400 max-w-md">
                    Congratulations! Your 7-Day Pro Trial has started. You now have full access to all premium features.
                </p>
                <div className="pt-8">
                    <Button
                        onClick={() => router.push("/dashboard")}
                        className="h-12 px-8 bg-green-600 hover:bg-green-500 text-white rounded-xl font-bold text-lg shadow-[0_0_20px_rgba(34,197,94,0.3)] transition-all transform hover:scale-105"
                    >
                        Go to Dashboard
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <div className="flex flex-col items-center justify-center p-8 text-center space-y-6">
            <div className="w-20 h-20 bg-cyan-500/10 rounded-full flex items-center justify-center mb-4 border border-cyan-500/20 animate-pulse">
                <PlayCircle className="w-10 h-10 text-cyan-400" />
            </div>

            <h1 className="text-3xl font-bold text-white">Complete & Start Trial</h1>
            <p className="text-zinc-400 max-w-md">
                Payment verified on gateway. Click below to activate your trial instantly on OS Atlas.
            </p>

            <div className="pt-8">
                <Button
                    onClick={handleVerify}
                    disabled={isVerifying || !paymentId}
                    className="h-14 px-10 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white rounded-xl font-bold text-lg shadow-[0_0_30px_rgba(6,182,212,0.4)] transition-all transform hover:scale-105 disabled:opacity-50 disabled:transform-none"
                >
                    {isVerifying ? (
                        <>
                            <Loader2 className="w-5 h-5 mr-3 animate-spin" />
                            Verifying...
                        </>
                    ) : (
                        "Verify & Start Trial"
                    )}
                </Button>
            </div>
            {!paymentId && (
                <p className="text-red-400 text-sm bg-red-500/10 px-4 py-2 rounded-lg border border-red-500/20">
                    ⚠️ No Payment ID found. Please try paying again.
                </p>
            )}
        </div>
    )
}

export default function VerifyPage() {
    return (
        <>
            <Navbar />
            <div className="min-h-screen bg-black relative flex items-center justify-center overflow-hidden">
                {/* Background Elements */}
                <div className="absolute inset-0 z-0">
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-cyan-500/10 blur-[120px] rounded-full opacity-40" />
                </div>

                <div className="relative z-10 w-full max-w-2xl px-4">
                    <Card className="bg-zinc-900/60 backdrop-blur-xl border-zinc-800 shadow-2xl">
                        <CardContent className="p-0">
                            <Suspense fallback={<div className="p-20 text-center text-zinc-500">Loading...</div>}>
                                <VerificationContent />
                            </Suspense>
                        </CardContent>
                    </Card>
                </div>
            </div>
            <Footer />
        </>
    )
}
