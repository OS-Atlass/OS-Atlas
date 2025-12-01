"use client"

import dynamic from "next/dynamic"
import Navbar from "./Navbar"
import Footer from "@/components/GlobalFooter"

// Lazy load ActiveProgramsBanner since it's not critical for initial render
const ActiveProgramsBanner = dynamic(
  () => import("@/components/ActiveProgramsBanner"),
  {
    ssr: false, // Don't render on server since it uses sessionStorage
  }
)

export default function LandingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Optimized Static Background - Brand Purple Theme */}
      <div className="fixed inset-0 bg-gradient-to-b from-background via-background to-background dark:from-[#0F0B18] dark:via-[#1A1528] dark:to-[#271E37] -z-10" />

      {/* Static Radial Gradients for Depth - Purple (no animation) */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_20%_30%,rgba(138,111,160,0.05),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_20%_30%,rgba(138,111,160,0.15),transparent_60%)] -z-10" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_80%_70%,rgba(83,63,103,0.05),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_80%_70%,rgba(83,63,103,0.15),transparent_60%)] -z-10" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(138,111,160,0.05),transparent_70%)] dark:bg-[radial-gradient(ellipse_at_50%_50%,rgba(15,11,24,0.3),transparent_70%)] -z-10" />

      {/* Static Decorative Elements (replaced animated ones) */}
      <div className="fixed top-0 left-0 w-full h-1/2 bg-gradient-to-br from-[#8A6FA0]/10 via-[#533F67]/5 to-transparent dark:from-[#533F67]/20 dark:via-[#8A6FA0]/15 dark:to-transparent rounded-b-[50%] blur-3xl -z-10" />
      <div className="fixed bottom-0 right-0 w-full h-1/2 bg-gradient-to-tl from-[#533F67]/10 via-[#8A6FA0]/5 to-transparent dark:from-[#8A6FA0]/20 dark:via-[#533F67]/15 dark:to-transparent rounded-t-[50%] blur-3xl -z-10" />

      {/* Content */}
      <div className="relative z-0 flex flex-col min-h-screen">
        <Navbar />
        <div className="pt-16">
          <ActiveProgramsBanner />
        </div>
        <main className="flex-1">{children}</main>
        <Footer />
      </div>
    </div>
  )
}
