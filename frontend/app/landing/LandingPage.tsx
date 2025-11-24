"use client"

import Hero from "./Hero"
import About from "./About"
import Features from "./Features"
import LandingCTA from "./CTA"
import ActiveProgramsBanner from "@/components/ActiveProgramsBanner"

export default function LandingPage() {
  return (
    <>
      <ActiveProgramsBanner />
      <Hero />
      <About />
      <Features />
      <LandingCTA />
    </>
  )
}
