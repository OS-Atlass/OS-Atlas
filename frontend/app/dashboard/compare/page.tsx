"use client"

import { useState, useEffect, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { motion } from "framer-motion"
import {
  X,
  FileText,
  Calendar,
  Tag,
  Code,
  Github,
  Globe,
  Layers,
  ExternalLink,
  ArrowLeft,
  Sparkles,
  Trophy,
  Zap,
  Activity,
  Flame,
  CheckCircle2,
  XCircle
} from "lucide-react"
import { Organization, fetchOrganizations } from "@/lib/api"
import {
  getCachedComparison,
  saveComparisonCache,
  fetchComparisonOrganizations,
} from "@/lib/comparisonPrefetch"
import { normalizeCategoryName } from "@/lib/categoryUtils"
import { normalizeTechnologyName } from "@/lib/technologyUtils"
import { getTechnologyLogo } from "@/lib/technologyLogos"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

function CompareContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const orgsParam = searchParams.get("orgs")
    if (!orgsParam) {
      setError("No organizations selected for comparison")
      setLoading(false)
      return
    }

    const slugs = orgsParam.split(",").filter(Boolean)
    if (slugs.length < 2) {
      setError("Please select at least 2 organizations to compare")
      setLoading(false)
      return
    }

    fetchOrganizationsData(slugs)
  }, [searchParams])

  const fetchOrganizationsData = async (slugs: string[]) => {
    setLoading(true)
    setError(null)

    try {
      // Try to load from cache first
      const cachedOrgs = getCachedComparison(slugs)
      if (cachedOrgs && cachedOrgs.length === slugs.length) {
        setOrganizations(cachedOrgs)
        setLoading(false)
        return
      }

      const organizations = await fetchComparisonOrganizations(slugs)

      if (organizations.length > 0) {
        saveComparisonCache(slugs, organizations)
        setOrganizations(organizations)
      } else {
        throw new Error("No organizations found")
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch organizations"
      )
    } finally {
      setLoading(false)
    }
  }

  const getBackUrl = () => {
    const orgsParam = searchParams.get("orgs")
    if (orgsParam) {
      return `/dashboard/organizations?compare=${orgsParam}`
    }
    return "/dashboard/organizations"
  }

  const getProgramColor = (program: string) => {
    switch (program) {
      case "GSoC":
        return "bg-blue-500/10 text-blue-400 border-blue-500/20 shadow-[0_0_10px_-5px_rgba(59,130,246,0.5)]"
      case "LFX":
        return "bg-cyan-500/10 text-cyan-400 border-cyan-500/20 shadow-[0_0_10px_-5px_rgba(6,182,212,0.5)]"
      case "SoB":
        return "bg-orange-500/10 text-orange-400 border-orange-500/20 shadow-[0_0_10px_-5px_rgba(249,115,22,0.5)]"
      case "ESoC":
        return "bg-green-500/10 text-green-400 border-green-500/20 shadow-[0_0_10px_-5px_rgba(34,197,94,0.5)]"
      default:
        return "bg-zinc-800/50 text-zinc-400 border-zinc-700/50"
    }
  }

  // Helper functions for metrics
  const getProjectsLastYear = (org: Organization) => {
    let maxYear = 0
    let projectCount = 0

    org.participation.forEach(p => {
      const years = p.years.sort((a, b) => b - a)
      if (years.length > 0) {
        const latestYear = years[0]
        if (latestYear > maxYear) {
          maxYear = latestYear
          projectCount = p.yearData?.[latestYear]?.num_projects || 0
        } else if (latestYear === maxYear) {
          projectCount += p.yearData?.[latestYear]?.num_projects || 0
        }
      }
    })

    return { year: maxYear, count: projectCount }
  }

  const getTotalActiveYears = (org: Organization) => {
    const allYears = new Set<number>()
    org.participation.forEach(p => {
      p.years.forEach(y => allYears.add(y))
    })
    return allYears.size
  }

  const getActiveStreak = (org: Organization) => {
    const allYears = new Set<number>()
    org.participation.forEach(p => {
      p.years.forEach(y => allYears.add(y))
    })

    const sortedYears = Array.from(allYears).sort((a, b) => b - a)
    if (sortedYears.length === 0) return 0

    let streak = 1
    for (let i = 0; i < sortedYears.length - 1; i++) {
      if (sortedYears[i] - sortedYears[i + 1] === 1) {
        streak++
      } else {
        break
      }
    }
    return streak
  }

  const getRecentActivity = (org: Organization) => {
    const allYears = new Set<number>()
    org.participation.forEach(p => {
      p.years.forEach(y => allYears.add(y))
    })

    const currentYear = new Date().getFullYear()
    // Check last 3 years (including current if available, or just previous 3)
    // Adjust logic based on data availability, assuming 2024/2025 context
    // Let's check for participation in at least 3 consecutive years ending recently

    const sortedYears = Array.from(allYears).sort((a, b) => b - a)
    if (sortedYears.length < 3) return false

    // Check if the latest year is recent (e.g., within last 2 years)
    if (currentYear - sortedYears[0] > 2) return false

    // Check if the last 3 sorted years are consecutive
    return (sortedYears[0] - sortedYears[1] === 1) && (sortedYears[1] - sortedYears[2] === 1)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-2 border-zinc-800 border-t-cyan-500 rounded-full animate-spin" />
        </div>
      </div>
    )
  }

  if (error || organizations.length === 0) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4 relative overflow-hidden">
        <div className="relative z-10 max-w-md w-full bg-zinc-900/50 backdrop-blur-xl border border-white/10 rounded-3xl p-8 text-center shadow-2xl">
          <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-500/20">
            <X className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">
            {error || "No organizations found"}
          </h2>
          <Button
            onClick={() => router.push("/dashboard/organizations")}
            className="w-full bg-cyan-500 text-black hover:bg-cyan-400 font-bold rounded-xl"
          >
            Browse Organizations
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black relative overflow-hidden selection:bg-cyan-500/30">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none fixed">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-cyan-500/10 blur-[120px] rounded-full opacity-50" />
      </div>

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 py-6">


        {/* Comparison Table Container */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative rounded-3xl border border-zinc-800 bg-zinc-900/40 backdrop-blur-xl overflow-hidden shadow-2xl"
        >
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  <th className="text-left p-6 bg-zinc-950/90 font-bold text-zinc-400 sticky left-0 z-20 min-w-[240px] backdrop-blur-xl border-r border-white/5 border-b border-white/5">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-cyan-400" />
                      <span>Organization</span>
                    </div>
                  </th>
                  {organizations.map((org) => (
                    <th
                      key={org._id}
                      className="p-6 text-center min-w-[300px] border-r border-white/5 last:border-r-0 border-b border-white/5 bg-zinc-950/40 relative group"
                    >
                      <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                      <div className="relative flex flex-col items-center gap-4">
                        <div className="w-16 h-16 relative bg-zinc-900 rounded-xl p-2 border border-zinc-800 shadow-lg group-hover:border-cyan-500/30 transition-colors">
                          {org.image_url ? (
                            <Image
                              src={org.image_url}
                              alt={org.name}
                              fill
                              className="object-contain p-1"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xl font-black text-zinc-700">
                              {org.name.substring(0, 2).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="space-y-1">
                          <div className="font-bold text-base text-white leading-tight px-4 line-clamp-1">
                            {org.name}
                          </div>
                          <Link
                            href={`/dashboard/organizations/${org.slug}`}
                            className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-cyan-400 hover:text-cyan-300 transition-colors"
                          >
                            View Details
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {/* Description */}
                <tr className="group hover:bg-white/[0.02] transition-colors">
                  <td className="p-6 font-medium text-zinc-300 sticky left-0 bg-zinc-950/90 backdrop-blur-xl border-r border-white/5 z-10">
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        <FileText className="w-4 h-4" />
                      </div>
                      Description
                    </div>
                  </td>
                  {organizations.map((org) => (
                    <td
                      key={org._id}
                      className="p-6 text-zinc-400 leading-relaxed border-r border-white/5 last:border-r-0 align-top text-center"
                    >
                      <div className="line-clamp-3 text-xs max-w-xs mx-auto">
                        {org.description}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Programs */}
                <tr className="group hover:bg-white/[0.02] transition-colors">
                  <td className="p-6 font-medium text-zinc-300 sticky left-0 bg-zinc-950/90 backdrop-blur-xl border-r border-white/5 z-10">
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 rounded-md bg-green-500/10 text-green-400 border border-green-500/20">
                        <Layers className="w-4 h-4" />
                      </div>
                      Programs
                    </div>
                  </td>
                  {organizations.map((org) => (
                    <td
                      key={org._id}
                      className="p-6 border-r border-white/5 last:border-r-0 align-middle"
                    >
                      <div className="flex flex-wrap gap-2 justify-center">
                        {org.participation.map((p, idx) => (
                          <span
                            key={idx}
                            className={cn(
                              "px-2.5 py-0.5 rounded-md text-[10px] font-bold border",
                              getProgramColor(p.program)
                            )}
                          >
                            {p.program}
                          </span>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Category */}
                <tr className="group hover:bg-white/[0.02] transition-colors">
                  <td className="p-6 font-medium text-zinc-300 sticky left-0 bg-zinc-950/90 backdrop-blur-xl border-r border-white/5 z-10">
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 rounded-md bg-purple-500/10 text-purple-400 border border-purple-500/20">
                        <Tag className="w-4 h-4" />
                      </div>
                      Category
                    </div>
                  </td>
                  {organizations.map((org) => (
                    <td
                      key={org._id}
                      className="p-6 text-center border-r border-white/5 last:border-r-0 align-middle"
                    >
                      <span className="inline-flex px-3 py-1 rounded-full text-[10px] font-bold bg-purple-500/10 text-purple-300 border border-purple-500/20">
                        {normalizeCategoryName(org.category)}
                      </span>
                    </td>
                  ))}
                </tr>

                {/* Technologies */}
                <tr className="group hover:bg-white/[0.02] transition-colors">
                  <td className="p-6 font-medium text-zinc-300 sticky left-0 bg-zinc-950/90 backdrop-blur-xl border-r border-white/5 z-10">
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 rounded-md bg-pink-500/10 text-pink-400 border border-pink-500/20">
                        <Code className="w-4 h-4" />
                      </div>
                      Technologies
                    </div>
                  </td>
                  {organizations.map((org) => (
                    <td
                      key={org._id}
                      className="p-6 border-r border-white/5 last:border-r-0 align-middle"
                    >
                      <div className="flex flex-wrap gap-1.5 justify-center max-w-xs mx-auto">
                        {org.technologies.slice(0, 10).map((tech, idx) => {
                          const normalizedTech = normalizeTechnologyName(tech)
                          if (!normalizedTech) return null
                          const logoUrl = getTechnologyLogo(normalizedTech)
                          return (
                            <span
                              key={idx}
                              className="px-2 py-1 text-[10px] font-medium bg-zinc-900 text-zinc-400 rounded border border-zinc-800 flex items-center gap-1.5"
                            >
                              {logoUrl && (
                                <Image
                                  src={logoUrl}
                                  alt={normalizedTech}
                                  width={10}
                                  height={10}
                                  className="w-2.5 h-2.5 object-contain opacity-60"
                                  onError={(e) => {
                                    e.currentTarget.style.display = "none"
                                  }}
                                  unoptimized
                                />
                              )}
                              <span>{normalizedTech}</span>
                            </span>
                          )
                        })}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Projects (Last Year) */}
                <tr className="group hover:bg-white/[0.02] transition-colors">
                  <td className="p-6 font-medium text-zinc-300 sticky left-0 bg-zinc-950/90 backdrop-blur-xl border-r border-white/5 z-10">
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 rounded-md bg-teal-500/10 text-teal-400 border border-teal-500/20">
                        <Zap className="w-4 h-4" />
                      </div>
                      Projects (Last Year)
                    </div>
                  </td>
                  {organizations.map((org) => {
                    const { year, count } = getProjectsLastYear(org)
                    return (
                      <td
                        key={org._id}
                        className="p-6 border-r border-white/5 last:border-r-0 align-middle text-center"
                      >
                        <div className="flex flex-col items-center">
                          <span className="text-xl font-black text-white">{count}</span>
                          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                            in {year > 0 ? year : "-"}
                          </span>
                        </div>
                      </td>
                    )
                  })}
                </tr>

                {/* Total Active Years */}
                <tr className="group hover:bg-white/[0.02] transition-colors">
                  <td className="p-6 font-medium text-zinc-300 sticky left-0 bg-zinc-950/90 backdrop-blur-xl border-r border-white/5 z-10">
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 rounded-md bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">
                        <Trophy className="w-4 h-4" />
                      </div>
                      Total Active Years
                    </div>
                  </td>
                  {organizations.map((org) => (
                    <td
                      key={org._id}
                      className="p-6 border-r border-white/5 last:border-r-0 align-middle text-center"
                    >
                      <span className="text-lg font-bold text-yellow-400">
                        {getTotalActiveYears(org)}
                      </span>
                    </td>
                  ))}
                </tr>

                {/* Active Streak */}
                <tr className="group hover:bg-white/[0.02] transition-colors">
                  <td className="p-6 font-medium text-zinc-300 sticky left-0 bg-zinc-950/90 backdrop-blur-xl border-r border-white/5 z-10">
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 rounded-md bg-orange-500/10 text-orange-400 border border-orange-500/20">
                        <Flame className="w-4 h-4" />
                      </div>
                      Active Streak
                    </div>
                  </td>
                  {organizations.map((org) => (
                    <td
                      key={org._id}
                      className="p-6 border-r border-white/5 last:border-r-0 align-middle text-center"
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span className="text-lg font-bold text-orange-400">
                          {getActiveStreak(org)}
                        </span>
                        <span className="text-xs text-zinc-500 font-medium">years</span>
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Recent Activity (3 Years) */}
                <tr className="group hover:bg-white/[0.02] transition-colors">
                  <td className="p-6 font-medium text-zinc-300 sticky left-0 bg-zinc-950/90 backdrop-blur-xl border-r border-white/5 z-10">
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                        <Activity className="w-4 h-4" />
                      </div>
                      Recent Activity (3y)
                    </div>
                  </td>
                  {organizations.map((org) => (
                    <td
                      key={org._id}
                      className="p-6 border-r border-white/5 last:border-r-0 align-middle text-center"
                    >
                      {getRecentActivity(org) ? (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-500/10 text-green-400 border border-green-500/20">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span className="text-[10px] font-bold uppercase tracking-wider">Consistent</span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-800/50 text-zinc-500 border border-zinc-700/50">
                          <XCircle className="w-3.5 h-3.5" />
                          <span className="text-[10px] font-bold uppercase tracking-wider">Irregular</span>
                        </div>
                      )}
                    </td>
                  ))}
                </tr>

                {/* Links */}
                <tr className="group hover:bg-white/[0.02] transition-colors">
                  <td className="p-6 font-medium text-zinc-300 sticky left-0 bg-zinc-950/90 backdrop-blur-xl border-r border-white/5 z-10">
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 rounded-md bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                        <Globe className="w-4 h-4" />
                      </div>
                      Links
                    </div>
                  </td>
                  {organizations.map((org) => (
                    <td
                      key={org._id}
                      className="p-6 text-center border-r border-white/5 last:border-r-0 align-middle"
                    >
                      <div className="flex flex-col gap-2 items-center">
                        <a
                          href={org.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 text-xs font-bold text-white hover:text-cyan-400 transition-colors"
                        >
                          <Globe className="w-3.5 h-3.5" />
                          Website
                        </a>
                        {org.github_url && (
                          <a
                            href={org.github_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-xs font-bold text-zinc-400 hover:text-white transition-colors"
                          >
                            <Github className="w-3.5 h-3.5" />
                            GitHub
                          </a>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-black flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-2 border-zinc-800 border-t-cyan-500 rounded-full animate-spin" />
          </div>
        </div>
      }
    >
      <CompareContent />
    </Suspense>
  )
}
