"use client"

import { motion } from "framer-motion"
import Link from "next/link"
import Image from "next/image"
import { ArrowRight } from "lucide-react"

const programs = [
  {
    name: "GSoC",
    fullName: "Google Summer of Code",
    href: "/organizations?program=GSoC",
    // Yellow theme
    bgGradient: "from-[#FBBF24]/20 via-[#FCD34D]/20 to-[#FBBF24]/20",
    borderColor: "border-[#FBBF24]/40",
    hoverBorderColor: "group-hover:border-[#FBBF24]/70",
    shadowColor: "hover:shadow-[#FBBF24]/30",
    glowGradient: "from-[#FBBF24] to-[#FCD34D]",
    hoverTextColor: "group-hover:text-[#FBBF24]",
    logo: (
      <Image
        src="https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Google_Summer_of_Code_sun_logo_2022.svg/1200px-Google_Summer_of_Code_sun_logo_2022.svg.png"
        alt="Google Summer of Code"
        width={80}
        height={80}
        className="w-20 h-20 object-contain"
        loading="lazy"
        quality={85}
      />
    ),
  },
  {
    name: "LFX",
    fullName: "Linux Foundation Mentorship",
    href: "/organizations?program=LFX",
    // Blue theme
    bgGradient: "from-[#3B82F6]/20 via-[#2563EB]/20 to-[#3B82F6]/20",
    borderColor: "border-[#3B82F6]/40",
    hoverBorderColor: "group-hover:border-[#3B82F6]/70",
    shadowColor: "hover:shadow-[#3B82F6]/30",
    glowGradient: "from-[#3B82F6] to-[#2563EB]",
    hoverTextColor: "group-hover:text-[#3B82F6]",
    logo: (
      <Image
        src="https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Linux_Foundation_logo_2013.svg/1200px-Linux_Foundation_logo_2013.svg.png"
        alt="Linux Foundation Mentorship"
        width={80}
        height={80}
        className="w-20 h-20 object-contain dark:brightness-0 dark:invert"
        loading="lazy"
        quality={85}
      />
    ),
  },
  {
    name: "SoB",
    fullName: "Summer of Bitcoin",
    href: "/organizations?program=SoB",
    // Bitcoin orange
    bgGradient: "from-[#F7931A]/20 via-[#E8821E]/20 to-[#F7931A]/20",
    borderColor: "border-[#F7931A]/40",
    hoverBorderColor: "group-hover:border-[#F7931A]/70",
    shadowColor: "hover:shadow-[#F7931A]/30",
    glowGradient: "from-[#F7931A] to-[#E8821E]",
    hoverTextColor: "group-hover:text-[#F7931A]",
    logo: (
      <Image
        src="https://assets.softr-files.com/applications/5abf9a13-d06f-44d6-b50c-187328a34a81/assets/c44fe3ae-957b-45e6-b30f-37986cc291f3.png"
        alt="Summer of Bitcoin"
        width={80}
        height={80}
        className="w-20 h-20 object-contain"
        loading="lazy"
        quality={85}
      />
    ),
  },
  {
    name: "ESoC",
    fullName: "European Summer of Code",
    href: "/organizations?program=ESoC",
    // Dark blue theme
    bgGradient: "from-[#1E40AF]/20 via-[#1E3A8A]/20 to-[#1E40AF]/20",
    borderColor: "border-[#1E40AF]/40",
    hoverBorderColor: "group-hover:border-[#1E40AF]/70",
    shadowColor: "hover:shadow-[#1E40AF]/30",
    glowGradient: "from-[#1E40AF] to-[#1E3A8A]",
    hoverTextColor: "group-hover:text-[#1E40AF]",
    logo: (
      <Image
        src="https://www.esoc.dev/logo.png"
        alt="European Summer of Code"
        width={80}
        height={80}
        className="w-20 h-20 object-contain"
        loading="lazy"
        quality={85}
      />
    ),
  },
]

export default function ProgramCards() {
  return (
    <div className="w-full">
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.8 }}
        className="text-xs sm:text-sm text-muted-foreground dark:text-white/70 mb-6 sm:mb-8 font-semibold uppercase tracking-wide text-center px-4 sm:px-0"
      >
        Explore Organizations by Program
      </motion.p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 md:gap-6 max-w-6xl mx-auto px-4 sm:px-0">
        {programs.map((program, index) => (
          <motion.div
            key={program.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 + index * 0.05 }}
            whileHover={{ scale: 1.03, y: -3 }}
            whileTap={{ scale: 0.98 }}
          >
            <Link href={program.href} className="group relative block h-full">
              <div
                className={`relative h-full p-5 sm:p-6 md:p-8 bg-card dark:bg-transparent backdrop-blur-md border-2 ${program.borderColor} ${program.hoverBorderColor} rounded-xl sm:rounded-2xl transition-all duration-300 hover:shadow-2xl ${program.shadowColor} overflow-hidden shadow-lg dark:shadow-none`}
              >
                {/* Gradient overlay - more visible in light mode, full in dark mode */}
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${program.bgGradient} opacity-[0.35] dark:opacity-100 pointer-events-none rounded-2xl`}
                />
                {/* Content wrapper with z-index */}
                <div className="relative z-10">
                  {/* Shine effect on hover */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 dark:via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 rounded-2xl" />

                  {/* Logo Container */}
                  <div className="flex justify-center mb-4 sm:mb-5 md:mb-6">
                    <div className="relative">
                      <div
                        className={`absolute inset-0 bg-gradient-to-br ${program.glowGradient} rounded-full blur-xl opacity-40 dark:opacity-50 group-hover:opacity-60 dark:group-hover:opacity-75 transition-opacity`}
                      />
                      <div className="relative group-hover:scale-110 transition-transform duration-300">
                        {program.logo}
                      </div>
                    </div>
                  </div>

                  {/* Program Name */}
                  <h3
                    className={`text-xl sm:text-2xl font-bold text-foreground dark:text-white mb-1 sm:mb-2 text-center ${program.hoverTextColor} transition-colors`}
                  >
                    {program.name}
                  </h3>

                  {/* Full Name */}
                  <p className="text-xs sm:text-sm text-muted-foreground dark:text-white/70 text-center mb-3 sm:mb-4 group-hover:text-foreground/90 dark:group-hover:text-white/90 transition-colors">
                    {program.fullName}
                  </p>

                  {/* Arrow Icon */}
                  <div className="flex justify-center">
                    <div
                      className={`flex items-center gap-1.5 sm:gap-2 text-muted-foreground dark:text-white/60 ${program.hoverTextColor} transition-colors`}
                    >
                      <span className="text-xs sm:text-sm font-medium">
                        Explore all organizations
                      </span>
                      <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
