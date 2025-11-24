"use client"

import { motion } from "framer-motion"
import ProgramCards from "./ProgramCards"

export default function Hero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center pt-14">
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          {/* Main Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-5xl sm:text-6xl lg:text-7xl font-extrabold mb-6 leading-tight"
          >
            <span className="bg-gradient-to-r from-foreground via-[#8A6FA0] to-foreground dark:from-white dark:via-[#B899D6] dark:to-white bg-clip-text text-transparent drop-shadow-sm">
              Explore and Track Every
            </span>
            <br />
            <span className="bg-gradient-to-r from-[#8A6FA0] via-[#B899D6] to-[#8A6FA0] bg-clip-text text-transparent animate-gradient bg-[length:200%_auto]">
              Open Source Program
            </span>
          </motion.h1>

          {/* Subtext */}
          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="text-xl sm:text-2xl text-foreground/80 dark:text-white/80 mb-12 max-w-3xl mx-auto leading-relaxed font-medium"
          >
            Personalized dashboard powered by GitHub — discover organizations,
            track deadlines, and prepare smarter for{" "}
            <span className="font-bold text-[#8A6FA0] dark:text-[#B899D6]">
              GSoC, LFX, SoB, and ESoC
            </span>
          </motion.p>

          {/* Program Cards */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="mb-16"
          >
            <ProgramCards />
          </motion.div>
        </div>
      </div>
    </section>
  )
}
