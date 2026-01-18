"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import { API_BASE_URL } from "@/lib/api"
import { Loader2, ArrowRight, PartyPopper } from "lucide-react"
import ShinyText from "./ShinyText"

import { motion, AnimatePresence } from "framer-motion"

export function WaitingListForm() {
  const [loading, setLoading] = useState(false)
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    mobile: "",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}/api/leads`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (response.ok) {
        setShowSuccessModal(true)
        setFormData({ name: "", email: "", mobile: "" })
        toast.success("Success!", {
          description:
            "You've been added to the waiting list. Your 7-day bonus is secured!",
        })
      } else {
        toast.error("Uh oh!", {
          description:
            data.message || "Something went wrong. Please try again.",
        })
      }
    } catch {
      toast.error("Connection Error", {
        description:
          "Failed to connect to the server. Please check your internet.",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="mb-2 text-center">
          <ShinyText
            text="7 Days Extra Pro Trial for Waitlist Members Only"
            disabled={false}
            speed={3}
            className="text-xs font-bold uppercase tracking-widest"
            color="#a3a3a3"
            shineColor="#ffffff"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="name" className="text-neutral-300">
            Full Name
          </Label>
          <Input
            id="name"
            placeholder="John Doe"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
            className="dark:bg-white/5 border-white/10 h-11 focus-visible:border-white/30 focus-visible:ring-white/10 placeholder:text-neutral-500"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email" className="text-neutral-300">
            Email Address
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="john@example.com"
            value={formData.email}
            onChange={(e) =>
              setFormData({ ...formData, email: e.target.value })
            }
            required
            className="dark:bg-white/5 border-white/10 h-11 focus-visible:border-white/30 focus-visible:ring-white/10 placeholder:text-neutral-500"
          />
          <p className="text-[11px] text-neutral-500 font-medium">
            * Please use the email linked to your GitHub account.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="mobile" className="text-neutral-300">
            Phone Number
          </Label>
          <Input
            id="mobile"
            type="tel"
            placeholder="+1 (555) 000-0000"
            value={formData.mobile}
            onChange={(e) =>
              setFormData({ ...formData, mobile: e.target.value })
            }
            required
            className="dark:bg-white/5 border-white/10 h-11 focus-visible:border-white/30 focus-visible:ring-white/10 placeholder:text-neutral-500"
          />
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="w-full h-12 bg-white text-black hover:bg-neutral-200 font-bold rounded-xl transition-all duration-300 shadow-lg shadow-white/10 group"
        >
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <>
              Reserve My Spot
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </>
          )}
        </Button>
      </form>

      <Dialog open={showSuccessModal} onOpenChange={setShowSuccessModal}>
        <DialogContent className="sm:max-w-md p-0 border-none bg-transparent shadow-none !animate-none">
          <AnimatePresence>
            {showSuccessModal && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.8, y: 20 }}
                transition={{
                  type: "spring",
                  stiffness: 300,
                  damping: 25,
                }}
                className="relative border border-white/10 bg-black/90 backdrop-blur-xl text-white p-6 rounded-lg shadow-2xl"
              >
                <DialogHeader className="flex flex-col items-center justify-center space-y-4 pt-4">
                  <div className="rounded-full bg-gradient-to-tr from-green-400 to-emerald-600 p-3 shadow-lg shadow-green-500/20">
                    <PartyPopper className="h-8 w-8 text-white" />
                  </div>
                  <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-white to-neutral-400 bg-clip-text text-transparent uppercase tracking-tight text-center">
                    Congratulations!
                  </DialogTitle>
                  <DialogDescription className="text-center text-neutral-400 text-base">
                    You&apos;ve successfully secured your spot on the waiting
                    list.
                  </DialogDescription>
                </DialogHeader>
                <div className="flex flex-col items-center space-y-4 py-4">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-4 w-full text-center">
                    <p className="text-sm font-medium text-neutral-300">
                      Your{" "}
                      <span className="text-emerald-400 font-bold">
                        7-Day Free Pro Trial
                      </span>{" "}
                      bonus has been activated and linked to your email.
                    </p>
                  </div>
                  <p className="text-xs text-neutral-500 max-w-[80%] text-center">
                    We&apos;ll notify you immediately when OS Atlas goes live on
                    Jan 12, 2026.
                  </p>
                </div>
                <div className="flex justify-center pb-2">
                  <Button
                    onClick={() => setShowSuccessModal(false)}
                    className="w-full bg-white text-black hover:bg-neutral-200 font-bold rounded-xl"
                  >
                    Got it
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </DialogContent>
      </Dialog>
    </>
  )
}
