"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Navbar } from "@/components/landing_page/Navbar"
import { Footer } from "@/components/landing_page/Footer"
import { HeroSection } from "@/components/landing_page/HeroSection"
import { Programs } from "@/components/landing_page/Programs"
import Timeline from "@/components/landing_page/Timeline"
import { Features } from "@/components/landing_page/Features"
import { CTASection } from "@/components/landing_page/CTASection"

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
    <div className="min-h-screen bg-black relative overflow-hidden selection:bg-cyan-500/30">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-cyan-500/10 blur-[120px] rounded-full opacity-50" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-500/5 blur-[100px] rounded-full opacity-30" />
      </div>

      {/* Content */}
      <div className="relative z-10">
        <Navbar />
        <HeroSection />
        <Features />
        <Programs />
        <Timeline />
        <CTASection />
        {/* <Newsletter /> */}
        <Footer />
      </div>
    </div>
  )
}
