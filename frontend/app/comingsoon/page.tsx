"use client"

import { useEffect, useRef } from "react"
import anime from "animejs"
import NextImage from "next/image"
import DotGrid from "@/components/DotGrid"

export default function ComingSoonPage() {
  const textRef = useRef<HTMLDivElement>(null)
  const subTextRef = useRef<HTMLDivElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)
  const rimRef = useRef<HTMLDivElement>(null)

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
        opacity: [0.5, 0.7, 0.5],
        scale: [1, 1.05, 1],
        duration: 4000,
        easing: "easeInOutSine",
        loop: true,
      })
    }

    // Subtle pulse for the rim light
    if (rimRef.current) {
      anime({
        targets: rimRef.current,
        opacity: [0.6, 0.9, 0.6],
        duration: 5000,
        easing: "easeInOutSine",
        loop: true,
      })
    }
  }, [])

  return (
    <div className="relative min-h-screen w-full bg-black flex flex-col items-center justify-center overflow-hidden">
      {/* DotGrid Background */}
      <div className="absolute inset-0 z-0">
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
      <div className="relative z-10 mb-8 md:mb-12 flex items-center justify-center">
        {/* The Glow/Eclipse effect (Back Light) */}
        <div
          ref={glowRef}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[50vw] h-[50vw] max-w-[500px] max-h-[500px] rounded-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-600 via-indigo-900 to-transparent blur-[60px] opacity-50"
        />

        {/* Top Rim Light (Sharp Eclipse edge) - Now centered for symmetry */}
        <div
          ref={rimRef}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[42vw] h-[42vw] max-w-[420px] max-h-[420px] rounded-full bg-gradient-to-b from-blue-400 via-indigo-500 to-transparent opacity-80 blur-2xl"
        />

        {/* The Black Hole (Shadow) - Main Circle */}
        <div className="relative z-10 w-[40vw] h-[40vw] max-w-[400px] max-h-[400px] rounded-full bg-black shadow-[0_0_60px_-10px_rgba(79,70,229,0.4)] flex items-center justify-center overflow-hidden">
          {/* Logo in the center */}
          <div className="relative w-1/2 h-1/2 opacity-80 hover:opacity-100 transition-opacity duration-500">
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
      <div className="relative z-20 text-center flex flex-col items-center gap-8">
        <h1
          ref={textRef}
          className="text-white text-xl md:text-3xl font-light tracking-[0.6em] md:tracking-[1em] ml-[0.6em] md:ml-[1em]"
        >
          {"COMING SOON".split("").map((char, i) => (
            <span key={i} className="letter inline-block opacity-0">
              {char === " " ? "\u00A0" : char}
            </span>
          ))}
        </h1>

        <p
          ref={subTextRef}
          className="text-indigo-400/80 text-xs md:text-sm tracking-[0.4em] md:tracking-[0.6em] uppercase opacity-0 ml-[0.4em] md:ml-[0.6em]"
        >
          OS ATLAS
        </p>
      </div>
    </div>
  )
}

