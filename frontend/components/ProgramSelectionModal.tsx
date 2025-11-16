"use client"

import { motion, AnimatePresence } from "framer-motion"
import Link from "next/link"
import Image from "next/image"
import { X } from "lucide-react"
import { usePathname } from "next/navigation"

interface ProgramSelectionModalProps {
  isOpen: boolean
  onClose: () => void
}

const programs = [
  {
    name: "GSoC",
    fullName: "Google Summer of Code",
    href: "/organizations?program=GSoC",
    bgGradient: "from-[#4285F4]/20 via-[#34A853]/20 to-[#FBBC05]/20",
    borderColor: "border-[#4285F4]/40",
    hoverBorderColor: "group-hover:border-[#4285F4]/70",
    shadowColor: "hover:shadow-[#4285F4]/30",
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
    bgGradient: "from-[#1793D1]/20 via-[#0E6BA8]/20 to-[#1793D1]/20",
    borderColor: "border-[#1793D1]/40",
    hoverBorderColor: "group-hover:border-[#1793D1]/70",
    shadowColor: "hover:shadow-[#1793D1]/30",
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
    bgGradient: "from-[#F7931A]/20 via-[#E8821E]/20 to-[#F7931A]/20",
    borderColor: "border-[#F7931A]/40",
    hoverBorderColor: "group-hover:border-[#F7931A]/70",
    shadowColor: "hover:shadow-[#F7931A]/30",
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
    bgGradient: "from-[#627EEA]/20 via-[#4E5D94]/20 to-[#627EEA]/20",
    borderColor: "border-[#627EEA]/40",
    hoverBorderColor: "group-hover:border-[#627EEA]/70",
    shadowColor: "hover:shadow-[#627EEA]/30",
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

export default function ProgramSelectionModal({
  isOpen,
  onClose,
}: ProgramSelectionModalProps) {
  const pathname = usePathname()
  const isDashboardRoute = pathname?.startsWith("/dashboard") ?? false
  
  const getProgramHref = (program: string) => {
    if (isDashboardRoute) {
      return `/dashboard/organizations?program=${program}`
    }
    return `/organizations?program=${program}`
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div
              className="bg-[#271E37]/95 backdrop-blur-md border border-[#8A6FA0]/30 rounded-2xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl pointer-events-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-3xl font-bold text-white mb-2">
                    Select a Program
                  </h2>
                  <p className="text-white/70">
                    Please choose a program to explore organizations
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="ml-4 p-2 rounded-lg hover:bg-white/10 transition-colors duration-200 text-white/70 hover:text-white"
                  aria-label="Close modal"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Program Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {programs.map((program, index) => (
                  <motion.div
                    key={program.name}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Link
                      href={getProgramHref(program.name)}
                      onClick={() => {
                        // Save selected program to localStorage
                        if (typeof window !== "undefined") {
                          localStorage.setItem(
                            "lastOpenedProgram",
                            program.name
                          )
                        }
                        onClose()
                      }}
                      className={`group relative block p-6 rounded-xl border-2 ${program.borderColor} ${program.hoverBorderColor} bg-gradient-to-br ${program.bgGradient} transition-all duration-300 ${program.shadowColor} hover:scale-105`}
                    >
                      <div className="flex flex-col items-center text-center space-y-4">
                        {/* Logo */}
                        <div className="flex-shrink-0">{program.logo}</div>

                        {/* Program Name */}
                        <div>
                          <h3 className="text-2xl font-bold text-white mb-1">
                            {program.name}
                          </h3>
                          <p className="text-sm text-white/70">
                            {program.fullName}
                          </p>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
