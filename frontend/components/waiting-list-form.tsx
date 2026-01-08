"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { API_BASE_URL } from "@/lib/api"
import { Loader2, ArrowRight } from "lucide-react"
import ShinyText from "./ShinyText"

export function WaitingListForm() {
  const [loading, setLoading] = useState(false)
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
        toast.success("Success!", {
          description:
            "You've been added to the waiting list. Your 7-day bonus is secured!",
        })
        setFormData({ name: "", email: "", mobile: "" })
      } else {
        toast.error("Uh oh!", {
          description:
            data.message || "Something went wrong. Please try again.",
        })
      }
    } catch (error) {
      toast.error("Connection Error", {
        description:
          "Failed to connect to the server. Please check your internet.",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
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
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          required
          className="dark:bg-white/5 border-white/10 h-11 focus-visible:border-white/30 focus-visible:ring-white/10 placeholder:text-neutral-500"
        />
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
          onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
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
  )
}
