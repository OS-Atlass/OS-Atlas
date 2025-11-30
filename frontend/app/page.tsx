"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import Navbar from "./landing/Navbar"
import Footer from "@/components/GlobalFooter"
import GalaxyWrapper from "./landing/GalaxyWrapper"
import StarryNight from "./landing/StarryNight"
import ActiveProgramsBanner from "@/components/ActiveProgramsBanner"
import Hero from "./landing/Hero"
import About from "./landing/About"
import Features from "./landing/Features"
import LandingCTA from "./landing/CTA"

export default function Home() {
  const router = useRouter()

  // Handle OAuth callback redirects from root path
  useEffect(() => {
    if (typeof window === "undefined") return

    // Check if there's an OAuth callback in the hash (Supabase redirects to root with hash)
    const hash = window.location.hash

    // If there's any hash (even empty #), redirect to callback page
    // This handles cases where Supabase redirects to root with hash
    if (hash) {
      // Extract query params if any, and preserve them
      const searchParams = new URLSearchParams(window.location.search)

      // Build redirect URL to /auth/callback with hash and any existing query params
      const redirectUrl = `/auth/callback${searchParams.toString() ? `?${searchParams.toString()}` : ""}${hash}`
      router.replace(redirectUrl)
      return
    }

    // Also check if we're coming from an OAuth flow (check for OAuth-related query params)
    const searchParams = new URLSearchParams(window.location.search)
    if (
      searchParams.has("code") ||
      searchParams.has("error") ||
      searchParams.has("error_description")
    ) {
      const redirectUrl = `/auth/callback?${searchParams.toString()}`
      router.replace(redirectUrl)
      return
    }
  }, [router])
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Starry Night Background */}
      <div className="fixed inset-0 -z-30">
        <StarryNight />
      </div>

      {/* Full Page Galaxy Background */}
      <div className="fixed inset-0 -z-20">
        <GalaxyWrapper />
      </div>

      {/* Unified Background with Gradient - Brand Purple Theme */}
      <div className="fixed inset-0 bg-gradient-to-b from-background via-background to-background dark:from-[#0F0B18] dark:via-[#1A1528] dark:to-[#271E37] -z-10" />

      {/* Flowing Organic Shapes - Purple */}
      <motion.div
        animate={{
          scale: [1, 1.1, 1],
          opacity: [0.1, 0.2, 0.1],
        }}
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="fixed top-0 left-0 w-full h-1/2 bg-gradient-to-br from-[#8A6FA0]/10 via-[#533F67]/5 to-transparent dark:from-[#533F67]/20 dark:via-[#8A6FA0]/15 dark:to-transparent rounded-b-[50%] blur-3xl -z-10"
      />
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.1, 0.2, 0.1],
        }}
        transition={{
          duration: 15,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="fixed bottom-0 right-0 w-full h-1/2 bg-gradient-to-tl from-[#533F67]/10 via-[#8A6FA0]/5 to-transparent dark:from-[#8A6FA0]/20 dark:via-[#533F67]/15 dark:to-transparent rounded-t-[50%] blur-3xl -z-10"
      />

      {/* Radial Gradients for Depth - Purple */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_20%_30%,rgba(138,111,160,0.05),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_20%_30%,rgba(138,111,160,0.15),transparent_60%)] -z-10" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_80%_70%,rgba(83,63,103,0.05),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_80%_70%,rgba(83,63,103,0.15),transparent_60%)] -z-10" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(138,111,160,0.05),transparent_70%)] dark:bg-[radial-gradient(ellipse_at_50%_50%,rgba(15,11,24,0.3),transparent_70%)] -z-10" />

      {/* Floating Elements - Purple */}
      <motion.div
        animate={{
          y: [0, -30, 0],
          x: [0, 20, 0],
          rotate: [0, 10, 0],
          scale: [1, 1.1, 1],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="fixed top-20 left-10 w-32 h-32 bg-gradient-to-br from-[#8A6FA0]/10 to-[#533F67]/5 dark:from-[#8A6FA0]/25 dark:to-[#533F67]/20 rounded-full blur-2xl -z-10"
      />
      <motion.div
        animate={{
          y: [0, 30, 0],
          x: [0, -20, 0],
          rotate: [0, -10, 0],
          scale: [1, 1.15, 1],
        }}
        transition={{
          duration: 10,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="fixed bottom-20 right-10 w-40 h-40 bg-gradient-to-br from-[#533F67]/10 to-background/50 dark:from-[#533F67]/25 dark:to-[#1A1528]/20 rounded-full blur-2xl -z-10"
      />
      <motion.div
        animate={{
          y: [0, -25, 0],
          x: [0, 15, 0],
          rotate: [0, 15, 0],
        }}
        transition={{
          duration: 7,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="fixed top-1/2 right-1/4 w-24 h-24 bg-gradient-to-br from-[#8A6FA0]/10 to-[#B899D6]/5 dark:from-[#8A6FA0]/20 dark:to-[#B899D6]/15 rounded-full blur-xl -z-10"
      />
      <motion.div
        animate={{
          y: [0, 25, 0],
          x: [0, -15, 0],
          rotate: [0, -15, 0],
        }}
        transition={{
          duration: 9,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="fixed top-1/3 left-1/4 w-28 h-28 bg-gradient-to-br from-[#8A6FA0]/10 to-[#B899D6]/5 dark:from-[#8A6FA0]/20 dark:to-[#B899D6]/15 rounded-full blur-xl -z-10"
      />

      {/* Content */}
      <div className="relative z-0 flex flex-col min-h-screen">
        <Navbar />
        <div className="pt-16">
          <ActiveProgramsBanner />
        </div>
        <main className="flex-1">
          <Hero />
          <About />
          <Features />
          <LandingCTA />
        </main>
        <Footer />
      </div>
    </div>
  )
}
