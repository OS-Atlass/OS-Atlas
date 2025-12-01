"use client"

import dynamic from "next/dynamic"
import Hero from "./Hero"
import ActiveProgramsBanner from "@/components/ActiveProgramsBanner"

// Lazy load below-the-fold components for better initial load performance
const About = dynamic(() => import("./About"), {
  loading: () => <div className="min-h-[600px]" />, // Prevent layout shift
})

const Features = dynamic(() => import("./Features"), {
  loading: () => <div className="min-h-[400px]" />,
})

const LandingCTA = dynamic(() => import("./CTA"), {
  loading: () => <div className="min-h-[300px]" />,
})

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
