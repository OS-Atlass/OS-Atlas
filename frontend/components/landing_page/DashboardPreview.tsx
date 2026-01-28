"use client"

import React, { useRef } from "react"
import {
  motion,
  useScroll,
  useTransform,
  useMotionValueEvent,
} from "framer-motion"

export const DashboardPreview = () => {
  const containerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const hasScrolledDown = useRef(false)
  const { scrollY } = useScroll()

  // As user scrolls from 0 to 300px, straighten the dashboard from 12deg to 0deg
  const rotateX = useTransform(scrollY, [0, 300], [12, 0])
  const scale = useTransform(scrollY, [0, 300], [0.95, 1])
  const y = useTransform(scrollY, [0, 300], [0, 0])
  const opacity = useTransform(scrollY, [0, 300], [0.5, 1])

  // Reset video when scrolling back to top
  useMotionValueEvent(scrollY, "change", (latest) => {
    if (latest > 100) {
      hasScrolledDown.current = true
    } else if (latest < 10 && hasScrolledDown.current) {
      if (videoRef.current) {
        videoRef.current.currentTime = 0
        videoRef.current.play()
      }
      hasScrolledDown.current = false
    }
  })

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-6xl mx-auto perspective-[2000px]"
    >
      <motion.div
        style={{
          rotateX,
          scale,
          y,
          opacity,
          transformStyle: "preserve-3d",
        }}
        className="relative z-20 rounded-2xl border border-white/10 bg-[#050505]/80 backdrop-blur-3xl shadow-2xl overflow-hidden"
      >
        {/* Decorative Top Bar */}
        <div className="flex items-center gap-2 px-6 py-4 border-b border-white/5 bg-white/5">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500/50" />
            <div className="w-3 h-3 rounded-full bg-amber-500/50" />
            <div className="w-3 h-3 rounded-full bg-emerald-500/50" />
          </div>
          <div className="mx-auto text-[10px] text-white/20 font-medium tracking-widest uppercase">
            OS-Atlas Intelligence Dashboards
          </div>
        </div>

        <div className="relative w-full h-auto bg-black/50">
          <video
            ref={videoRef}
            src="/videos/DemoVdeo.mp4"
            autoPlay
            muted
            loop
            playsInline
            className="w-full h-auto block"
          />
        </div>

        {/* Gloss Overlay */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-transparent via-white/5 to-transparent opacity-30" />
      </motion.div>

      {/* Background Glows for the Dashboard */}
      <div className="absolute -top-20 -left-20 w-64 h-64 bg-cyan-500/20 blur-[100px] rounded-full z-10" />
      <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-purple-500/20 blur-[100px] rounded-full z-10" />
    </div>
  )
}
