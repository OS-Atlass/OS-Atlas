"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { ExternalLink, CheckCircle2, Info, ChevronDown } from "lucide-react"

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
      amount: "₹2,13,984 - ₹5,35,200",
      currency: "INR",
      notes:
        "Amount varies by project size (175h or 350h) and location (approx. $2,400 - $6,000 USD)",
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
        "Submit proposal (10-20 pages)",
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
      amount: "₹1,02,300 - ₹5,11,500",
      currency: "INR",
      notes:
        "Varies by project and sponsor (e.g., prefix.dev, German Center for Open Source AI) (approx. €1,000 - €5,000 EUR)",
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

  const toggleRow = () => {
    setExpandedRows((prev) => {
      // Generate all row keys
      const allRowKeys = programData.map(
        (program) => `app-process-${program.program}`
      )

      // Check if all rows are currently expanded
      const allExpanded = allRowKeys.every((key) => prev.has(key))

      // If all are expanded, collapse all; otherwise expand all
      if (allExpanded) {
        return new Set<string>()
      } else {
        return new Set(allRowKeys)
      }
    })
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* Header */}
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2 sm:mb-3">
          <span className="bg-gradient-to-r from-foreground via-[#8A6FA0] to-foreground dark:from-white dark:via-[#B899D6] dark:to-white bg-clip-text text-transparent">
            Compare Open Source Programs
          </span>
        </h1>
        <p className="text-sm sm:text-base md:text-lg text-muted-foreground dark:text-white/70">
          Find the perfect program for you by comparing eligibility, stipends,
          focus areas, and application processes
        </p>
      </div>

      {/* Comparison Table */}
      <div className="bg-card/50 dark:bg-[#271E37]/40 backdrop-blur-md border border-border dark:border-[#8A6FA0]/30 rounded-lg shadow-lg overflow-hidden">
        <div className="overflow-x-auto -mx-4 sm:mx-0">
          <div className="inline-block min-w-full align-middle">
            <table className="w-full border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-muted/50 dark:bg-[#533F67]/40 border-b-2 border-border dark:border-[#8A6FA0]/30">
                  <th className="text-left p-3 sm:p-4 font-semibold text-xs sm:text-sm text-foreground dark:text-white sticky left-0 bg-muted/50 dark:bg-[#533F67]/40 z-10 min-w-[150px] sm:min-w-[200px]">
                    Feature
                  </th>
                  {programData.map((program) => (
                    <th
                      key={program.program}
                      className={`p-3 sm:p-4 text-center min-w-[200px] sm:min-w-[250px] bg-card/50 dark:bg-[#271E37]/60 border-l border-border dark:border-[#8A6FA0]/30`}
                    >
                      <div className="flex flex-col items-center gap-1.5 sm:gap-2">
                        <div className="relative w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center mb-1">
                          {getProgramLogo(program.program) && (
                            <Image
                              src={getProgramLogo(program.program)}
                              alt={`${program.program} logo`}
                              width={48}
                              height={48}
                              className="object-contain w-full h-full"
                              loading="lazy"
                              quality={85}
                              onError={(e) => {
                                e.currentTarget.style.display = "none"
                              }}
                            />
                          )}
                        </div>
                        <div
                          className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full font-bold text-xs sm:text-sm ${program.color.solid} text-white`}
                        >
                          {program.program}
                        </div>
                        <div className="text-[10px] sm:text-xs font-medium text-muted-foreground dark:text-white/70 text-center px-1">
                          {program.name}
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {/* Eligibility Row */}
                <tr className="border-b border-border dark:border-[#8A6FA0]/30 hover:bg-muted/30 dark:hover:bg-[#271E37]/40 transition-colors">
                  <td className="p-3 sm:p-4 font-semibold text-xs sm:text-sm text-foreground dark:text-white sticky left-0 bg-card/50 dark:bg-[#271E37]/40 z-10">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <Info className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground dark:text-white/70 flex-shrink-0" />
                      <span>Eligibility</span>
                    </div>
                  </td>
                  {programData.map((program) => (
                    <td
                      key={program.program}
                      className="p-3 sm:p-4 border-l border-border dark:border-[#8A6FA0]/30"
                    >
                      <ul className="space-y-1.5 sm:space-y-2">
                        {program.eligibility.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-1.5 sm:gap-2 text-xs sm:text-sm"
                          >
                            <CheckCircle2 className="w-3 h-3 sm:w-4 sm:h-4 text-[#34A853] mt-0.5 flex-shrink-0" />
                            <span className="text-foreground/90 dark:text-white/90">
                              {item}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>

                {/* Stipend Amount Row */}
                <tr className="border-b border-border dark:border-[#8A6FA0]/30 hover:bg-muted/30 dark:hover:bg-[#271E37]/40 transition-colors">
                  <td className="p-3 sm:p-4 font-semibold text-xs sm:text-sm text-foreground dark:text-white sticky left-0 bg-card/50 dark:bg-[#271E37]/40 z-10">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <Info className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground dark:text-white/70 flex-shrink-0" />
                      <span>Stipend Amount</span>
                    </div>
                  </td>
                  {programData.map((program) => (
                    <td
                      key={program.program}
                      className="p-3 sm:p-4 border-l border-border dark:border-[#8A6FA0]/30"
                    >
                      <div className="space-y-1.5 sm:space-y-2">
                        <div className="text-sm sm:text-base md:text-lg font-bold text-foreground dark:text-white">
                          {program.stipend.amount}
                        </div>
                        <div className="text-xs sm:text-sm text-muted-foreground dark:text-white/70">
                          {program.stipend.currency}
                        </div>
                        {program.stipend.notes && (
                          <div className="text-[10px] sm:text-xs text-muted-foreground dark:text-white/60 italic mt-1">
                            {program.stipend.notes}
                          </div>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Program Focus Row */}
                <tr className="border-b border-border dark:border-[#8A6FA0]/30 hover:bg-muted/30 dark:hover:bg-[#271E37]/40 transition-colors">
                  <td className="p-3 sm:p-4 font-semibold text-xs sm:text-sm text-foreground dark:text-white sticky left-0 bg-card/50 dark:bg-[#271E37]/40 z-10">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <Info className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground dark:text-white/70 flex-shrink-0" />
                      <span>Program Focus</span>
                    </div>
                  </td>
                  {programData.map((program) => (
                    <td
                      key={program.program}
                      className="p-3 sm:p-4 border-l border-border dark:border-[#8A6FA0]/30"
                    >
                      <div className="flex flex-wrap gap-1.5 sm:gap-2">
                        {program.programFocus.map((focus, idx) => (
                          <span
                            key={idx}
                            className={`px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-medium bg-[#8A6FA0]/10 dark:bg-[#8A6FA0]/20 text-foreground dark:text-white border border-[#8A6FA0]/30 dark:border-[#8A6FA0]/40`}
                          >
                            {focus}
                          </span>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Application Process Row */}
                <tr className="border-b border-border dark:border-[#8A6FA0]/30">
                  <td className="p-3 sm:p-4 font-semibold text-xs sm:text-sm text-foreground dark:text-white sticky left-0 bg-card/50 dark:bg-[#271E37]/40 z-10 align-top">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <Info className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground dark:text-white/70 flex-shrink-0" />
                      <span>Application Process</span>
                    </div>
                  </td>
                  {programData.map((program) => {
                    const rowKey = `app-process-${program.program}`
                    const isExpanded = expandedRows.has(rowKey)
                    // Check if all rows are expanded
                    const allRowKeys = programData.map(
                      (p) => `app-process-${p.program}`
                    )
                    const allExpanded = allRowKeys.every((key) =>
                      expandedRows.has(key)
                    )
                    return (
                      <td
                        key={program.program}
                        className="p-3 sm:p-4 border-l border-border dark:border-[#8A6FA0]/30"
                      >
                        <button
                          onClick={toggleRow}
                          className="w-full text-left flex items-center justify-between group mb-2"
                        >
                          <span className="font-medium text-xs sm:text-sm text-foreground dark:text-white group-hover:text-[#8A6FA0] dark:group-hover:text-[#B899D6] transition-colors">
                            View Details
                          </span>
                          <ChevronDown
                            className={`w-3 h-3 sm:w-4 sm:h-4 text-white/70 transition-transform duration-300 flex-shrink-0 ${
                              allExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                        {isExpanded && (
                          <div className="mt-3 sm:mt-4 space-y-3 sm:space-y-4">
                            <div>
                              <h4 className="font-semibold text-xs sm:text-sm text-white mb-1.5 sm:mb-2">
                                Steps:
                              </h4>
                              <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm text-white/90">
                                {program.applicationProcess.steps.map(
                                  (step, idx) => (
                                    <li key={idx}>{step}</li>
                                  )
                                )}
                              </ol>
                            </div>
                            <div>
                              <h4 className="font-semibold text-xs sm:text-sm text-white mb-1">
                                Timeline:
                              </h4>
                              <p className="text-xs sm:text-sm text-white/70">
                                {program.applicationProcess.timeline}
                              </p>
                            </div>
                            <div>
                              <h4 className="font-semibold text-xs sm:text-sm text-white mb-1.5 sm:mb-2">
                                Requirements:
                              </h4>
                              <ul className="space-y-1 text-xs sm:text-sm text-white/90">
                                {program.applicationProcess.requirements.map(
                                  (req, idx) => (
                                    <li
                                      key={idx}
                                      className="flex items-start gap-1.5 sm:gap-2"
                                    >
                                      <span className="text-[#B899D6] flex-shrink-0">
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
                              className={`inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium text-white ${program.color.solid} hover:opacity-90 transition-opacity`}
                            >
                              Visit Official Site
                              <ExternalLink className="w-3 h-3 sm:w-4 sm:h-4" />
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
      </div>

      {/* Additional Information */}
      <div className="mt-6 sm:mt-8 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-lg p-4 sm:p-5 md:p-6">
          <h3 className="text-lg sm:text-xl font-bold text-white mb-3 sm:mb-4">
            💡 Tips for Choosing
          </h3>
          <ul className="space-y-2 sm:space-y-3 text-sm sm:text-base text-white/70">
            <li className="flex items-start gap-2">
              <span className="text-[#B899D6] mt-0.5">•</span>
              <span className="flex-1">
                <strong className="text-white">GSoC</strong> is best if you want
                a wide variety of projects and technologies. Great for beginners
                exploring different domains.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-[#B899D6] mt-0.5">•</span>
              <span className="flex-1">
                <strong className="text-white">LFX</strong> is ideal for cloud
                native and infrastructure projects. Perfect if you want to work
                with Kubernetes, CNCF, or Linux kernel.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-[#B899D6] mt-0.5">•</span>
              <span className="flex-1">
                <strong className="text-white">SoB</strong> is perfect if
                you&apos;re passionate about Bitcoin and blockchain. Ideal for
                developers interested in cryptocurrency and decentralized
                systems.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-[#B899D6] mt-0.5">•</span>
              <span className="flex-1">
                <strong className="text-white">ESoC</strong> focuses on AI/ML
                and European open source projects. Best for those interested in
                machine learning, data science, and scientific computing.
              </span>
            </li>
          </ul>
        </div>

        <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-lg p-4 sm:p-5 md:p-6">
          <h3 className="text-lg sm:text-xl font-bold text-white mb-2 sm:mb-3">
            📅 Application Timeline
          </h3>
          <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm">
            <div>
              <div className="font-semibold text-white">GSoC</div>
              <div className="text-white/70">March - April (Applications)</div>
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
              <div className="text-white/70">March - May (Applications)</div>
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
  )
}
