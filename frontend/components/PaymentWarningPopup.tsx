"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { AlertTriangle, ShieldAlert, WifiOff, RefreshCcw } from "lucide-react"

interface PaymentWarningPopupProps {
    open: boolean
    onConfirm: () => void
    onCancel?: () => void
}

export function PaymentWarningPopup({ open, onConfirm, onCancel }: PaymentWarningPopupProps) {
    const [timeLeft, setTimeLeft] = useState(5)


    useEffect(() => {
        if (open) {
            setTimeLeft(5)
            const timer = setInterval(() => {
                setTimeLeft((prev) => {
                    if (prev <= 1) {
                        clearInterval(timer)
                        return 0
                    }
                    return prev - 1
                })
            }, 1000)
            return () => clearInterval(timer)
        }
    }, [open])

    if (!open) return null

    return (
        <Dialog open={open} onOpenChange={(val) => !val && onCancel && onCancel()}>
            <div className="fixed inset-0 z-[600] flex items-center justify-center p-4">
                {/* Backdrop - block interactions */}
                <div className="fixed inset-0 bg-black/80 backdrop-blur-md" />

                <div className="relative w-full max-w-md bg-zinc-950 border border-yellow-500/20 rounded-2xl shadow-2xl z-[601] overflow-hidden animate-in zoom-in-95 duration-200">

                    {/* Header with Warning Icon */}
                    <div className="bg-gradient-to-b from-yellow-500/10 to-transparent p-6 text-center border-b border-yellow-500/10">
                        <div className="mx-auto w-16 h-16 bg-yellow-500/10 rounded-full flex items-center justify-center mb-4 ring-1 ring-yellow-500/30">
                            <AlertTriangle className="w-8 h-8 text-yellow-500" />
                        </div>
                        <h2 className="text-2xl font-bold text-white tracking-tight">
                            Important Payment Instructions
                        </h2>
                    </div>

                    <div className="p-6 space-y-6">
                        <div className="space-y-4">
                            <div className="flex items-start gap-4 p-4 rounded-xl bg-zinc-900/50 border border-zinc-800">
                                <RefreshCcw className="w-5 h-5 text-zinc-400 mt-0.5 shrink-0" />
                                <div>
                                    <h3 className="text-sm font-semibold text-white">Do Not Refresh</h3>
                                    <p className="text-xs text-zinc-400 mt-1">
                                        Reloading the page during the transaction may verify a failed payment initiated.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start gap-4 p-4 rounded-xl bg-zinc-900/50 border border-zinc-800">
                                <WifiOff className="w-5 h-5 text-zinc-400 mt-0.5 shrink-0" />
                                <div>
                                    <h3 className="text-sm font-semibold text-white">Do Not Go Back</h3>
                                    <p className="text-xs text-zinc-400 mt-1">
                                        Stay on the payment screen until you are automatically redirected.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start gap-4 p-4 rounded-xl bg-zinc-900/50 border border-zinc-800">
                                <ShieldAlert className="w-5 h-5 text-zinc-400 mt-0.5 shrink-0" />
                                <div>
                                    <h3 className="text-sm font-semibold text-white">Security Check</h3>
                                    <p className="text-xs text-zinc-400 mt-1">
                                        You will be redirected to our secure payment gateway (Razorpay).
                                    </p>
                                </div>
                            </div>
                        </div>

                        <Button
                            onClick={onConfirm}
                            disabled={timeLeft > 0}
                            className="w-full h-12 text-base font-bold rounded-xl bg-yellow-500 hover:bg-yellow-400 text-black transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {timeLeft > 0 ? (
                                `Read Instructions (${timeLeft}s)`
                            ) : (
                                "I Understand, Proceed to Pay"
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        </Dialog>
    )
}
