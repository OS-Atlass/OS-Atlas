"use client"

import { motion } from "framer-motion"
import dynamic from "next/dynamic"

// Lazy load ProgramCards since it's below the fold
const ProgramCards = dynamic(() => import("./ProgramCards"), {
  loading: () => <div className="min-h-[200px]" />,
})

export default function Hero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center pt-16 sm:pt-20 md:pt-14">
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="text-center">
          {/* Main Headline - Simplified animation */}
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
            className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold mb-4 sm:mb-6 leading-tight px-2 sm:px-0"
          >
            <span className="bg-gradient-to-r from-foreground via-[#8A6FA0] to-foreground dark:from-white dark:via-[#B899D6] dark:to-white bg-clip-text text-transparent drop-shadow-sm">
              Explore and Track Every
            </span>
            <br />
            <span className="bg-gradient-to-r from-[#8A6FA0] via-[#B899D6] to-[#8A6FA0] bg-clip-text text-transparent">
              Open Source Program
            </span>
          </motion.h1>

          {/* Subtext - Simplified animation */}
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-base sm:text-lg md:text-xl lg:text-2xl text-foreground/80 dark:text-white/80 mb-8 sm:mb-12 max-w-3xl mx-auto leading-relaxed font-medium px-4 sm:px-0"
          >
            Personalized dashboard powered by GitHub — discover organizations,
            track deadlines, and prepare smarter for{" "}
            <span className="font-bold text-[#8A6FA0] dark:text-[#B899D6]">
              GSoC, LFX, SoB, and ESoC
            </span>
          </motion.p>

          {/* Program Cards */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="mb-16"
          >
            <ProgramCards />
          </motion.div>
        </div>
      </div>
    </section>
  )
}
