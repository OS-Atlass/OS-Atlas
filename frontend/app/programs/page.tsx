"use client"

import Link from "next/link"
import { ArrowRight, GitCompare, Calendar, ExternalLink } from "lucide-react"
import Header from "@/components/Header"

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
        bg: "bg-blue-100 dark:bg-blue-900/30",
        text: "text-blue-800 dark:text-blue-200",
        border: "border-blue-300 dark:border-blue-700",
        solid: "bg-blue-600",
      }
    case "purple":
      return {
        bg: "bg-purple-100 dark:bg-purple-900/30",
        text: "text-purple-800 dark:text-purple-200",
        border: "border-purple-300 dark:border-purple-700",
        solid: "bg-purple-600",
      }
    case "orange":
      return {
        bg: "bg-orange-100 dark:bg-orange-900/30",
        text: "text-orange-800 dark:text-orange-200",
        border: "border-orange-300 dark:border-orange-700",
        solid: "bg-orange-600",
      }
    case "green":
      return {
        bg: "bg-green-100 dark:bg-green-900/30",
        text: "text-green-800 dark:text-green-200",
        border: "border-green-300 dark:border-green-700",
        solid: "bg-green-600",
      }
    default:
      return {
        bg: "bg-gray-100 dark:bg-gray-900/30",
        text: "text-gray-800 dark:text-gray-200",
        border: "border-gray-300 dark:border-gray-700",
        solid: "bg-gray-600",
      }
  }
}

export default function ProgramsPage() {
  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Breadcrumb Navigation */}
      <div className="bg-muted/50 border-b border-border py-3 px-4">
        <div className="max-w-7xl mx-auto">
          <nav className="flex items-center gap-2 text-sm">
            <Link
              href="/"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Home
            </Link>
            <span className="text-muted-foreground">/</span>
            <span className="text-foreground font-medium">Programs</span>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-3">
            Open Source Programs
          </h1>
          <p className="text-lg text-muted-foreground">
            Explore and compare mentorship programs that help you contribute to
            open source
          </p>
        </div>

        {/* Compare Programs CTA */}
        <div className="mb-8 bg-gradient-to-r from-orange-500 to-orange-600 dark:from-orange-600 dark:to-orange-700 text-white rounded-lg p-6 shadow-lg">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <GitCompare className="w-8 h-8" />
              <div>
                <h2 className="text-2xl font-bold mb-1">
                  Compare All Programs
                </h2>
                <p className="text-orange-100">
                  See side-by-side comparison of eligibility, stipends, focus
                  areas, and more
                </p>
              </div>
            </div>
            <Link
              href="/programs/compare"
              className="px-6 py-3 bg-white text-orange-600 rounded-lg font-semibold hover:bg-orange-50 transition-colors flex items-center gap-2 shadow-md"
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
                className={`bg-card border-2 ${colors.border} rounded-lg p-6 hover:shadow-lg transition-shadow`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div
                      className={`inline-block px-4 py-2 rounded-full font-bold text-lg mb-2 ${colors.bg} ${colors.text} ${colors.border} border-2`}
                    >
                      {program.name}
                    </div>
                    <h3 className="text-xl font-bold text-foreground">
                      {program.fullName}
                    </h3>
                  </div>
                </div>
                <p className="text-muted-foreground mb-4">
                  {program.description}
                </p>
                <div className="flex items-center gap-3">
                  <a
                    href={program.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`px-4 py-2 rounded-lg text-sm font-semibold text-white ${colors.solid} hover:opacity-90 transition-opacity flex items-center gap-2`}
                  >
                    Visit Official Site
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <Link
                    href={`/organizations?program=${program.name}`}
                    className="px-4 py-2 rounded-lg text-sm font-medium text-foreground border border-border hover:bg-muted transition-colors"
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
            href="/timeline"
            className="bg-card border border-border rounded-lg p-6 hover:shadow-md transition-shadow group"
          >
            <div className="flex items-center gap-3 mb-2">
              <Calendar className="w-6 h-6 text-primary" />
              <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors">
                Program Timeline
              </h3>
            </div>
            <p className="text-muted-foreground">
              View application periods, proposal deadlines, and coding phases
              for all programs
            </p>
            <div className="mt-4 text-primary font-medium flex items-center gap-2">
              View Timeline <ArrowRight className="w-4 h-4" />
            </div>
          </Link>

          <Link
            href="/organizations"
            className="bg-card border border-border rounded-lg p-6 hover:shadow-md transition-shadow group"
          >
            <div className="flex items-center gap-3 mb-2">
              <ExternalLink className="w-6 h-6 text-primary" />
              <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors">
                Browse Organizations
              </h3>
            </div>
            <p className="text-muted-foreground">
              Explore all participating organizations across GSoC, LFX, SoB, and
              ESoC
            </p>
            <div className="mt-4 text-primary font-medium flex items-center gap-2">
              Browse Now <ArrowRight className="w-4 h-4" />
            </div>
          </Link>
        </div>
      </div>
    </div>
  )
}
