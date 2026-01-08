"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { motion } from "framer-motion"
import { CountdownTimer } from "../components/countdown-timer"
import { WaitingListForm } from "../components/waiting-list-form"
import { Shield, Zap, Star } from "lucide-react"
import TextType from "../components/TextType"
import Beams from "../components/Beams"
import Squares from "../components/Squares"
import BlurText from "../components/BlurText"
import ShinyText from "../components/ShinyText"

export default function ComingSoon() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  if (!mounted) return null

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-black text-white selection:bg-white/10">
      {/* Cinematic Background */}
      <div className="absolute inset-0 z-0 opacity-25">
        <Beams
          beamNumber={8}
          lightColor="#ffffff"
          speed={1.5}
          noiseIntensity={1.5}
          rotation={15}
        />
      </div>

      {/* Technical Grid Foundation */}
      <div className="absolute inset-0 z-[1] opacity-5">
        <Squares
          direction="diagonal"
          speed={0.3}
          squareSize={40}
          borderColor="#ffffff"
          hoverFillColor="#ffffff"
        />
      </div>

      {/* Subtle Noise/Texture Overlay */}
      <div className="absolute inset-0 z-[2] opacity-[0.06] pointer-events-none bg-[url('https://grainy-gradients.vercel.app/noise.svg')]" />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-7xl flex-col px-6 lg:flex-row lg:items-center lg:gap-12">
        {/* Left Side: Branding & Countdown */}
        <div className="flex flex-1 flex-col pt-20 pb-12 lg:py-0">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <div className="flex items-center gap-4 mb-12">
              <div className="relative h-14 w-14 overflow-hidden">
                <Image
                  src="/Logo_Light.png"
                  alt="OS Atlas Logo"
                  width={56}
                  height={56}
                  className="h-full w-full object-contain filter brightness-110"
                />
              </div>
              <span className="text-3xl font-black tracking-tight bg-gradient-to-r from-white to-neutral-400 bg-clip-text text-transparent uppercase">
                OS Atlas
              </span>
            </div>
            <h1 className="text-[5rem] font-black tracking-tighter sm:text-[7rem] lg:text-[9rem] leading-[0.85] uppercase">
              <ShinyText
                text="Coming"
                disabled={false}
                speed={3}
                className="bg-clip-text text-transparent"
                color="#525252"
                shineColor="#ffffff"
              />
              <br />
              <ShinyText
                text="Soon"
                disabled={false}
                speed={3}
                delay={1.5}
                className="bg-clip-text text-transparent"
                color="#525252"
                shineColor="#ffffff"
              />
            </h1>

            <div className="mt-8 h-12">
              <TextType
                text={[
                  "The next generation of open-source discovery.",
                  "Empowering developers to build the future.",
                  "Discover, contribute, and excel smarter.",
                  "Your journey into open source starts here.",
                ]}
                className="text-lg sm:text-xl text-neutral-400 font-medium"
                typingSpeed={40}
                deletingSpeed={20}
                pauseDuration={2500}
                loop={true}
                showCursor={true}
                cursorClassName="text-neutral-400"
              />
            </div>

            <div className="mt-6 mb-8">
              <BlurText
                text="GENESIS: JAN 10, 2026"
                delay={150}
                animateBy="words"
                direction="top"
                className="text-3xl sm:text-4xl font-black tracking-[0.25em] text-white uppercase !flex-nowrap"
              />
            </div>

            <div className="mt-12">
              <CountdownTimer targetDate="2026-01-10T12:00:00" />
            </div>

            <div className="mt-16 flex flex-wrap gap-8 text-neutral-500">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-neutral-500/50" />
                <span className="text-sm font-medium uppercase tracking-wider">
                  Enterprise Ready
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-neutral-500/50" />
                <span className="text-sm font-medium uppercase tracking-wider">
                  Lightning Fast
                </span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Right Side: Waiting List Form */}
        <div className="flex flex-1 flex-col items-center justify-center py-12 lg:py-0">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
            className="w-full max-w-md"
          >
            <div className="relative group">
              {/* Card Glow */}
              <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-neutral-700 to-neutral-900 opacity-20 blur transition duration-1000 group-hover:opacity-40" />

              <div className="relative rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-xl">
                <div className="absolute -top-4 -right-4 flex items-center gap-2 rounded-full border border-orange-500/50 bg-gradient-to-r from-amber-500 to-orange-600 px-4 py-1.5 text-xs font-bold text-white shadow-lg shadow-orange-500/20 animate-bounce">
                  <Star className="h-3 w-3 fill-white" />
                  LIMITED OFFER
                </div>

                <div className="mb-8">
                  <h2 className="text-2xl font-bold">Join the Waiting List</h2>
                  <p className="mt-2 text-neutral-400">
                    Get{" "}
                    <span className="text-white font-semibold underline decoration-neutral-500/30 underline-offset-4">
                      7 days extra Pro Trial
                    </span>{" "}
                    when we launch. Ready to accelerate your journey?
                  </p>
                </div>

                <WaitingListForm />

                <p className="mt-6 text-center text-xs text-neutral-500">
                  Join the architects of the future.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Footer Branding */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-[10px] font-medium uppercase tracking-[0.5em] text-neutral-600 transition-colors hover:text-neutral-400">
        &copy; 2026 OS ATLAS LABORATORY
      </div>
    </main>
  )
}
