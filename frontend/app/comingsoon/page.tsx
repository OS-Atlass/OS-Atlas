"use client"

import { useEffect, useRef } from "react"
import anime from "animejs"
import NextImage from "next/image"
import DotGrid from "@/components/DotGrid"
import PillNav from "@/components/PillNav"
import { SubscribeDialog } from "@/components/SubscribeDialog"
import { useState } from "react"

export default function ComingSoonPage() {
  const textRef = useRef<HTMLDivElement>(null)
  const subTextRef = useRef<HTMLDivElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)
  const rimRef = useRef<HTMLDivElement>(null)
  const [isSubscribeOpen, setIsSubscribeOpen] = useState(false)

  useEffect(() => {
    // Text reveal animation
    if (textRef.current) {
      anime({
        targets: textRef.current.querySelectorAll(".letter"),
        opacity: [0, 1],
        translateY: [20, 0],
        delay: anime.stagger(100, { start: 500 }),
        duration: 1500,
        easing: "easeOutExpo",
      })
    }

    if (subTextRef.current) {
      anime({
        targets: subTextRef.current,
        opacity: [0, 1],
        translateY: [20, 0],
        delay: 1500,
        duration: 1500,
        easing: "easeOutExpo",
      })
    }

    // Pulse animation for the glow
    if (glowRef.current) {
      anime({
        targets: glowRef.current,
        opacity: [0.4, 0.6, 0.4],
        scale: [1, 1.1, 1],
        duration: 4000,
        easing: "easeInOutSine",
        loop: true,
      })
    }

    // Subtle pulse for the rim light
    if (rimRef.current) {
      anime({
        targets: rimRef.current,
        opacity: [0.8, 1, 0.8],
        duration: 5000,
        easing: "easeInOutSine",
        loop: true,
      })
    }
  }, [])

  return (
    <div className="relative min-h-screen w-full bg-black flex flex-col items-center justify-center overflow-hidden">
      <PillNav
        items={[
          {
            label: "Subscribe",
            href: "#",
            onClick: () => setIsSubscribeOpen(true),
          },
        ]}
        baseColor="#000"
        pillColor="#fff"
        hoveredPillTextColor="#fff"
        pillTextColor="#000"
      />
      <SubscribeDialog isOpen={isSubscribeOpen} onOpenChange={setIsSubscribeOpen} />

      {/* DotGrid Background */}
      <div className="absolute inset-0 z-0 opacity-30">
        <DotGrid
          dotSize={2}
          gap={40}
          baseColor="#333333"
          activeColor="#4F46E5"
          proximity={200}
          shockRadius={300}
          shockStrength={8}
          resistance={800}
          returnDuration={2}
        />
      </div>

      {/* Black Hole Visual */}
      <div className="relative z-10 mb-16 flex items-center justify-center">
        {/* The Glow/Eclipse effect (Back Light) */}
        <div
          ref={glowRef}
          className="absolute top-[-20%] left-1/2 -translate-x-1/2 w-[60vw] h-[30vw] max-w-[600px] max-h-[300px] rounded-[100%] bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-600 via-blue-900 to-transparent blur-[80px] opacity-50"
        />

        {/* Top Rim Light (Sharp Eclipse edge) */}
        <div
          ref={rimRef}
          className="absolute top-[-2px] left-1/2 -translate-x-1/2 w-[41vw] h-[41vw] max-w-[410px] max-h-[410px] rounded-full bg-gradient-to-b from-blue-500 via-transparent to-transparent opacity-100 blur-md"
        />

        {/* The Black Hole (Shadow) - Main Circle */}
        <div className="relative z-10 w-[40vw] h-[40vw] max-w-[400px] max-h-[400px] rounded-full bg-black shadow-[0_-10px_40px_-10px_rgba(59,130,246,0.5)] flex items-center justify-center overflow-hidden">
          {/* Inner shadow to create depth */}
          <div className="absolute inset-0 rounded-full shadow-[inset_0_20px_50px_rgba(0,0,0,0.9)] z-20"></div>

          {/* Logo in the center */}
          <div className="relative w-1/2 h-1/2 opacity-80 hover:opacity-100 transition-opacity duration-500 z-10">
            <NextImage
              src="/Logo_Light.png"
              alt="Logo"
              fill
              className="object-contain"
            />
          </div>
        </div>
      </div>

      {/* Text Content */}
      <div className="relative z-20 text-center flex flex-col items-center gap-6 mt-[-100px]">
        <h1
          ref={textRef}
          className="text-white text-2xl md:text-4xl font-light tracking-[0.6em] md:tracking-[0.8em] ml-[0.6em] md:ml-[0.8em]"
        >
          {"COMING SOON".split("").map((char, i) => (
            <span key={i} className="letter inline-block opacity-0">
              {char === " " ? "\u00A0" : char}
            </span>
          ))}
        </h1>

        <p
          ref={subTextRef}
          className="text-blue-500 text-sm md:text-base tracking-[0.4em] md:tracking-[0.6em] uppercase opacity-0 ml-[0.4em] md:ml-[0.6em] font-medium"
        >
          OS ATLAS
        </p>
      </div>
    </div>
  )
}

