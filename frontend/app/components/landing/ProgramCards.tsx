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
    // Google colors: blue, green, yellow, red
    bgGradient: "from-[#4285F4]/20 via-[#34A853]/20 to-[#FBBC05]/20",
    borderColor: "border-[#4285F4]/40",
    hoverBorderColor: "group-hover:border-[#4285F4]/70",
    shadowColor: "hover:shadow-[#4285F4]/30",
    glowGradient: "from-[#4285F4] via-[#34A853] to-[#FBBC05]",
    hoverTextColor: "group-hover:text-[#4285F4]",
    logo: (
      <Image
        src="https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Google_Summer_of_Code_sun_logo_2022.svg/1200px-Google_Summer_of_Code_sun_logo_2022.svg.png"
        alt="Google Summer of Code"
        width={80}
        height={80}
        className="w-20 h-20 object-contain"
        unoptimized
      />
    ),
  },
  {
    name: "LFX",
    fullName: "Linux Foundation Mentorship",
    href: "/organizations?program=LFX",
    // Linux Foundation blue
    bgGradient: "from-[#1793D1]/20 via-[#0E6BA8]/20 to-[#1793D1]/20",
    borderColor: "border-[#1793D1]/40",
    hoverBorderColor: "group-hover:border-[#1793D1]/70",
    shadowColor: "hover:shadow-[#1793D1]/30",
    glowGradient: "from-[#1793D1] to-[#0E6BA8]",
    hoverTextColor: "group-hover:text-[#1793D1]",
    logo: (
      <Image
        src="https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Linux_Foundation_logo_2013.svg/1200px-Linux_Foundation_logo_2013.svg.png"
        alt="Linux Foundation Mentorship"
        width={80}
        height={80}
        className="w-20 h-20 object-contain"
        unoptimized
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
        unoptimized
      />
    ),
  },
  {
    name: "ESoC",
    fullName: "European Summer of Code",
    href: "/organizations?program=ESoC",
    // European purple
    bgGradient: "from-[#627EEA]/20 via-[#4E5D94]/20 to-[#627EEA]/20",
    borderColor: "border-[#627EEA]/40",
    hoverBorderColor: "group-hover:border-[#627EEA]/70",
    shadowColor: "hover:shadow-[#627EEA]/30",
    glowGradient: "from-[#627EEA] to-[#4E5D94]",
    hoverTextColor: "group-hover:text-[#627EEA]",
    logo: (
      <Image
        src="https://www.esoc.dev/logo.png"
        alt="European Summer of Code"
        width={80}
        height={80}
        className="w-20 h-20 object-contain"
        unoptimized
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
        className="text-sm text-white/70 mb-8 font-semibold uppercase tracking-wide text-center"
      >
        Explore Organizations by Program
      </motion.p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
        {programs.map((program, index) => (
          <motion.div
            key={program.name}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.8 + index * 0.1 }}
            whileHover={{ scale: 1.05, y: -5 }}
            whileTap={{ scale: 0.95 }}
          >
            <Link href={program.href} className="group relative block h-full">
              <div
                className={`relative h-full p-8 bg-gradient-to-br ${program.bgGradient} backdrop-blur-md border-2 ${program.borderColor} ${program.hoverBorderColor} rounded-2xl transition-all duration-300 hover:shadow-2xl ${program.shadowColor} overflow-hidden`}
              >
                {/* Shine effect on hover */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />

                {/* Logo Container */}
                <div className="flex justify-center mb-6">
                  <div className="relative">
                    <div
                      className={`absolute inset-0 bg-gradient-to-br ${program.glowGradient} rounded-full blur-xl opacity-50 group-hover:opacity-75 transition-opacity`}
                    />
                    <div className="relative bg-white/10 rounded-full p-4 backdrop-blur-sm border border-white/20 group-hover:scale-110 transition-transform duration-300">
                      {program.logo}
                    </div>
                  </div>
                </div>

                {/* Program Name */}
                <h3
                  className={`text-2xl font-bold text-white mb-2 text-center ${program.hoverTextColor} transition-colors`}
                >
                  {program.name}
                </h3>

                {/* Full Name */}
                <p className="text-sm text-white/70 text-center mb-4 group-hover:text-white/90 transition-colors">
                  {program.fullName}
                </p>

                {/* Arrow Icon */}
                <div className="flex justify-center">
                  <div
                    className={`flex items-center gap-2 text-white/60 ${program.hoverTextColor} transition-colors`}
                  >
                    <span className="text-sm font-medium">Explore</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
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
