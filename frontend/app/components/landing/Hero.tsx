"use client"

import { motion } from "framer-motion"
import { Github, ArrowRight, Sparkles } from "lucide-react"
import Link from "next/link"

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

          {/* Program Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="mb-16"
          >
            <p className="text-sm text-white/70 mb-6 font-semibold uppercase tracking-wide">
              Explore Organizations by Program
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <motion.div
                whileHover={{ scale: 1.1, y: -5 }}
                whileTap={{ scale: 0.95 }}
              >
                <Link
                  href="/organizations?program=GSoC"
                  className="group relative px-8 py-4 bg-gradient-to-br from-[#533F67] via-[#8A6FA0] to-[#533F67] text-white rounded-xl font-bold text-base hover:shadow-[0_10px_30px_rgba(138,111,160,0.4)] transition-all duration-300 border border-[#8A6FA0]/50 backdrop-blur-sm"
                >
                  <span className="relative z-10">GSoC</span>
                </Link>
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.1, y: -5 }}
                whileTap={{ scale: 0.95 }}
              >
                <Link
                  href="/organizations?program=LFX"
                  className="group relative px-8 py-4 bg-gradient-to-br from-[#533F67] via-[#8A6FA0] to-[#533F67] text-white rounded-xl font-bold text-base hover:shadow-[0_10px_30px_rgba(138,111,160,0.4)] transition-all duration-300 border border-[#8A6FA0]/50 backdrop-blur-sm"
                >
                  <span className="relative z-10">LFX</span>
                </Link>
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.1, y: -5 }}
                whileTap={{ scale: 0.95 }}
              >
                <Link
                  href="/organizations?program=SoB"
                  className="group relative px-8 py-4 bg-gradient-to-br from-[#533F67] via-[#8A6FA0] to-[#533F67] text-white rounded-xl font-bold text-base hover:shadow-[0_10px_30px_rgba(138,111,160,0.4)] transition-all duration-300 border border-[#8A6FA0]/50 backdrop-blur-sm"
                >
                  <span className="relative z-10">SoB</span>
                </Link>
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.1, y: -5 }}
                whileTap={{ scale: 0.95 }}
              >
                <Link
                  href="/organizations?program=ESoC"
                  className="group relative px-8 py-4 bg-gradient-to-br from-[#533F67] via-[#8A6FA0] to-[#533F67] text-white rounded-xl font-bold text-base hover:shadow-[0_10px_30px_rgba(138,111,160,0.4)] transition-all duration-300 border border-[#8A6FA0]/50 backdrop-blur-sm"
                >
                  <span className="relative z-10">ESoC</span>
                </Link>
              </motion.div>
            </div>
          </motion.div>

          {/* Icons/Illustrations */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.8 }}
            className="flex items-center justify-center space-x-8 text-foreground/40"
          >
            <motion.div
              whileHover={{ scale: 1.15, y: -5 }}
              className="flex flex-col items-center"
            >
              <div className="w-14 h-14 bg-gradient-to-br from-[#533F67] to-[#8A6FA0] rounded-xl flex items-center justify-center mb-3 shadow-lg hover:shadow-xl transition-shadow border border-[#8A6FA0]/50 backdrop-blur-sm">
                <Github className="w-7 h-7 text-white" />
              </div>
              <span className="text-sm font-medium text-white">GitHub</span>
            </motion.div>
            <motion.div
              whileHover={{ scale: 1.15, y: -5 }}
              className="flex flex-col items-center"
            >
              <div className="w-14 h-14 bg-gradient-to-br from-[#533F67] to-[#8A6FA0] rounded-xl flex items-center justify-center mb-3 shadow-lg hover:shadow-xl transition-shadow border border-[#8A6FA0]/50 backdrop-blur-sm">
                <svg
                  className="w-7 h-7 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <span className="text-sm font-medium text-white">
                Open Source
              </span>
            </motion.div>
            <motion.div
              whileHover={{ scale: 1.15, y: -5 }}
              className="flex flex-col items-center"
            >
              <div className="w-14 h-14 bg-gradient-to-br from-[#533F67] to-[#8A6FA0] rounded-xl flex items-center justify-center mb-3 shadow-lg hover:shadow-xl transition-shadow border border-[#8A6FA0]/50 backdrop-blur-sm">
                <svg
                  className="w-7 h-7 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <span className="text-sm font-medium text-white">Global</span>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
