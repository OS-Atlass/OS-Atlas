"use client"

import { useState } from "react"
import Link from "next/link"
import { Home, ExternalLink, CheckCircle2, Info } from "lucide-react"
import Header from "@/components/Header"
import NavigationSidebar from "@/components/NavigationSidebar"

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
  color: {
    bg: string
    text: string
    border: string
    solid: string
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
      amount: "$2,400 - $6,000",
      currency: "USD",
      notes: "Amount varies by project size (175h or 350h) and location",
    },
    programFocus: [
      "General Open Source",
      "All programming languages",
      "Web, Mobile, AI/ML, Systems, etc.",
      "Diverse project types",
    ],
    applicationProcess: {
      steps: [
        "Browse accepted organizations",
        "Discuss project ideas with mentors",
        "Submit proposal (1-2 pages)",
        "Mentors review and rank proposals",
        "Google selects final contributors",
      ],
      timeline: "Applications open late March, close early April",
      requirements: [
        "Proposal describing your project",
        "Previous coding experience",
        "Communication with mentors",
        "No formal application form (proposal-based)",
      ],
    },
    officialUrl: "https://summerofcode.withgoogle.com/",
    color: {
      bg: "bg-purple-100 dark:bg-purple-900/30",
      text: "text-purple-800 dark:text-purple-200",
      border: "border-purple-300 dark:border-purple-700",
      solid: "bg-purple-600",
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
      amount: "$3,000 - $6,000",
      currency: "USD",
      notes: "Varies by project and mentorship term (Spring/Summer/Fall)",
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
      timeline:
        "Three terms per year (Spring, Summer, Fall) - Applications open ~4 weeks before term starts",
      requirements: [
        "Application form on LFX platform",
        "Resume/CV",
        "Cover letter",
        "Technical skills matching project",
      ],
    },
    officialUrl: "https://lfx.linuxfoundation.org/tools/mentorship/",
    color: {
      bg: "bg-purple-100 dark:bg-purple-900/30",
      text: "text-purple-800 dark:text-purple-200",
      border: "border-purple-300 dark:border-purple-700",
      solid: "bg-purple-600",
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
      amount: "$3,000 - $6,000",
      currency: "USD",
      notes:
        "Amount varies by project complexity and track (Developer/Designer)",
    },
    programFocus: [
      "Bitcoin & Cryptocurrency",
      "Blockchain Development",
      "Bitcoin Core",
      "Lightning Network",
      "Bitcoin Infrastructure",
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
        "Track selection (Developer or Designer)",
      ],
    },
    officialUrl: "https://www.summerofbitcoin.org/",
    color: {
      bg: "bg-purple-100 dark:bg-purple-900/30",
      text: "text-purple-800 dark:text-purple-200",
      border: "border-purple-300 dark:border-purple-700",
      solid: "bg-purple-600",
    },
  },
  {
    program: "ESoC",
    name: "European Summer of Code",
    eligibility: [
      "Open to all (students and professionals)",
      "No age restrictions",
      "Global participation",
      "Focus on European timezone-friendly collaboration",
    ],
    stipend: {
      amount: "€1,000 - €5,000",
      currency: "EUR",
      notes:
        "Varies by project and sponsor (e.g., prefix.dev, German Center for Open Source AI)",
    },
    programFocus: [
      "AI & Machine Learning",
      "Applied Open Source",
      "European Open Source Projects",
      "Scientific Computing",
      "Data Science",
    ],
    applicationProcess: {
      steps: [
        "Browse released projects (batches)",
        "Review project-specific requirements",
        "Follow project-specific application steps",
        "Submit application",
        "Results announced within 6 weeks",
      ],
      timeline:
        "Projects released in batches (March-April), Applications close mid-May",
      requirements: [
        "Project-specific application steps",
        "Technical skills demonstration",
        "Registration on ESoC platform",
        "Varies by project and sponsor",
      ],
    },
    officialUrl: "https://www.esoc.dev/",
    color: {
      bg: "bg-purple-100 dark:bg-purple-900/30",
      text: "text-purple-800 dark:text-purple-200",
      border: "border-purple-300 dark:border-purple-700",
      solid: "bg-purple-600",
    },
  },
]

export default function CompareProgramsPage() {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const toggleRow = (rowKey: string) => {
    setExpandedRows((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(rowKey)) {
        newSet.delete(rowKey)
      } else {
        newSet.add(rowKey)
      }
      return newSet
    })
  }

  return (
    <div className="relative min-h-screen">
      {/* Background matching landing page */}
      <div className="fixed inset-0 bg-gradient-to-b from-[#0F0B18] via-[#1A1528] to-[#271E37] -z-10" />

      {/* Flowing Organic Shapes - Purple */}
      <div className="fixed top-0 left-0 w-full h-1/2 bg-gradient-to-br from-[#533F67]/20 via-[#8A6FA0]/15 to-transparent rounded-b-[50%] blur-3xl -z-10" />
      <div className="fixed bottom-0 right-0 w-full h-1/2 bg-gradient-to-tl from-[#8A6FA0]/20 via-[#533F67]/15 to-transparent rounded-t-[50%] blur-3xl -z-10" />

      {/* Radial Gradients for Depth */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_20%_30%,rgba(138,111,160,0.15),transparent_60%)] -z-10" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_80%_70%,rgba(83,63,103,0.15),transparent_60%)] -z-10" />

      <div className="relative z-0">
        <Header />
        <NavigationSidebar onCollapseChange={setSidebarCollapsed} />

        {/* Breadcrumb Navigation */}
        <div
          className={`bg-[#271E37]/40 backdrop-blur-sm border-b border-[#8A6FA0]/30 py-3 px-4 pt-20 transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}
        >
          <div className="max-w-7xl mx-auto">
            <nav className="flex items-center gap-2 text-sm">
              <Link
                href="/"
                className="flex items-center gap-1 text-white/70 hover:text-white transition-colors"
              >
                <Home className="w-4 h-4" />
                <span>Home</span>
              </Link>
              <span className="text-white/50">/</span>
              <Link
                href="/organizations"
                className="text-white/70 hover:text-white transition-colors"
              >
                Organizations
              </Link>
              <span className="text-white/50">/</span>
              <span className="text-white font-medium">Compare Programs</span>
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <div
          className={`max-w-7xl mx-auto px-4 py-8 transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}
        >
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-3">
              <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
                Compare Open Source Programs
              </span>
            </h1>
            <p className="text-lg text-white/70">
              Find the perfect program for you by comparing eligibility,
              stipends, focus areas, and application processes
            </p>
          </div>

          {/* Comparison Table */}
          <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-lg shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-[#533F67]/40 border-b-2 border-[#8A6FA0]/30">
                    <th className="text-left p-4 font-semibold text-white sticky left-0 bg-[#533F67]/40 z-10 min-w-[200px]">
                      Feature
                    </th>
                    {programData.map((program) => (
                      <th
                        key={program.program}
                        className={`p-4 text-center min-w-[250px] bg-[#271E37]/60 border-l border-[#8A6FA0]/30`}
                      >
                        <div className="flex flex-col items-center gap-2">
                          <div
                            className={`px-4 py-2 rounded-full font-bold text-sm ${program.color.solid} text-white`}
                          >
                            {program.program}
                          </div>
                          <div className="text-xs font-medium text-white/70">
                            {program.name}
                          </div>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {/* Eligibility Row */}
                  <tr className="border-b border-[#8A6FA0]/30 hover:bg-[#271E37]/40 transition-colors">
                    <td className="p-4 font-semibold text-white sticky left-0 bg-[#271E37]/40 z-10">
                      <div className="flex items-center gap-2">
                        <Info className="w-4 h-4 text-white/70" />
                        Eligibility
                      </div>
                    </td>
                    {programData.map((program) => (
                      <td
                        key={program.program}
                        className="p-4 border-l border-[#8A6FA0]/30"
                      >
                        <ul className="space-y-2">
                          {program.eligibility.map((item, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2 text-sm"
                            >
                              <CheckCircle2 className="w-4 h-4 text-[#34A853] mt-0.5 flex-shrink-0" />
                              <span className="text-white/90">{item}</span>
                            </li>
                          ))}
                        </ul>
                      </td>
                    ))}
                  </tr>

                  {/* Stipend Amount Row */}
                  <tr className="border-b border-[#8A6FA0]/30 hover:bg-[#271E37]/40 transition-colors">
                    <td className="p-4 font-semibold text-white sticky left-0 bg-[#271E37]/40 z-10">
                      <div className="flex items-center gap-2">
                        <Info className="w-4 h-4 text-white/70" />
                        Stipend Amount
                      </div>
                    </td>
                    {programData.map((program) => (
                      <td
                        key={program.program}
                        className="p-4 border-l border-[#8A6FA0]/30"
                      >
                        <div className="space-y-2">
                          <div className="text-lg font-bold text-white">
                            {program.stipend.amount}
                          </div>
                          <div className="text-sm text-white/70">
                            {program.stipend.currency}
                          </div>
                          {program.stipend.notes && (
                            <div className="text-xs text-white/60 italic mt-1">
                              {program.stipend.notes}
                            </div>
                          )}
                        </div>
                      </td>
                    ))}
                  </tr>

                  {/* Program Focus Row */}
                  <tr className="border-b border-[#8A6FA0]/30 hover:bg-[#271E37]/40 transition-colors">
                    <td className="p-4 font-semibold text-white sticky left-0 bg-[#271E37]/40 z-10">
                      <div className="flex items-center gap-2">
                        <Info className="w-4 h-4 text-white/70" />
                        Program Focus
                      </div>
                    </td>
                    {programData.map((program) => (
                      <td
                        key={program.program}
                        className="p-4 border-l border-[#8A6FA0]/30"
                      >
                        <div className="flex flex-wrap gap-2">
                          {program.programFocus.map((focus, idx) => (
                            <span
                              key={idx}
                              className={`px-3 py-1 rounded-full text-xs font-medium bg-[#8A6FA0]/20 text-white border border-[#8A6FA0]/40`}
                            >
                              {focus}
                            </span>
                          ))}
                        </div>
                      </td>
                    ))}
                  </tr>

                  {/* Application Process Row */}
                  <tr className="border-b border-[#8A6FA0]/30">
                    <td className="p-4 font-semibold text-white sticky left-0 bg-[#271E37]/40 z-10 align-top">
                      <div className="flex items-center gap-2">
                        <Info className="w-4 h-4 text-white/70" />
                        Application Process
                      </div>
                    </td>
                    {programData.map((program) => {
                      const rowKey = `app-process-${program.program}`
                      const isExpanded = expandedRows.has(rowKey)
                      return (
                        <td
                          key={program.program}
                          className="p-4 border-l border-[#8A6FA0]/30"
                        >
                          <button
                            onClick={() => toggleRow(rowKey)}
                            className="w-full text-left flex items-center justify-between group mb-2"
                          >
                            <span className="font-medium text-white group-hover:text-[#B899D6] transition-colors">
                              View Details
                            </span>
                            <span className="text-white/70">
                              {isExpanded ? "▼" : "▶"}
                            </span>
                          </button>
                          {isExpanded && (
                            <div className="mt-4 space-y-4">
                              <div>
                                <h4 className="font-semibold text-sm text-white mb-2">
                                  Steps:
                                </h4>
                                <ol className="list-decimal list-inside space-y-1 text-sm text-white/90">
                                  {program.applicationProcess.steps.map(
                                    (step, idx) => (
                                      <li key={idx}>{step}</li>
                                    )
                                  )}
                                </ol>
                              </div>
                              <div>
                                <h4 className="font-semibold text-sm text-white mb-1">
                                  Timeline:
                                </h4>
                                <p className="text-sm text-white/70">
                                  {program.applicationProcess.timeline}
                                </p>
                              </div>
                              <div>
                                <h4 className="font-semibold text-sm text-white mb-2">
                                  Requirements:
                                </h4>
                                <ul className="space-y-1 text-sm text-white/90">
                                  {program.applicationProcess.requirements.map(
                                    (req, idx) => (
                                      <li
                                        key={idx}
                                        className="flex items-start gap-2"
                                      >
                                        <span className="text-[#B899D6]">
                                          •
                                        </span>
                                        <span>{req}</span>
                                      </li>
                                    )
                                  )}
                                </ul>
                              </div>
                              <a
                                href={program.officialUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white ${program.color.solid} hover:opacity-90 transition-opacity`}
                              >
                                Visit Official Site
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            </div>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Additional Information */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-lg p-6">
              <h3 className="text-xl font-bold text-white mb-4">
                💡 Tips for Choosing
              </h3>
              <ul className="space-y-3 text-white/70">
                <li className="flex items-start gap-2">
                  <span className="text-[#B899D6] mt-0.5">•</span>
                  <span className="flex-1">
                    <strong className="text-white">GSoC</strong> is best if you
                    want a wide variety of projects and technologies. Great for
                    beginners exploring different domains.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#B899D6] mt-0.5">•</span>
                  <span className="flex-1">
                    <strong className="text-white">LFX</strong> is ideal for
                    cloud native and infrastructure projects. Perfect if you
                    want to work with Kubernetes, CNCF, or Linux kernel.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#B899D6] mt-0.5">•</span>
                  <span className="flex-1">
                    <strong className="text-white">SoB</strong> is perfect if
                    you&apos;re passionate about Bitcoin and blockchain. Ideal
                    for developers interested in cryptocurrency and
                    decentralized systems.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#B899D6] mt-0.5">•</span>
                  <span className="flex-1">
                    <strong className="text-white">ESoC</strong> focuses on
                    AI/ML and European open source projects. Best for those
                    interested in machine learning, data science, and scientific
                    computing.
                  </span>
                </li>
              </ul>
            </div>

            <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-lg p-6">
              <h3 className="text-xl font-bold text-white mb-3">
                📅 Application Timeline
              </h3>
              <div className="space-y-3 text-sm">
                <div>
                  <div className="font-semibold text-white">GSoC</div>
                  <div className="text-white/70">
                    March - April (Applications)
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-white">LFX</div>
                  <div className="text-white/70">
                    Three terms: Spring (Jan), Summer (Apr), Fall (Jul)
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-white">SoB</div>
                  <div className="text-white/70">
                    January - March (Applications)
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-white">ESoC</div>
                  <div className="text-white/70">
                    March - May (Applications)
                  </div>
                </div>
              </div>
              <Link
                href="/timeline"
                className="mt-4 inline-flex items-center gap-2 text-[#B899D6] hover:text-[#8A6FA0] hover:underline text-sm font-medium transition-colors"
              >
                View detailed timeline →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
