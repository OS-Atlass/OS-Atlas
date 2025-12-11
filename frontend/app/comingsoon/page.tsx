"use client"

import Beams from "@/components/Beams"
import ClickSpark from "@/components/ClickSpark"
import ComingSoonFooter from "@/components/ComingSoonFooter"
import { SubscribeDialog } from "@/components/SubscribeDialog"
import { useState } from "react"
import HeroSection from "@/components/HeroSection"
import FeaturesSection from "@/components/FeaturesSection"

export default function ComingSoonPage() {
  const [isSubscribeOpen, setIsSubscribeOpen] = useState(false)

  return (
    <ClickSpark
      sparkColor='#fff'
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
