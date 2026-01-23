"use client"

import React from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ArrowRight } from "lucide-react"

export function CTASection() {
  const router = useRouter()

  return (
    <section className="relative w-full py-32 md:py-40 overflow-hidden flex flex-col items-center justify-center">
      <div className="absolute top-[10%] md:top-[15%] left-1/2 -translate-x-1/2 w-[500%] md:w-[500%] aspect-square bg-black rounded-full border-t border-white/40 shadow-[0_-20px_100px_rgba(255,255,255,0.15),inset_0_0_40px_rgba(255,255,255,0.2)] z-0" />
      <div className="absolute top-[10%] md:top-[15%] left-1/2 -translate-x-1/2 w-[60%] md:w-[40%] h-[150px] bg-white/10 blur-[80px] rounded-full z-0 pointer-events-none mix-blend-screen" />

      {/* Content covers the planet surface */}
      <div className="relative z-10 container mx-auto px-4 text-center mt-0">
        <h2 className="text-3xl md:text-5xl font-semibold text-white tracking-tight mb-8 leading-[1.1]">
          Unlock the full potential of <br className="hidden md:block" />
          open source collaboration <br className="hidden md:block" />
          and mentorship
        </h2>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button
            onClick={() => router.push("/dashboard")}
            className="rounded-full bg-white text-black hover:bg-zinc-200 px-8 py-6 text-base font-semibold transition-all hover:scale-105"
          >
            Start Tracking
          </Button>

          <Button
            onClick={() => router.push("/landing/organizations")}
            className="rounded-full border border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white px-8 py-6 text-base font-medium backdrop-blur-sm transition-all hover:scale-105"
          >
            Explore organizations <ArrowRight className="ml-2 w-4 h-4" />
          </Button>
        </div>
      </div>
    </section>
  )
}
