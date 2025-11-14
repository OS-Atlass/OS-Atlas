"use client"

import { motion } from "framer-motion"
import { Github, ArrowRight, Sparkles } from "lucide-react"
import Link from "next/link"
import ProgramCards from "./ProgramCards"

export default function Hero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center pt-16">
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center space-x-2 px-5 py-2.5 bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 text-white rounded-full text-sm font-semibold mb-8 shadow-lg"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              Powered by GitHub • Integrated with GSoCOrganizations.dev
            </span>
          </motion.div>

          {/* Main Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-5xl sm:text-6xl lg:text-7xl font-extrabold mb-6 leading-tight"
          >
            <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent drop-shadow-sm">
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
            className="text-xl sm:text-2xl text-white/80 mb-12 max-w-3xl mx-auto leading-relaxed font-medium"
          >
            Personalized dashboard powered by GitHub — discover organizations,
            track deadlines, and prepare smarter for{" "}
            <span className="font-bold text-[#B899D6]">
              GSoC, LFX, C4GT, MLH Fellowship, and Outreachy
            </span>
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12"
          >
            <Link
              href="/organizations"
              className="group flex items-center space-x-3 px-10 py-5 bg-gradient-to-r from-[#533F67] via-[#8A6FA0] to-[#533F67] bg-[length:200%_auto] text-white rounded-2xl font-bold text-lg hover:bg-[position:100%_0] transition-all duration-500 shadow-2xl hover:shadow-[0_20px_50px_rgba(138,111,160,0.4)] hover:scale-110 border-2 border-[#8A6FA0]/50 backdrop-blur-sm"
            >
              <span>Explore Programs</span>
              <ArrowRight className="w-5 h-5" />
            </Link>
          </motion.div>

          {/* Program Cards */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="mb-16"
          >
            <ProgramCards />
          </motion.div>

            
        </div>
      </div>
    </section>
  )
}
