"use client"

import React, { useEffect, useState, useMemo } from "react"
import { useParams, useRouter } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { Github, ExternalLink, Users, Code2 } from "lucide-react"
import {
  Bar,
  BarChart,
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts"
import { motion } from "framer-motion"
import {
  fetchOrganizationBySlug,
  Organization,
  fetchOrganizations,
} from "@/lib/api"
import {
  getCachedIndividualOrg,
  saveIndividualOrgCache,
  loadIndividualOrgCache,
} from "@/lib/individualOrgPrefetch"
import SuggestEditButton from "@/components/SuggestEditButton"
import WishlistButton from "@/components/WishlistButton"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Navbar } from "@/components/landing_page/Navbar"
import { Footer } from "@/components/landing_page/Footer"

// Helper function to extract GitHub URL
function extractGitHubUrl(url: string): string | null {
  if (!url) return null
  if (url.includes("github.com")) {
    const match = url.match(/github\.com[/:]([^/]+)\/([^/]+)/)
    if (match) {
      return `https://github.com/${match[1]}/${match[2]}`
    }
    return url
  }
  return null
}

// Organization Logo Component with Fallback
function OrganizationLogo({
  url,
  name,
  size = "sm",
}: {
  url?: string | null
  name: string
  size?: "sm" | "lg"
}) {
  const [error, setError] = useState(false)

  if (url && !error) {
    return (
      <Image
        src={url}
        alt={name}
        fill
        className="object-contain p-1"
        onError={() => setError(true)}
        unoptimized
      />
    )
  }

  return (
    <span
      className={cn(
        "font-black text-zinc-700",
        size === "lg" ? "text-2xl" : "text-[10px]"
      )}
    >
      {name.substring(0, 2).toUpperCase()}
    </span>
  )
}

// Modern Advanced Chart Component
function ProjectsChart({ organization }: { organization: Organization }) {
  const [chartType, setChartType] = React.useState<"bar" | "area">("bar")

  const chartData = useMemo(() => {
    const yearDataMap: Record<number, { year: number; total: number }> = {}

    organization.participation.forEach((participation) => {
      if (participation.yearData) {
        Object.entries(participation.yearData).forEach(([year, data]) => {
          const yearNum = parseInt(year)
          if (!yearDataMap[yearNum]) {
            yearDataMap[yearNum] = { year: yearNum, total: 0 }
          }
          yearDataMap[yearNum].total += data.num_projects
        })
      }
    })

    return Object.values(yearDataMap)
      .sort((a, b) => a.year - b.year)
      .map((item) => ({
        year: item.year.toString(),
        total: item.total,
      }))
  }, [organization])

  if (chartData.length === 0) {
    return (
      <div className="text-center py-12 text-zinc-500">
        <p>No project data available yet.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex items-center justify-between shrink-0">
        <h3 className="text-lg font-bold text-white">Completed Projects</h3>
        <div className="flex bg-zinc-900/50 rounded-lg p-1 border border-zinc-800">
          <button
            onClick={() => setChartType("bar")}
            className={cn(
              "px-3 py-1.5 text-xs font-medium rounded-md transition-all",
              chartType === "bar"
                ? "bg-cyan-500 text-black shadow-lg shadow-cyan-500/20"
                : "text-zinc-400 hover:text-white"
            )}
          >
            Bar
          </button>
          <button
            onClick={() => setChartType("area")}
            className={cn(
              "px-3 py-1.5 text-xs font-medium rounded-md transition-all",
              chartType === "area"
                ? "bg-cyan-500 text-black shadow-lg shadow-cyan-500/20"
                : "text-zinc-400 hover:text-white"
            )}
          >
            Area
          </button>
        </div>
      </div>

      <div className="flex-1 w-full min-h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === "bar" ? (
            <BarChart data={chartData} barCategoryGap="20%">
              <defs>
                <linearGradient id="fillTotal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={1} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.3} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255, 255, 255, 0.05)"
                vertical={false}
              />
              <XAxis
                dataKey="year"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                tickMargin={10}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                tickMargin={10}
              />
              <Tooltip
                cursor={{ fill: "rgba(6, 182, 212, 0.1)", radius: 8 }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null
                  return (
                    <div className="rounded-xl border border-zinc-800 bg-black/90 backdrop-blur-xl p-3 shadow-2xl">
                      <p className="text-sm font-bold text-white mb-1">
                        {label}
                      </p>
                      <div className="flex items-center gap-2 text-xs">
                        <div className="w-2 h-2 rounded-full bg-cyan-500" />
                        <span className="text-zinc-400">Projects:</span>
                        <span className="font-bold text-cyan-400">
                          {payload[0].value}
                        </span>
                      </div>
                    </div>
                  )
                }}
              />
              <Bar
                dataKey="total"
                fill="url(#fillTotal)"
                radius={[6, 6, 0, 0]}
                maxBarSize={40}
              />
            </BarChart>
          ) : (
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="fillAreaTotal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255, 255, 255, 0.05)"
                vertical={false}
              />
              <XAxis
                dataKey="year"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                tickMargin={10}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                tickMargin={10}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null
                  return (
                    <div className="rounded-xl border border-zinc-800 bg-black/90 backdrop-blur-xl p-3 shadow-2xl">
                      <p className="text-sm font-bold text-white mb-1">
                        {label}
                      </p>
                      <div className="flex items-center gap-2 text-xs">
                        <div className="w-2 h-2 rounded-full bg-cyan-500" />
                        <span className="text-zinc-400">Projects:</span>
                        <span className="font-bold text-cyan-400">
                          {payload[0].value}
                        </span>
                      </div>
                    </div>
                  )
                }}
              />
              <Area
                type="monotone"
                dataKey="total"
                stroke="#06b6d4"
                strokeWidth={3}
                fill="url(#fillAreaTotal)"
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  )
}

// Project Card Component
function ProjectCard({
  project,
  program,
}: {
  project: {
    title: string
    short_description?: string
    description?: string
    student_name?: string
    code_url?: string
    proposal_id?: string
    project_url?: string
    project_size?: string
    difficulty?: string
    track?: string
    mentor_name?: string
    sponsor?: string
    hub?: string
    skills?: string[]
  }
  program: "GSoC" | "LFX" | "SoB" | "ESoC"
  organization: Organization
}) {
  const programColors = {
    GSoC: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    LFX: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    SoB: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    ESoC: "bg-green-500/10 text-green-400 border-green-500/20",
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="group relative p-5 rounded-2xl border border-zinc-800 bg-black/40 backdrop-blur-xl hover:border-cyan-500/30 transition-all duration-300 hover:shadow-[0_0_30px_rgba(6,182,212,0.1)]"
    >
      <div className="flex items-start justify-between mb-3">
        <span
          className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full border ${programColors[program]}`}
        >
          {program}
        </span>
        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          {project.code_url && (
            <a
              href={project.code_url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700 transition-colors"
            >
              <Code2 className="w-3.5 h-3.5" />
            </a>
          )}
          {project.project_url && (
            <a
              href={project.project_url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      <h4 className="text-base font-bold text-white mb-1.5 group-hover:text-cyan-400 transition-colors line-clamp-1">
        {project.title}
      </h4>

      {project.student_name && (
        <div className="flex items-center gap-2 mb-2.5 text-xs text-zinc-400">
          <Users className="w-3.5 h-3.5" />
          <span>{project.student_name}</span>
        </div>
      )}

      {(project.short_description || project.description) && (
        <p className="text-xs text-zinc-400 mb-3 line-clamp-2 leading-relaxed">
          {project.short_description || project.description}
        </p>
      )}

      <div className="flex flex-wrap gap-1.5 mt-auto">
        {project.difficulty && (
          <span className="text-[10px] px-2 py-0.5 bg-zinc-900 text-zinc-400 rounded border border-zinc-800">
            {project.difficulty}
          </span>
        )}
        {project.project_size && (
          <span className="text-[10px] px-2 py-0.5 bg-zinc-900 text-zinc-400 rounded border border-zinc-800">
            {project.project_size}
          </span>
        )}
        {project.skills?.slice(0, 3).map((skill, i) => (
          <span
            key={i}
            className="text-[10px] px-2 py-0.5 bg-zinc-900 text-zinc-400 rounded border border-zinc-800"
          >
            {skill}
          </span>
        ))}
      </div>
    </motion.div>
  )
}

export default function OrganizationDetailPage() {
  const params = useParams()
  const router = useRouter()
  const slug = params.slug as string

  const [organization, setOrganization] = useState<Organization | null>(null)
  const [relatedOrgs, setRelatedOrgs] = useState<Organization[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedYear, setSelectedYear] = useState<number | null>(null)

  useEffect(() => {
    async function loadOrganization() {
      try {
        loadIndividualOrgCache()
        const cached = getCachedIndividualOrg(slug)
        if (cached) {
          setOrganization(cached.organization)
          if (cached.relatedOrgs) setRelatedOrgs(cached.relatedOrgs)
          if (cached.organization.participation.length > 0) {
            const allYears = cached.organization.participation.flatMap(
              (p) => p.years
            )
            if (allYears.length > 0) setSelectedYear(Math.max(...allYears))
          }
          setLoading(false)
          // Continue to fetch fresh data to ensure updates (like approved suggestions) are reflected
        } else {
          setLoading(true)
        }

        const data = await fetchOrganizationBySlug(slug)
        setOrganization(data)

        if (data.participation.length > 0) {
          const allYears = data.participation.flatMap((p) => p.years)
          // Only update selected year if not already set (preserve user selection if they clicked around while loading)
          if (allYears.length > 0) {
            const maxYear = Math.max(...allYears)
            setSelectedYear((prev) => prev || maxYear)
          }
        }

        let fetchedRelatedOrgs: Organization[] = []
        // Use cached related orgs if available and we haven't fetched them yet, otherwise fetch
        if (cached?.relatedOrgs && cached.relatedOrgs.length > 0) {
          fetchedRelatedOrgs = cached.relatedOrgs
          // We still might want to re-fetch if we suspect they changed, but usually related orgs change less often.
          // For simplicity/performance, we can stick to cached related orgs or re-fetch.
          // Let's re-fetch to be safe and consistent.
        }

        try {
          const relatedResponse = await fetchOrganizations({
            category: data.category,
            limit: 6,
          })
          fetchedRelatedOrgs = relatedResponse.organizations
            .filter((org) => org.slug !== data.slug)
            .slice(0, 5)
          setRelatedOrgs(fetchedRelatedOrgs)
        } catch (err) {
          console.error("Failed to load related organizations:", err)
        }

        saveIndividualOrgCache(slug, data, fetchedRelatedOrgs)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load organization"
        )
      } finally {
        setLoading(false)
      }
    }

    if (slug) loadOrganization()
  }, [slug])

  const displayedProjects = useMemo(() => {
    if (!organization) return []
    const projects: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      project: any
      year: number
      program: "GSoC" | "LFX" | "SoB" | "ESoC"
    }[] = []
    organization.participation.forEach((participation) => {
      if (participation.yearData) {
        Object.entries(participation.yearData).forEach(([year, data]) => {
          const yearNum = parseInt(year)
          if (selectedYear === null || yearNum === selectedYear) {
            data.projects.forEach((project) => {
              projects.push({
                project,
                year: yearNum,
                program: participation.program as
                  | "GSoC"
                  | "LFX"
                  | "SoB"
                  | "ESoC",
              })
            })
          }
        })
      }
    })
    return projects.sort((a, b) => b.year - a.year)
  }, [organization, selectedYear])

  const allYears = useMemo(() => {
    if (!organization) return []
    const years = new Set<number>()
    organization.participation.forEach((p) =>
      p.years.forEach((y) => years.add(y))
    )
    return Array.from(years).sort((a, b) => b - a)
  }, [organization])

  const githubUrl = useMemo(() => {
    if (!organization) return null
    if (organization.github_url) return organization.github_url
    return extractGitHubUrl(organization.url)
  }, [organization])

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-2 border-zinc-800 border-t-cyan-500 rounded-full animate-spin" />
          <p className="text-zinc-500 font-medium animate-pulse">
            Loading organization...
          </p>
        </div>
      </div>
    )
  }

  if (error || !organization) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-black text-white tracking-tight">
            Organization Not Found
          </h1>
          <p className="text-zinc-500">
            The organization you&apos;re looking for doesn&apos;t exist.
          </p>
          <Button
            onClick={() => router.push("/dashboard/organizations")}
            className="bg-cyan-500 text-black hover:bg-cyan-400"
          >
            Back to Organizations
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black relative selection:bg-cyan-500/30 font-sans">
      {/* Background Elements */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-cyan-500/10 blur-[120px] rounded-full opacity-50" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-500/5 blur-[100px] rounded-full opacity-30" />
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar />

        <main className="flex-1 w-full px-4 md:px-6 lg:px-8 xl:px-12 pt-32 pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Block 1: Organization Info (Top Left) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="lg:col-span-2 relative p-6 rounded-3xl border border-zinc-800 bg-black/40 backdrop-blur-xl overflow-hidden flex flex-col justify-between"
            >
              <div className="absolute top-0 right-0 p-6 flex gap-3">
                <WishlistButton
                  organizationId={organization._id}
                  organizationName={organization.name}
                />
                <SuggestEditButton organization={organization} />
              </div>

              <div className="flex flex-col sm:flex-row gap-6 items-start">
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white border border-zinc-800 p-3 flex items-center justify-center shrink-0 shadow-2xl">
                  <OrganizationLogo
                    url={organization.image_url}
                    name={organization.name}
                    size="lg"
                  />
                </div>

                <div className="flex-1 pt-1">
                  <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight mb-3 leading-tight">
                    {organization.name}
                  </h1>
                  <p className="text-base text-zinc-400 leading-relaxed max-w-2xl mb-5">
                    {organization.description}
                  </p>

                  <div className="flex flex-wrap gap-3">
                    <a
                      href={organization.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 text-black font-bold hover:bg-cyan-400 transition-all hover:shadow-[0_0_20px_rgba(6,182,212,0.4)] text-sm"
                    >
                      Visit Website
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    {githubUrl && (
                      <a
                        href={githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 text-white font-bold border border-zinc-800 hover:bg-zinc-800 transition-all text-sm"
                      >
                        <Github className="w-4 h-4" />
                        GitHub
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Tags */}
              <div className="mt-6 flex flex-wrap gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                  {organization.category}
                </span>
                {organization.topics.map((topic, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-lg bg-zinc-900/50 border border-zinc-800/50 text-[10px] font-medium text-zinc-500"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            </motion.div>

            {/* Block 2: Overview Stats (Top Right) */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="lg:col-span-1 p-5 rounded-3xl border border-zinc-800 bg-black/40 backdrop-blur-xl space-y-5 flex flex-col"
            >
              <h3 className="text-lg font-bold text-white">Overview</h3>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-zinc-900/50 border border-zinc-800">
                  <div className="text-xl font-black text-white mb-1">
                    {allYears.length}
                  </div>
                  <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                    Years Active
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-zinc-900/50 border border-zinc-800">
                  <div className="text-xl font-black text-cyan-400 mb-1">
                    {displayedProjects.length}
                  </div>
                  <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                    Total Projects
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-zinc-800 flex-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-400 text-xs">Programs</span>
                  <div className="flex gap-1.5">
                    {[
                      ...new Set(
                        organization.participation.map((p) => p.program)
                      ),
                    ].map((prog) => (
                      <span
                        key={prog}
                        className="px-1.5 py-0.5 rounded bg-zinc-800 text-[10px] font-bold text-white"
                      >
                        {prog}
                      </span>
                    ))}
                  </div>
                </div>

                {organization.technologies &&
                  organization.technologies.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs text-zinc-400">
                        Technologies
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {organization.technologies.map((tech) => (
                          <span
                            key={tech}
                            className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-300"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
              </div>
            </motion.div>

            {/* Block 3: Projects Chart (Middle Left) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="lg:col-span-2 p-6 rounded-3xl border border-zinc-800 bg-black/40 backdrop-blur-xl"
            >
              <ProjectsChart organization={organization} />
            </motion.div>

            {/* Block 4: Similar Organizations (Middle Right) */}
            {relatedOrgs.length > 0 ? (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="lg:col-span-1 p-5 rounded-3xl border border-zinc-800 bg-black/40 backdrop-blur-xl flex flex-col"
              >
                <h3 className="text-lg font-bold text-white mb-3">
                  Similar Organizations
                </h3>
                <div className="space-y-3 flex-1 overflow-y-auto max-h-[300px] scrollbar-hide">
                  {relatedOrgs.map((org) => (
                    <Link
                      key={org.slug}
                      href={`/dashboard/organizations/${org.slug}`}
                      className="flex items-center gap-3 p-2 rounded-xl hover:bg-zinc-900/50 transition-colors group"
                    >
                      <div className="relative w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
                        <OrganizationLogo
                          url={org.image_url}
                          name={org.name}
                          size="sm"
                        />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-white truncate group-hover:text-cyan-400 transition-colors">
                          {org.name}
                        </h4>
                        <p className="text-[10px] text-zinc-500 truncate">
                          {org.category}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </motion.div>
            ) : (
              <div className="lg:col-span-1" />
            )}

            {/* Block 5: Projects Grid (Bottom Full Width) */}
            <div className="lg:col-span-3 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white">Projects</h2>
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                  <button
                    onClick={() => setSelectedYear(null)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap",
                      selectedYear === null
                        ? "bg-white text-black"
                        : "bg-zinc-900 text-zinc-400 hover:text-white"
                    )}
                  >
                    All Years
                  </button>
                  {allYears.map((year) => (
                    <button
                      key={year}
                      onClick={() => setSelectedYear(year)}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap",
                        selectedYear === year
                          ? "bg-white text-black"
                          : "bg-zinc-900 text-zinc-400 hover:text-white"
                      )}
                    >
                      {year}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {displayedProjects.map((item, index) => (
                  <ProjectCard
                    key={`${item.project.title}-${index}`}
                    project={item.project}
                    program={item.program}
                    organization={organization}
                  />
                ))}
              </div>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </div>
  )
}
