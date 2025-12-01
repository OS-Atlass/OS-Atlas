"use client"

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
          {/* Main Headline - Using CSS animations for better performance */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold mb-4 sm:mb-6 leading-tight px-2 sm:px-0 opacity-0 animate-[fadeIn_0.5s_ease-in-out_0.05s_forwards]">
            <span className="bg-gradient-to-r from-foreground via-[#8A6FA0] to-foreground dark:from-white dark:via-[#B899D6] dark:to-white bg-clip-text text-transparent drop-shadow-sm">
              Explore and Track Every
            </span>
            <br />
            <span className="bg-gradient-to-r from-[#8A6FA0] via-[#B899D6] to-[#8A6FA0] bg-clip-text text-transparent">
              Open Source Program
            </span>
          </h1>

          {/* Subtext - Using CSS animations for better performance */}
          <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-foreground/80 dark:text-white/80 mb-8 sm:mb-12 max-w-3xl mx-auto leading-relaxed font-medium px-4 sm:px-0 opacity-0 animate-[fadeIn_0.5s_ease-in-out_0.1s_forwards]">
            Personalized dashboard powered by GitHub — discover organizations,
            track deadlines, and prepare smarter for{" "}
            <span className="font-bold text-[#8A6FA0] dark:text-[#B899D6]">
              GSoC, LFX, SoB, and ESoC
            </span>
          </p>

          {/* Program Cards */}
          <div className="mb-16 opacity-0 animate-[fadeIn_0.5s_ease-in-out_0.15s_forwards]">
            <ProgramCards />
          </div>
        </div>
      </div>
    </section>
  )
}
