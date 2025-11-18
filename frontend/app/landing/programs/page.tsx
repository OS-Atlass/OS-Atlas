"use client"

import Link from "next/link"
import Image from "next/image"
import { ArrowRight, GitCompare, Calendar, ExternalLink } from "lucide-react"

const programs = [
  {
    name: "GSoC",
    fullName: "Google Summer of Code",
    description:
      "A global program focused on bringing new contributors into open source software development.",
    color: "yellow",
    url: "https://summerofcode.withgoogle.com/",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Google_Summer_of_Code_sun_logo_2022.svg/1200px-Google_Summer_of_Code_sun_logo_2022.svg.png",
  },
  {
    name: "LFX",
    fullName: "LFX Mentorship",
    description:
      "Mentorship program for open source projects, focusing on cloud native technologies and Linux kernel.",
    color: "blue",
    url: "https://lfx.linuxfoundation.org/tools/mentorship/",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Linux_Foundation_logo_2013.svg/1200px-Linux_Foundation_logo_2013.svg.png",
  },
  {
    name: "SoB",
    fullName: "Summer of Bitcoin",
    description:
      "A program dedicated to Bitcoin and cryptocurrency development, open to students worldwide.",
    color: "orange",
    url: "https://www.summerofbitcoin.org/",
    logo: "https://assets.softr-files.com/applications/5abf9a13-d06f-44d6-b50c-187328a34a81/assets/c44fe3ae-957b-45e6-b30f-37986cc291f3.png",
  },
  {
    name: "ESoC",
    fullName: "European Summer of Code",
    description:
      "A mentorship program focusing on AI/ML and European open source projects.",
    color: "darkblue",
    url: "https://www.esoc.dev/",
    logo: "https://www.esoc.dev/logo.png",
  },
]

const getColorClasses = (color: string) => {
  switch (color) {
    case "yellow":
      return {
        bg: "bg-yellow-500/20",
        text: "text-yellow-300",
        border: "border-yellow-500/50",
        buttonGradient:
          "bg-gradient-to-r from-yellow-500 via-yellow-600 to-yellow-500 hover:from-yellow-600 hover:via-yellow-700 hover:to-yellow-600",
        gradient: "from-yellow-500/30 to-yellow-600/20",
        cardGradient: "from-yellow-500/10 via-yellow-600/5 to-transparent",
        glow: "shadow-yellow-500/20",
        hoverGlow: "hover:shadow-yellow-500/40",
        badgeBg: "bg-yellow-500/30",
        logoBg: "bg-gradient-to-br from-yellow-500/30 to-yellow-600/20",
      }
    case "blue":
      return {
        bg: "bg-blue-500/20",
        text: "text-blue-300",
        border: "border-blue-500/50",
        buttonGradient:
          "bg-gradient-to-r from-blue-500 via-blue-600 to-blue-500 hover:from-blue-600 hover:via-blue-700 hover:to-blue-600",
        gradient: "from-blue-500/30 to-blue-600/20",
        cardGradient: "from-blue-500/10 via-blue-600/5 to-transparent",
        glow: "shadow-blue-500/20",
        hoverGlow: "hover:shadow-blue-500/40",
        badgeBg: "bg-blue-500/30",
        logoBg: "bg-gradient-to-br from-blue-500/30 to-blue-600/20",
      }
    case "orange":
      return {
        bg: "bg-orange-500/20",
        text: "text-orange-300",
        border: "border-orange-500/50",
        buttonGradient:
          "bg-gradient-to-r from-orange-500 via-orange-600 to-orange-500 hover:from-orange-600 hover:via-orange-700 hover:to-orange-600",
        gradient: "from-orange-500/30 to-orange-600/20",
        cardGradient: "from-orange-500/10 via-orange-600/5 to-transparent",
        glow: "shadow-orange-500/20",
        hoverGlow: "hover:shadow-orange-500/40",
        badgeBg: "bg-orange-500/30",
        logoBg: "bg-gradient-to-br from-orange-500/30 to-orange-600/20",
      }
    case "darkblue":
      return {
        bg: "bg-blue-700/20",
        text: "text-blue-300",
        border: "border-blue-700/50",
        buttonGradient:
          "bg-gradient-to-r from-blue-700 via-blue-800 to-blue-700 hover:from-blue-800 hover:via-blue-900 hover:to-blue-800",
        gradient: "from-blue-700/30 to-blue-800/20",
        cardGradient: "from-blue-700/10 via-blue-800/5 to-transparent",
        glow: "shadow-blue-700/20",
        hoverGlow: "hover:shadow-blue-700/40",
        badgeBg: "bg-blue-700/30",
        logoBg: "bg-gradient-to-br from-blue-700/30 to-blue-800/20",
      }
    default:
      return {
        bg: "bg-gray-500/20",
        text: "text-gray-300",
        border: "border-gray-500/50",
        buttonGradient:
          "bg-gradient-to-r from-gray-500 via-gray-600 to-gray-500 hover:from-gray-600 hover:via-gray-700 hover:to-gray-600",
        gradient: "from-gray-500/30 to-gray-600/20",
        cardGradient: "from-gray-500/10 via-gray-600/5 to-transparent",
        glow: "shadow-gray-500/20",
        hoverGlow: "hover:shadow-gray-500/40",
        badgeBg: "bg-gray-500/30",
        logoBg: "bg-gradient-to-br from-gray-500/30 to-gray-600/20",
      }
  }
}

export default function ProgramsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0F0B18] via-[#1A1528] to-[#271E37]">
      <div className="relative w-full max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 relative border-b border-[#8A6FA0]/30 pb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-3">
            <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
              Open Source Programs
            </span>
          </h1>
          <p className="text-white/70 text-base md:text-lg">
            Explore and compare mentorship programs that help you contribute to
            open source
          </p>
        </div>

        {/* Compare Programs CTA */}
        <div className="relative mb-8 bg-gradient-to-r from-[#533F67] via-[#6A4F7F] to-[#8A6FA0] backdrop-blur-md border border-[#8A6FA0]/40 rounded-2xl p-8 shadow-2xl hover:shadow-[#8A6FA0]/30 hover:border-[#8A6FA0]/60 transition-all duration-300 group overflow-hidden">
          {/* Shine Effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 pointer-events-none" />

          {/* Animated Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#8A6FA0]/20 via-transparent to-[#533F67]/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

          <div className="relative z-10 flex items-center justify-between flex-wrap gap-6">
            <div className="flex items-center gap-4 flex-1">
              <div className="p-4 bg-white/15 backdrop-blur-sm rounded-2xl border border-white/20 group-hover:bg-white/20 group-hover:scale-110 transition-all duration-300">
                <GitCompare className="w-8 h-8 md:w-10 md:h-10 text-white" />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl md:text-3xl font-bold mb-2 text-white group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:via-[#B899D6] group-hover:to-white transition-all">
                  Compare All Programs
                </h2>
                <p className="text-white/90 text-base md:text-lg leading-relaxed">
                  See side-by-side comparison of eligibility, stipends, focus
                  areas, and more
                </p>
              </div>
            </div>
            <Link
              href="/compare"
              className="px-8 py-4 bg-white text-[#533F67] rounded-xl font-bold hover:bg-white/95 hover:scale-105 transition-all duration-300 flex items-center gap-2 shadow-xl hover:shadow-2xl whitespace-nowrap"
            >
              Compare Programs
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Programs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {programs.map((program) => {
            const colors = getColorClasses(program.color)
            return (
              <div
                key={program.name}
                className={`relative bg-[#271E37]/40 backdrop-blur-md border ${colors.border} rounded-2xl p-8 hover:shadow-2xl ${colors.glow} ${colors.hoverGlow} hover:border-opacity-100 transition-all duration-300 group overflow-hidden`}
              >
                {/* Gradient Background Overlay */}
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${colors.cardGradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`}
                />

                {/* Shine Effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 pointer-events-none" />

                {/* Content */}
                <div className="relative z-10">
                  {/* Header Section with Logo and Badge */}
                  <div className="flex items-start justify-between mb-6">
                    <div className="flex-1">
                      {/* Logo Container */}
                      <div className="flex items-center gap-4 mb-4">
                        <div
                          className={`relative p-4 ${colors.logoBg} rounded-2xl border ${colors.border} group-hover:scale-110 transition-transform duration-300`}
                        >
                          <div
                            className={`absolute inset-0 bg-gradient-to-br ${colors.gradient} rounded-2xl blur-xl opacity-50 group-hover:opacity-75 transition-opacity`}
                          />
                          <Image
                            src={program.logo}
                            alt={program.fullName}
                            width={64}
                            height={64}
                            className={`relative w-16 h-16 object-contain ${
                              program.name === "LFX"
                                ? "brightness-0 invert"
                                : ""
                            }`}
                            unoptimized
                          />
                        </div>
                        <div
                          className={`px-5 py-2.5 rounded-full font-bold text-lg ${colors.badgeBg} ${colors.text} border-2 ${colors.border} backdrop-blur-sm`}
                        >
                          {program.name}
                        </div>
                      </div>

                      {/* Program Full Name */}
                      <h3 className="text-2xl md:text-3xl font-bold text-white mb-3 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:via-white group-hover:to-white/80 transition-all">
                        {program.fullName}
                      </h3>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-white/70 mb-8 text-base leading-relaxed group-hover:text-white/90 transition-colors">
                    {program.description}
                  </p>

                  {/* Action Buttons */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <a
                      href={program.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`px-6 py-3 rounded-xl text-sm font-semibold text-white ${colors.buttonGradient} transition-all duration-300 flex items-center justify-center gap-2 shadow-lg hover:shadow-xl hover:scale-105 flex-1 sm:flex-none`}
                    >
                      Visit Official Site
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <Link
                      href={`/organizations?program=${program.name}`}
                      className="px-6 py-3 rounded-xl text-sm font-medium text-white border-2 border-[#8A6FA0]/50 hover:bg-[#8A6FA0]/20 hover:border-[#8A6FA0] transition-all text-center backdrop-blur-sm hover:scale-105"
                    >
                      View Organizations
                    </Link>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link
            href="/timeline"
            className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-6 hover:shadow-lg hover:border-[#8A6FA0]/50 transition-all group"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 bg-[#8A6FA0]/20 rounded-lg group-hover:bg-[#8A6FA0]/30 transition-colors">
                <Calendar className="w-5 h-5 md:w-6 md:h-6 text-[#B899D6]" />
              </div>
              <h3 className="text-xl font-bold text-white group-hover:text-[#B899D6] transition-colors">
                Program Timeline
              </h3>
            </div>
            <p className="text-white/70 mb-4 text-sm md:text-base">
              View application periods, proposal deadlines, and coding phases
              for all programs
            </p>
            <div className="text-[#B899D6] font-medium flex items-center gap-2 text-sm md:text-base">
              View Timeline <ArrowRight className="w-4 h-4" />
            </div>
          </Link>

          <Link
            href="/organizations"
            className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-6 hover:shadow-lg hover:border-[#8A6FA0]/50 transition-all group"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 bg-[#8A6FA0]/20 rounded-lg group-hover:bg-[#8A6FA0]/30 transition-colors">
                <ExternalLink className="w-5 h-5 md:w-6 md:h-6 text-[#B899D6]" />
              </div>
              <h3 className="text-xl font-bold text-white group-hover:text-[#B899D6] transition-colors">
                Browse Organizations
              </h3>
            </div>
            <p className="text-white/70 mb-4 text-sm md:text-base">
              Explore all participating organizations across GSoC, LFX, SoB, and
              ESoC
            </p>
            <div className="text-[#B899D6] font-medium flex items-center gap-2 text-sm md:text-base">
              Browse Now <ArrowRight className="w-4 h-4" />
            </div>
          </Link>
        </div>
      </div>
    </div>
  )
}
