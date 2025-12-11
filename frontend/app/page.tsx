"use client"

import Beams from "@/components/Beams"
import ClickSpark from "@/components/ClickSpark"
import ComingSoonFooter from "@/components/ComingSoonFooter"
import { SubscribeDialog } from "@/components/SubscribeDialog"
import { useState, useEffect } from "react"
import HeroSection from "@/components/HeroSection"
import FeaturesSection from "@/components/FeaturesSection"
import { useRouter } from "next/navigation"

export default function Home() {
  const [isSubscribeOpen, setIsSubscribeOpen] = useState(false)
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
    <ClickSpark
      sparkColor="#fff"
      sparkSize={10}
      sparkRadius={15}
      sparkCount={8}
      duration={400}
    >
      <div className="relative h-screen w-full overflow-y-scroll snap-y snap-mandatory scroll-smooth">
        <div className="fixed inset-0 bg-black z-[-2]" />
        {/* Beams Background */}
        <div className="fixed inset-0 z-[-1] opacity-60 pointer-events-none">
          <Beams
            beamWidth={2}
            beamHeight={15}
            beamNumber={12}
            lightColor="#ffffff"
            speed={2}
            noiseIntensity={1.75}
            scale={0.2}
            rotation={20} // Adjusted for diagonal effect
          />
        </div>

        <HeroSection setIsSubscribeOpen={setIsSubscribeOpen} />

        {/* Features Section */}
        <FeaturesSection />

        <SubscribeDialog
          isOpen={isSubscribeOpen}
          onOpenChange={setIsSubscribeOpen}
        />

        <ComingSoonFooter />
      </div>
    </ClickSpark>
  )
}
