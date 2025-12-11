"use client"

import { useState } from "react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"

interface SubscribeDialogProps {
    isOpen: boolean
    onOpenChange: (open: boolean) => void
}

export function SubscribeDialog({ isOpen, onOpenChange }: SubscribeDialogProps) {
    const [name, setName] = useState("")
    const [email, setEmail] = useState("")
    const [mobile, setMobile] = useState("")
    const [isLoading, setIsLoading] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)

        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api/leads`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name, email, mobile }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.message || 'Something went wrong')
            }

            toast.success("Subscribed successfully!", {
                description: "You'll be the first to know when we launch.",
            })

            // Reset form
            setName("")
            setEmail("")
            setMobile("")
            onOpenChange(false)
        } catch (error: any) {
            toast.error("Subscription failed", {
                description: error.message,
            })
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="w-[95%] rounded-lg sm:max-w-[425px] bg-black/80 border-white/20 text-white backdrop-blur-2xl shadow-[0_0_50px_-10px_rgba(255,255,255,0.1)]">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-light tracking-[0.2em] text-center text-white">SUBSCRIBE</DialogTitle>
                    <DialogDescription className="text-gray-400 text-center tracking-wide">
                        Join our waitlist to get early access and updates.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="grid gap-6 py-6">
                    <div className="grid gap-4">
                        <div className="relative group">
                            <div className="absolute -inset-0.5 bg-gradient-to-r from-gray-600 to-gray-400 rounded-lg blur opacity-20 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
                            <Input
                                id="name"
                                placeholder="Name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="relative bg-black/50 border-white/10 text-white placeholder:text-gray-500 focus-visible:ring-white/50 focus-visible:border-white transition-all duration-300"
                                required
                            />
                        </div>
                        <div className="relative group">
                            <div className="absolute -inset-0.5 bg-gradient-to-r from-gray-600 to-gray-400 rounded-lg blur opacity-20 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
                            <Input
                                id="email"
                                type="email"
                                placeholder="Email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="relative bg-black/50 border-white/10 text-white placeholder:text-gray-500 focus-visible:ring-white/50 focus-visible:border-white transition-all duration-300"
                                required
                            />
                        </div>
                        <div className="relative group">
                            <div className="absolute -inset-0.5 bg-gradient-to-r from-gray-600 to-gray-400 rounded-lg blur opacity-20 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
                            <Input
                                id="mobile"
                                type="tel"
                                placeholder="Mobile Number"
                                value={mobile}
                                onChange={(e) => setMobile(e.target.value)}
                                className="relative bg-black/50 border-white/10 text-white placeholder:text-gray-500 focus-visible:ring-white/50 focus-visible:border-white transition-all duration-300"
                                required
                            />
                        </div>
                    </div>
                    <Button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-white text-black hover:bg-gray-200 tracking-widest transition-all duration-300 shadow-[0_0_20px_rgba(255,255,255,0.1)] hover:shadow-[0_0_30px_rgba(255,255,255,0.3)] border border-white/20"
                    >
                        {isLoading ? "SUBSCRIBING..." : "SUBSCRIBE"}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    )
}
