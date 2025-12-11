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
    const [isLoading, setIsLoading] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)

        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 1000))

        setIsLoading(false)
        onOpenChange(false)
        toast.success("Subscribed successfully!", {
            description: "You'll be the first to know when we launch.",
        })

        // Reset form
        setName("")
        setEmail("")
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px] bg-black/80 border-blue-500/20 text-white backdrop-blur-2xl shadow-[0_0_50px_-10px_rgba(37,99,235,0.3)]">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-light tracking-[0.2em] text-center text-blue-100">SUBSCRIBE</DialogTitle>
                    <DialogDescription className="text-blue-200/60 text-center tracking-wide">
                        Join our waitlist to get early access and updates.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="grid gap-6 py-6">
                    <div className="grid gap-4">
                        <div className="relative group">
                            <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-600 to-blue-400 rounded-lg blur opacity-20 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
                            <Input
                                id="name"
                                placeholder="Name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="relative bg-black/50 border-white/10 text-white placeholder:text-gray-500 focus-visible:ring-blue-500/50 focus-visible:border-blue-500 transition-all duration-300"
                                required
                            />
                        </div>
                        <div className="relative group">
                            <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-600 to-blue-400 rounded-lg blur opacity-20 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
                            <Input
                                id="email"
                                type="email"
                                placeholder="Email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="relative bg-black/50 border-white/10 text-white placeholder:text-gray-500 focus-visible:ring-blue-500/50 focus-visible:border-blue-500 transition-all duration-300"
                                required
                            />
                        </div>
                    </div>
                    <Button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white tracking-widest transition-all duration-300 shadow-[0_0_20px_rgba(37,99,235,0.3)] hover:shadow-[0_0_30px_rgba(37,99,235,0.5)] border border-blue-400/20"
                    >
                        {isLoading ? "SUBSCRIBING..." : "SUBSCRIBE"}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    )
}
