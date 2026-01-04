"use client"

import Link from "next/link"
import { ArrowRight, GitCompare, Calendar, ExternalLink } from "lucide-react"

const programs = [
  {
    name: "GSoC",
    fullName: "Google Summer of Code",
    description:
      "A global program focused on bringing new contributors into open source software development.",
    color: "blue",
    url: "https://summerofcode.withgoogle.com/",
  },
  {
    name: "LFX",
    fullName: "LFX Mentorship",
    description:
      "Mentorship program for open source projects, focusing on cloud native technologies and Linux kernel.",
    color: "purple",
    url: "https://lfx.linuxfoundation.org/tools/mentorship/",
  },
  {
    name: "SoB",
    fullName: "Summer of Bitcoin",
    description:
      "A program dedicated to Bitcoin and cryptocurrency development, open to students worldwide.",
    color: "orange",
    url: "https://www.summerofbitcoin.org/",
  },
  {
    name: "ESoC",
    fullName: "European Summer of Code",
    description:
      "A mentorship program focusing on AI/ML and European open source projects.",
    color: "green",
    url: "https://www.esoc.dev/",
  },
]

const getColorClasses = (color: string) => {
  switch (color) {
    case "blue":
      return {
        bg: "bg-blue-500/10",
        text: "text-blue-400",
        border: "border-blue-500/20",
        solid: "bg-blue-600 shadow-lg shadow-blue-600/20",
      }
    case "purple":
      return {
        bg: "bg-purple-500/10",
        text: "text-purple-400",
        border: "border-purple-500/20",
        solid: "bg-purple-600 shadow-lg shadow-purple-600/20",
      }
    case "orange":
      return {
        bg: "bg-orange-500/10",
        text: "text-orange-400",
        border: "border-orange-500/20",
        solid: "bg-orange-600 shadow-lg shadow-orange-600/20",
      }
    case "green":
      return {
        bg: "bg-green-500/10",
        text: "text-green-400",
        border: "border-green-500/20",
        solid: "bg-green-600 shadow-lg shadow-green-600/20",
      }
    default:
      return {
        bg: "bg-zinc-800/50",
        text: "text-zinc-400",
        border: "border-zinc-700/50",
        solid: "bg-zinc-700",
      }
  }
}

export default function ProgramsPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-white mb-3 tracking-tight">
          Open Source Programs
        </h1>
        <p className="text-lg text-zinc-400">
          Explore and compare mentorship programs that help you contribute to
          open source
        </p>
      </div>

      {/* Compare Programs CTA */}
      <div className="mb-8 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-2xl p-8 shadow-2xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-black/10 rounded-full blur-3xl -ml-16 -mb-16 pointer-events-none"></div>

        <div className="flex items-center justify-between flex-wrap gap-6 relative z-10">
          <div className="flex items-center gap-5">
            <div className="p-4 bg-white/20 rounded-xl backdrop-blur-sm border border-white/20 shadow-inner">
              <GitCompare className="w-8 h-8 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-2 tracking-tight">Compare All Programs</h2>
              <p className="text-white/90 text-lg font-medium">
                See side-by-side comparison of eligibility, stipends, focus
                areas, and more
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/programs/compare"
            className="px-8 py-4 bg-white text-purple-600 rounded-xl font-bold hover:bg-zinc-100 transition-all shadow-lg hover:shadow-xl hover:scale-105 flex items-center gap-2"
          >
            Compare Programs
            <ArrowRight className="w-5 h-5" />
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
              className={`bg-zinc-900/60 backdrop-blur-xl border ${colors.border} rounded-2xl p-6 hover:shadow-[0_0_30px_rgba(0,0,0,0.3)] transition-all duration-300 group hover:-translate-y-1`}
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div
                    className={`inline-block px-4 py-1.5 rounded-lg font-bold text-lg mb-3 ${colors.bg} ${colors.text} ${colors.border} border shadow-sm`}
                  >
                    {program.name}
                  </div>
                  <h3 className="text-2xl font-bold text-white tracking-tight group-hover:text-white/90 transition-colors">
                    {program.fullName}
                  </h3>
                </div>
              </div>
              <p className="text-zinc-400 mb-6 leading-relaxed font-medium">
                {program.description}
              </p>
              <div className="flex items-center gap-3">
                <a
                  href={program.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`px-5 py-2.5 rounded-xl text-sm font-bold text-white ${colors.solid} hover:opacity-90 transition-all flex items-center gap-2 shadow-md hover:shadow-lg`}
                >
                  Visit Official Site
                  <ExternalLink className="w-4 h-4" />
                </a>
                <Link
                  href={`/dashboard/organizations?program=${program.name}`}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold text-zinc-300 border border-zinc-700 hover:bg-zinc-800 hover:text-white transition-all hover:border-zinc-600"
                >
                  View Organizations
                </Link>
              </div>
            </div>
          )
        })}
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link
          href="/dashboard/timeline"
          className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-8 hover:border-purple-500/30 transition-all duration-300 group hover:shadow-[0_0_30px_rgba(168,85,247,0.1)]"
        >
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-purple-500/10 rounded-xl border border-purple-500/20 group-hover:bg-purple-500/20 transition-colors">
              <Calendar className="w-6 h-6 text-purple-400" />
            </div>
            <h3 className="text-xl font-bold text-white group-hover:text-purple-400 transition-colors">
              Program Timeline
            </h3>
          </div>
          <p className="text-zinc-400 font-medium mb-6">
            View application periods, proposal deadlines, and coding phases for
            all programs
          </p>
          <div className="text-purple-400 font-bold flex items-center gap-2 group-hover:translate-x-1 transition-transform">
            View Timeline <ArrowRight className="w-4 h-4" />
          </div>
        </Link>

        <Link
          href="/dashboard/organizations"
          className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-8 hover:border-cyan-500/30 transition-all duration-300 group hover:shadow-[0_0_30px_rgba(6,182,212,0.1)]"
        >
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-cyan-500/10 rounded-xl border border-cyan-500/20 group-hover:bg-cyan-500/20 transition-colors">
              <ExternalLink className="w-6 h-6 text-cyan-400" />
            </div>
            <h3 className="text-xl font-bold text-white group-hover:text-cyan-400 transition-colors">
              Browse Organizations
            </h3>
          </div>
          <p className="text-zinc-400 font-medium mb-6">
            Explore all participating organizations across GSoC, LFX, SoB, and
            ESoC
          </p>
          <div className="text-cyan-400 font-bold flex items-center gap-2 group-hover:translate-x-1 transition-transform">
            Browse Now <ArrowRight className="w-4 h-4" />
          </div>
        </Link>
      </div>
    </div>
  )
}
