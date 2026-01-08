"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { motion } from "framer-motion"
import {
  ExternalLink,
  CheckCircle2,
  ChevronDown,
  Sparkles,
  Calendar,
  Zap,
  Globe,
  Award,
  ArrowRight,
} from "lucide-react"
import { Button } from "@/components/ui/button"

// Program logos mapping
const getProgramLogo = (program: string): string => {
  switch (program) {
    case "GSoC":
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Google_Summer_of_Code_sun_logo_2022.svg/1200px-Google_Summer_of_Code_sun_logo_2022.svg.png"
    case "LFX":
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Linux_Foundation_logo_2013.svg/1200px-Linux_Foundation_logo_2013.svg.png"
    case "SoB":
      return "https://assets.softr-files.com/applications/5abf9a13-d06f-44d6-b50c-187328a34a81/assets/c44fe3ae-957b-45e6-b30f-37986cc291f3.png"
    case "ESoC":
      return "https://www.esoc.dev/logo.png"
    default:
      return ""
  }
}

interface ProgramComparison {
  program: "GSoC" | "LFX" | "SoB" | "ESoC"
  name: string
  eligibility: string[]
  stipend: {
    amount: string
    currency: string
    notes?: string
  }
  programFocus: string[]
  applicationProcess: {
    steps: string[]
    timeline: string
    requirements: string[]
  }
  officialUrl: string
  theme: {
    primary: string
    secondary: string
    accent: string
    gradient: string
    shadow: string
  }
}

const programData: ProgramComparison[] = [
  {
    program: "GSoC",
    name: "Google Summer of Code",
    eligibility: [
      "University students (18+)",
      "Open to students worldwide",
      "Must be eligible to work in their country",
      "Can participate multiple times",
    ],
    stipend: {
      amount: "₹2,13,984 - ₹5,35,200",
      currency: "INR",
      notes:
        "Amount varies by project size (175h or 350h) and location (approx. $2,400 - $6,000 USD)",
    },
    programFocus: [
      "General Open Source",
      "All programming languages",
      "Web, Mobile, AI/ML, Systems",
      "Diverse project types",
    ],
    applicationProcess: {
      steps: [
        "Browse accepted organizations",
        "Discuss project ideas with mentors",
        "Submit proposal (10-20 pages)",
        "Mentors review and rank proposals",
        "Google selects final contributors",
      ],
      timeline: "Applications open late March, close early April",
      requirements: [
        "Proposal describing your project",
        "Previous coding experience",
        "Communication with mentors",
        "No formal application form",
      ],
    },
    officialUrl: "https://summerofcode.withgoogle.com/",
    theme: {
      primary: "text-blue-400",
      secondary: "bg-blue-500/10 border-blue-500/20",
      accent: "bg-blue-500",
      gradient: "from-blue-500/20 to-transparent",
      shadow: "shadow-[0_0_20px_-5px_rgba(59,130,246,0.3)]",
    },
  },
  {
    program: "LFX",
    name: "LFX Mentorship",
    eligibility: [
      "Open to all (students and professionals)",
      "No age restrictions",
      "Global participation",
      "Can participate multiple times",
    ],
    stipend: {
      amount: "₹2,67,600 - ₹5,35,200",
      currency: "INR",
      notes:
        "Varies by project and mentorship term (Spring/Summer/Fall) (approx. $3,000 - $6,000 USD)",
    },
    programFocus: [
      "Cloud Native Technologies",
      "Kubernetes, CNCF projects",
      "Linux Kernel",
      "Open Source Infrastructure",
    ],
    applicationProcess: {
      steps: [
        "Browse available mentorships",
        "Review project requirements",
        "Submit application via LFX platform",
        "Mentors review applications",
        "Selected mentees announced",
      ],
      timeline: "Three terms per year (Spring, Summer, Fall)",
      requirements: [
        "Application form on LFX platform",
        "Resume/CV",
        "Cover letter",
        "Technical skills matching project",
      ],
    },
    officialUrl: "https://lfx.linuxfoundation.org/tools/mentorship/",
    theme: {
      primary: "text-cyan-400",
      secondary: "bg-cyan-500/10 border-cyan-500/20",
      accent: "bg-cyan-500",
      gradient: "from-cyan-500/20 to-transparent",
      shadow: "shadow-[0_0_20px_-5px_rgba(6,182,212,0.3)]",
    },
  },
  {
    program: "SoB",
    name: "Summer of Bitcoin",
    eligibility: [
      "University students",
      "Open to students worldwide",
      "Must be enrolled in a degree program",
      "Bitcoin/cryptocurrency interest required",
    ],
    stipend: {
      amount: "₹2,67,600 - ₹5,35,200",
      currency: "INR",
      notes:
        "Amount varies by project complexity and track (Developer/Designer) (approx. $3,000 - $6,000 USD)",
    },
    programFocus: [
      "Bitcoin & Cryptocurrency",
      "Blockchain Development",
      "Bitcoin Core",
      "Lightning Network",
    ],
    applicationProcess: {
      steps: [
        "Browse available projects",
        "Review mentor profiles",
        "Submit application with proposal",
        "Mentors review applications",
        "Selected students announced",
      ],
      timeline: "Applications typically open January-March",
      requirements: [
        "Project proposal",
        "Portfolio/GitHub profile",
        "Bitcoin knowledge demonstration",
        "Track selection",
      ],
    },
    officialUrl: "https://www.summerofbitcoin.org/",
    theme: {
      primary: "text-orange-400",
      secondary: "bg-orange-500/10 border-orange-500/20",
      accent: "bg-orange-500",
      gradient: "from-orange-500/20 to-transparent",
      shadow: "shadow-[0_0_20px_-5px_rgba(249,115,22,0.3)]",
    },
  },
  {
    program: "ESoC",
    name: "European Summer of Code",
    eligibility: [
      "Open to all (students and professionals)",
      "No age restrictions",
      "Global participation",
      "European timezone-friendly",
    ],
    stipend: {
      amount: "₹1,02,300 - ₹5,11,500",
      currency: "INR",
      notes: "Varies by project and sponsor (approx. €1,000 - €5,000 EUR)",
    },
    programFocus: [
      "AI & Machine Learning",
      "Applied Open Source",
      "European Projects",
      "Scientific Computing",
    ],
    applicationProcess: {
      steps: [
        "Browse released projects (batches)",
        "Review project-specific requirements",
        "Follow project-specific application steps",
        "Submit application",
        "Results announced within 6 weeks",
      ],
      timeline: "Projects released in batches (March-April)",
      requirements: [
        "Project-specific application steps",
        "Technical skills demonstration",
        "Registration on ESoC platform",
        "Varies by project",
      ],
    },
    officialUrl: "https://www.esoc.dev/",
    theme: {
      primary: "text-indigo-400",
      secondary: "bg-indigo-500/10 border-indigo-500/20",
      accent: "bg-indigo-500",
      gradient: "from-indigo-500/20 to-transparent",
      shadow: "shadow-[0_0_20px_-5px_rgba(99,102,241,0.3)]",
    },
  },
]

export default function CompareProgramsPage() {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  const toggleRow = () => {
    setExpandedRows((prev) => {
      const allRowKeys = programData.map(
        (program) => `app-process-${program.program}`
      )
      const allExpanded = allRowKeys.every((key) => prev.has(key))
      return allExpanded ? new Set<string>() : new Set(allRowKeys)
    })
  }

  return (
    <div className="min-h-screen bg-black relative overflow-hidden selection:bg-cyan-500/30">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none fixed">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-purple-500/10 blur-[120px] rounded-full opacity-50" />
        <div className="absolute bottom-0 right-0 w-[800px] h-[600px] bg-cyan-500/5 blur-[100px] rounded-full opacity-30" />
      </div>

      <div className="relative z-10 w-full max-w-none px-4 sm:px-6 lg:px-8 py-12">
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative mb-12"
        >
          <div className="w-full bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-2 flex flex-col lg:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 px-2">
              <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/5">
                <Globe className="w-5 h-5 text-cyan-500" />
              </div>
              <p className="text-zinc-400 text-sm font-medium">
                Compare open source programs side-by-side to find your perfect
                match.
              </p>
            </div>

            <Link href="/dashboard">
              <div className="group h-9 px-4 rounded-xl bg-white/5 border border-white/10 flex items-center text-white text-sm hover:bg-white/10 hover:border-cyan-500/50 transition-all duration-300 gap-2 cursor-pointer">
                <ArrowRight className="w-4 h-4 text-cyan-500" />
                Back to Dashboard
              </div>
            </Link>
          </div>
        </motion.div>

        {/* Comparison Table */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="relative rounded-3xl border border-zinc-800 bg-zinc-900/40 backdrop-blur-xl overflow-hidden shadow-2xl mb-16"
        >
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="text-left p-6 bg-zinc-950/90 font-bold text-zinc-400 sticky left-0 z-20 min-w-[240px] backdrop-blur-xl border-r border-white/5 border-b border-white/5">
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-cyan-400" />
                      <span>Program</span>
                    </div>
                  </th>
                  {programData.map((program) => (
                    <th
                      key={program.program}
                      className="p-6 text-center min-w-[300px] border-r border-white/5 last:border-r-0 border-b border-white/5 bg-zinc-950/40 relative group"
                    >
                      <div
                        className={`absolute inset-0 bg-gradient-to-b ${program.theme.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500`}
                      />
                      <div className="relative flex flex-col items-center gap-4">
                        <div
                          className={`w-16 h-16 relative bg-zinc-900 rounded-2xl p-2 border border-zinc-800 ${program.theme.shadow} transition-all duration-300 group-hover:scale-110`}
                        >
                          {getProgramLogo(program.program) && (
                            <Image
                              src={getProgramLogo(program.program)}
                              alt={`${program.program} logo`}
                              fill
                              className="object-contain p-1"
                              unoptimized
                            />
                          )}
                        </div>
                        <div className="space-y-1">
                          <div className="font-bold text-lg text-white leading-tight">
                            {program.program}
                          </div>
                          <div
                            className={`text-xs font-medium ${program.theme.primary}`}
                          >
                            {program.name}
                          </div>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {/* Eligibility */}
                <tr className="group hover:bg-white/[0.02] transition-colors">
                  <td className="p-6 font-medium text-zinc-300 sticky left-0 bg-zinc-950/90 backdrop-blur-xl border-r border-white/5 z-10">
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 rounded-md bg-green-500/10 text-green-400 border border-green-500/20">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      Eligibility
                    </div>
                  </td>
                  {programData.map((program) => (
                    <td
                      key={program.program}
                      className="p-6 border-r border-white/5 last:border-r-0 align-top"
                    >
                      <ul className="space-y-3">
                        {program.eligibility.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-3 text-sm text-zinc-400"
                          >
                            <div
                              className={`mt-1 w-1.5 h-1.5 rounded-full ${program.theme.accent} shrink-0`}
                            />
                            <span className="leading-relaxed">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>

                {/* Stipend */}
                <tr className="group hover:bg-white/[0.02] transition-colors">
                  <td className="p-6 font-medium text-zinc-300 sticky left-0 bg-zinc-950/90 backdrop-blur-xl border-r border-white/5 z-10">
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 rounded-md bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">
                        <Zap className="w-4 h-4" />
                      </div>
                      Stipend
                    </div>
                  </td>
                  {programData.map((program) => (
                    <td
                      key={program.program}
                      className="p-6 border-r border-white/5 last:border-r-0 align-top"
                    >
                      <div className="space-y-2">
                        <div className="text-xl font-black text-white">
                          {program.stipend.amount}
                        </div>
                        <div className="text-xs font-bold text-zinc-500 uppercase tracking-wider">
                          {program.stipend.currency}
                        </div>
                        {program.stipend.notes && (
                          <div className="text-xs text-zinc-500 italic mt-2 leading-relaxed">
                            {program.stipend.notes}
                          </div>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Focus Areas */}
                <tr className="group hover:bg-white/[0.02] transition-colors">
                  <td className="p-6 font-medium text-zinc-300 sticky left-0 bg-zinc-950/90 backdrop-blur-xl border-r border-white/5 z-10">
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 rounded-md bg-purple-500/10 text-purple-400 border border-purple-500/20">
                        <Globe className="w-4 h-4" />
                      </div>
                      Focus Areas
                    </div>
                  </td>
                  {programData.map((program) => (
                    <td
                      key={program.program}
                      className="p-6 border-r border-white/5 last:border-r-0 align-top"
                    >
                      <div className="flex flex-wrap gap-2">
                        {program.programFocus.map((focus, idx) => (
                          <span
                            key={idx}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold border ${program.theme.secondary} ${program.theme.primary}`}
                          >
                            {focus}
                          </span>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Application Process */}
                <tr className="group hover:bg-white/[0.02] transition-colors">
                  <td className="p-6 font-medium text-zinc-300 sticky left-0 bg-zinc-950/90 backdrop-blur-xl border-r border-white/5 z-10 align-top">
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 rounded-md bg-pink-500/10 text-pink-400 border border-pink-500/20">
                        <Calendar className="w-4 h-4" />
                      </div>
                      Process
                    </div>
                  </td>
                  {programData.map((program) => {
                    const rowKey = `app-process-${program.program}`
                    const isExpanded = expandedRows.has(rowKey)
                    const allRowKeys = programData.map(
                      (p) => `app-process-${p.program}`
                    )
                    const allExpanded = allRowKeys.every((key) =>
                      expandedRows.has(key)
                    )

                    return (
                      <td
                        key={program.program}
                        className="p-6 border-r border-white/5 last:border-r-0 align-top"
                      >
                        <button
                          onClick={toggleRow}
                          className="w-full flex items-center justify-between group/btn mb-4"
                        >
                          <span
                            className={`text-sm font-bold ${program.theme.primary} group-hover/btn:opacity-80 transition-opacity`}
                          >
                            View Details
                          </span>
                          <div
                            className={`p-1 rounded-full bg-zinc-800 transition-transform duration-300 ${allExpanded ? "rotate-180" : ""}`}
                          >
                            <ChevronDown className="w-3 h-3 text-zinc-400" />
                          </div>
                        </button>

                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            className="space-y-6"
                          >
                            <div>
                              <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3">
                                Steps
                              </h4>
                              <ol className="space-y-2">
                                {program.applicationProcess.steps.map(
                                  (step, idx) => (
                                    <li
                                      key={idx}
                                      className="flex gap-3 text-sm text-zinc-300"
                                    >
                                      <span
                                        className={`flex-shrink-0 w-5 h-5 rounded-full ${program.theme.secondary} ${program.theme.primary} flex items-center justify-center text-[10px] font-bold`}
                                      >
                                        {idx + 1}
                                      </span>
                                      <span className="leading-snug">
                                        {step}
                                      </span>
                                    </li>
                                  )
                                )}
                              </ol>
                            </div>

                            <div>
                              <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">
                                Timeline
                              </h4>
                              <p className="text-sm text-white font-medium leading-relaxed">
                                {program.applicationProcess.timeline}
                              </p>
                            </div>

                            <Button
                              asChild
                              className={`w-full ${program.theme.secondary} hover:${program.theme.accent} hover:text-white ${program.theme.primary} border-0 transition-all duration-300`}
                            >
                              <a
                                href={program.officialUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Visit Official Site
                                <ExternalLink className="w-4 h-4 ml-2" />
                              </a>
                            </Button>
                          </motion.div>
                        )}
                      </td>
                    )
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="p-8 rounded-3xl border border-zinc-800 bg-zinc-900/40 backdrop-blur-xl relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 blur-[80px] rounded-full -translate-y-1/2 translate-x-1/2 group-hover:bg-purple-500/20 transition-colors duration-500" />

            <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
                <Sparkles className="w-6 h-6" />
              </div>
              Quick Tips
            </h3>

            <ul className="space-y-4">
              {[
                {
                  label: "GSoC",
                  text: "Best for wide variety & beginners",
                  color: "text-blue-400",
                },
                {
                  label: "LFX",
                  text: "Ideal for cloud native & infrastructure",
                  color: "text-cyan-400",
                },
                {
                  label: "SoB",
                  text: "Perfect for crypto & blockchain enthusiasts",
                  color: "text-orange-400",
                },
                {
                  label: "ESoC",
                  text: "Focus on AI/ML & European projects",
                  color: "text-indigo-400",
                },
              ].map((tip, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className={`font-bold ${tip.color} min-w-[3rem]`}>
                    {tip.label}
                  </span>
                  <span className="text-zinc-400 text-sm leading-relaxed">
                    {tip.text}
                  </span>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="p-8 rounded-3xl border border-zinc-800 bg-zinc-900/40 backdrop-blur-xl relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 blur-[80px] rounded-full -translate-y-1/2 translate-x-1/2 group-hover:bg-cyan-500/20 transition-colors duration-500" />

            <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400">
                <Calendar className="w-6 h-6" />
              </div>
              Timeline Overview
            </h3>

            <div className="space-y-6">
              {[
                {
                  label: "GSoC",
                  time: "March - April",
                  desc: "Application Period",
                },
                {
                  label: "LFX",
                  time: "Jan, Apr, Jul",
                  desc: "Three terms per year",
                },
                {
                  label: "SoB",
                  time: "Jan - March",
                  desc: "Application Period",
                },
                {
                  label: "ESoC",
                  time: "March - May",
                  desc: "Application Period",
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between border-b border-white/5 pb-4 last:border-0 last:pb-0"
                >
                  <div>
                    <div className="font-bold text-white mb-1">
                      {item.label}
                    </div>
                    <div className="text-xs text-zinc-500">{item.desc}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-cyan-400">
                      {item.time}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Link
              href="/dashboard/timeline"
              className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-white hover:text-cyan-400 transition-colors group/link"
            >
              View Detailed Timeline
              <ArrowRight className="w-4 h-4 group-hover/link:translate-x-1 transition-transform" />
            </Link>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
