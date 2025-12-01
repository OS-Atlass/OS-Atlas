"use client"

import React, { useEffect, useState, useMemo } from "react"
import { useParams, useRouter } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import {
  Bar,
  BarChart,
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts"
import {
  fetchOrganizationBySlug,
  Organization,
  fetchOrganizations,
} from "@/lib/api"
import {
  getCachedIndividualOrg,
  saveIndividualOrgCache,
  loadIndividualOrgCache,
  backgroundPrefetchIndividualOrg,
} from "@/lib/individualOrgPrefetch"
import SuggestEditButton from "@/components/SuggestEditButton"
import WishlistButton from "@/components/WishlistButton"
import { normalizeCategoryName } from "@/lib/categoryUtils"
import { normalizeTopicName } from "@/lib/topicUtils"
import { normalizeTechnologyName } from "@/lib/technologyUtils"
import { getTechnologyLogo } from "@/lib/technologyLogos"
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
} from "@/components/ui/chart"

// Helper function to extract GitHub URL
function extractGitHubUrl(url: string): string | null {
  if (!url) return null
  // Check if URL is already a GitHub URL
  if (url.includes("github.com")) {
    // Normalize GitHub URL
    const match = url.match(/github\.com[/:]([^/]+)\/([^/]+)/)
    if (match) {
      return `https://github.com/${match[1]}/${match[2]}`
    }
    return url
  }
  return null
}

// Helper function to get program color
function getProgramColor(program: string) {
  switch (program) {
    case "GSoC":
      return "bg-blue-500/20 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-500/50 dark:border-blue-500/50"
    case "LFX":
      return "bg-purple-500/20 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 border-purple-500/50 dark:border-purple-500/50"
    case "SoB":
      return "bg-orange-500/20 dark:bg-orange-500/20 text-orange-700 dark:text-orange-300 border-orange-500/50 dark:border-orange-500/50"
    case "ESoC":
      return "bg-green-500/20 dark:bg-green-500/20 text-green-700 dark:text-green-300 border-green-500/50 dark:border-green-500/50"
    default:
      return "bg-[#8A6FA0]/20 dark:bg-[#8A6FA0]/20 text-[#6B4F7F] dark:text-white/70 border-[#8A6FA0]/30 dark:border-[#8A6FA0]/30"
  }
}

// Modern Advanced Chart Component
function ProjectsChart({ organization }: { organization: Organization }) {
  const [chartType, setChartType] = React.useState<"bar" | "area">("bar")

  // Collect all projects per year with program breakdown
  const chartData = useMemo(() => {
    const yearDataMap: Record<
      number,
      {
        year: number
        total: number
        GSoC?: number
        LFX?: number
        SoB?: number
        ESoC?: number
      }
    > = {}

    organization.participation.forEach((participation) => {
      if (participation.yearData) {
        Object.entries(participation.yearData).forEach(([year, data]) => {
          const yearNum = parseInt(year)
          if (!yearDataMap[yearNum]) {
            yearDataMap[yearNum] = { year: yearNum, total: 0 }
          }
          yearDataMap[yearNum].total += data.num_projects
          yearDataMap[yearNum][
            participation.program as "GSoC" | "LFX" | "SoB" | "ESoC"
          ] = data.num_projects
        })
      }
    })

    return Object.values(yearDataMap)
      .sort((a, b) => a.year - b.year)
      .map((item) => ({
        year: item.year.toString(),
        total: item.total,
        ...(item.GSoC && { GSoC: item.GSoC }),
        ...(item.LFX && { LFX: item.LFX }),
        ...(item.SoB && { SoB: item.SoB }),
        ...(item.ESoC && { ESoC: item.ESoC }),
      }))
  }, [organization])

  const chartConfig = {
    total: {
      label: "Total Projects",
      color: "#14b8a6", // teal-600
    },
    GSoC: {
      label: "GSoC",
      color: "#3b82f6", // blue-500
    },
    LFX: {
      label: "LFX",
      color: "#a855f7", // purple-500
    },
    SoB: {
      label: "SoB",
      color: "#f97316", // orange-500
    },
    ESoC: {
      label: "ESoC",
      color: "#22c55e", // green-500
    },
  } satisfies ChartConfig

  if (chartData.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground dark:text-white/50">
        <p>No project data available yet.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-foreground dark:text-white">
          Completed Projects Over Time
        </h3>
        <div className="flex gap-2">
          <button
            onClick={() => setChartType("bar")}
            className={`px-2 py-1 text-xs rounded transition-colors ${
              chartType === "bar"
                ? "bg-teal-600 text-white"
                : "bg-muted/50 dark:bg-[#271E37]/60 text-foreground dark:text-white/70 hover:text-foreground dark:hover:text-white hover:bg-muted dark:hover:bg-[#8A6FA0]/20"
            }`}
          >
            Bar
          </button>
          <button
            onClick={() => setChartType("area")}
            className={`px-2 py-1 text-xs rounded transition-colors ${
              chartType === "area"
                ? "bg-teal-600 text-white"
                : "bg-muted/50 dark:bg-[#271E37]/60 text-foreground dark:text-white/70 hover:text-foreground dark:hover:text-white hover:bg-muted dark:hover:bg-[#8A6FA0]/20"
            }`}
          >
            Area
          </button>
        </div>
      </div>
      <ChartContainer
        config={chartConfig}
        className="h-[280px] w-full [&_.recharts-bar-rectangle]:transition-all [&_.recharts-bar-rectangle]:duration-200 [&_.recharts-bar-rectangle:hover]:opacity-80 [&_.recharts-bar-rectangle:hover]:brightness-110"
      >
        {chartType === "bar" ? (
          <BarChart data={chartData} barCategoryGap="20%">
            <defs>
              <linearGradient id="fillTotal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#14b8a6" stopOpacity={1} />
                <stop offset="95%" stopColor="#14b8a6" stopOpacity={0.3} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(138, 111, 160, 0.2)"
              vertical={false}
            />
            <XAxis
              dataKey="year"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "rgb(107, 114, 128)", fontSize: 12 }}
              tickMargin={8}
              className="[&_text]:fill-gray-500 dark:[&_text]:fill-white/70"
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: "rgb(107, 114, 128)", fontSize: 12 }}
              tickMargin={8}
              className="[&_text]:fill-gray-500 dark:[&_text]:fill-white/70"
            />
            <ChartTooltip
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null
                return (
                  <div className="rounded-lg border border-border dark:border-[#8A6FA0]/30 bg-card dark:bg-[#271E37]/95 backdrop-blur-md p-3 shadow-lg">
                    <p className="text-sm font-semibold text-foreground dark:text-white mb-2">
                      {label}
                    </p>
                    {payload.map((entry, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-2 text-xs"
                        style={{ color: entry.color }}
                      >
                        <div
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: entry.color }}
                        />
                        <span className="text-muted-foreground dark:text-white/70">
                          {entry.name === "total"
                            ? "Total"
                            : entry.name === "GSoC"
                              ? "GSoC"
                              : entry.name === "LFX"
                                ? "LFX"
                                : entry.name === "SoB"
                                  ? "SoB"
                                  : "ESoC"}
                          :
                        </span>
                        <span className="font-semibold text-foreground dark:text-white">
                          {entry.value}
                        </span>
                      </div>
                    ))}
                  </div>
                )
              }}
              cursor={{
                fill: "rgba(20, 184, 166, 0.15)",
                stroke: "#14b8a6",
                strokeWidth: 2,
                radius: 8,
              }}
            />
            <Bar
              dataKey="total"
              fill="url(#fillTotal)"
              radius={[8, 8, 0, 0]}
              stroke="#14b8a6"
              strokeWidth={2}
              maxBarSize={50}
              style={{
                cursor: "pointer",
              }}
            />
          </BarChart>
        ) : (
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="fillAreaTotal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#14b8a6" stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(138, 111, 160, 0.2)"
              vertical={false}
            />
            <XAxis
              dataKey="year"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "rgb(107, 114, 128)", fontSize: 12 }}
              tickMargin={8}
              className="[&_text]:fill-gray-500 dark:[&_text]:fill-white/70"
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: "rgb(107, 114, 128)", fontSize: 12 }}
              tickMargin={8}
              className="[&_text]:fill-gray-500 dark:[&_text]:fill-white/70"
            />
            <ChartTooltip
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null
                return (
                  <div className="rounded-lg border border-border dark:border-[#8A6FA0]/30 bg-card dark:bg-[#271E37]/95 backdrop-blur-md p-3 shadow-lg">
                    <p className="text-sm font-semibold text-foreground dark:text-white mb-2">
                      {label}
                    </p>
                    {payload.map((entry, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-2 text-xs"
                        style={{ color: entry.color }}
                      >
                        <div
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: entry.color }}
                        />
                        <span className="text-muted-foreground dark:text-white/70">
                          {entry.name === "total"
                            ? "Total"
                            : entry.name === "GSoC"
                              ? "GSoC"
                              : entry.name === "LFX"
                                ? "LFX"
                                : entry.name === "SoB"
                                  ? "SoB"
                                  : "ESoC"}
                          :
                        </span>
                        <span className="font-semibold text-foreground dark:text-white">
                          {entry.value}
                        </span>
                      </div>
                    ))}
                  </div>
                )
              }}
              cursor={{ stroke: "rgba(138, 111, 160, 0.3)", strokeWidth: 1 }}
            />
            <Area
              type="monotone"
              dataKey="total"
              stroke="#14b8a6"
              strokeWidth={2}
              fill="url(#fillAreaTotal)"
            />
          </AreaChart>
        )}
      </ChartContainer>
    </div>
  )
}

// Project Card Component with Program-Specific Details
function ProjectCard({
  project,
  program,
  organization,
}: {
  project: {
    title: string
    short_description?: string
    description?: string
    student_name?: string
    code_url?: string
    proposal_id?: string
    project_url?: string
    // Program-specific fields (extended)
    project_size?: string // GSoC: "175h" or "350h"
    difficulty?: string // GSoC: "Beginner", "Intermediate", "Advanced"
    track?: string // SoB: "Developer" or "Designer"
    mentor_name?: string // SoB, LFX
    sponsor?: string // ESoC
    hub?: string // ESoC
    skills?: string[] // LFX
  }
  program: "GSoC" | "LFX" | "SoB" | "ESoC"
  organization: Organization
}) {
  const programColors = {
    GSoC: "bg-blue-500/20 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-500/50 dark:border-blue-500/50",
    LFX: "bg-purple-500/20 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 border-purple-500/50 dark:border-purple-500/50",
    SoB: "bg-orange-500/20 dark:bg-orange-500/20 text-orange-700 dark:text-orange-300 border-orange-500/50 dark:border-orange-500/50",
    ESoC: "bg-green-500/20 dark:bg-green-500/20 text-green-700 dark:text-green-300 border-green-500/50 dark:border-green-500/50",
  }

  return (
    <div className="bg-card/50 dark:bg-[#271E37]/60 backdrop-blur-md border border-border dark:border-[#8A6FA0]/30 rounded-xl p-4 hover:shadow-lg hover:border-[#8A6FA0]/50 transition-all">
      {/* Program Badge */}
      <div className="flex items-center justify-between mb-2">
        <span
          className={`px-2 py-1 text-xs font-semibold rounded-full ${programColors[program]}`}
        >
          {program}
        </span>
      </div>

      <h4 className="font-semibold text-foreground dark:text-white mb-2">
        {project.title}
      </h4>
      {project.student_name && (
        <p className="text-sm text-muted-foreground dark:text-white/70 mb-2">
          By {project.student_name}
        </p>
      )}

      {/* Program-Specific Details */}
      <div className="mb-3 space-y-2">
        {/* GSoC Specific */}
        {program === "GSoC" && (
          <div className="flex flex-wrap gap-2">
            {organization.project_scope?.sizes &&
              organization.project_scope.sizes.length > 0 && (
                <span className="text-xs px-2 py-1 bg-blue-500/20 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded border border-blue-500/50 dark:border-blue-500/50 font-medium">
                  📏 {organization.project_scope.sizes.join(", ")}
                </span>
              )}
            {organization.project_scope?.difficulty && (
              <span className="text-xs px-2 py-1 bg-blue-500/20 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded border border-blue-500/50 dark:border-blue-500/50 font-medium">
                ⚡ {organization.project_scope.difficulty}
              </span>
            )}
            {project.project_size && (
              <span className="text-xs px-2 py-1 bg-blue-500/20 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded border border-blue-500/50 dark:border-blue-500/50 font-medium">
                ⏱️ {project.project_size}
              </span>
            )}
            {project.difficulty && (
              <span className="text-xs px-2 py-1 bg-blue-500/20 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded border border-blue-500/50 dark:border-blue-500/50 font-medium">
                📊 {project.difficulty}
              </span>
            )}
          </div>
        )}

        {/* SoB Specific */}
        {program === "SoB" && (
          <div className="flex flex-wrap gap-2">
            {project.track && (
              <span className="text-xs px-2 py-1 bg-orange-500/20 dark:bg-orange-500/20 text-orange-700 dark:text-orange-300 rounded border border-orange-500/50 dark:border-orange-500/50 font-medium">
                🎯 Track: {project.track}
              </span>
            )}
            {project.mentor_name && (
              <span className="text-xs px-2 py-1 bg-orange-500/20 dark:bg-orange-500/20 text-orange-700 dark:text-orange-300 rounded border border-orange-500/50 dark:border-orange-500/50 font-medium">
                👤 Mentor: {project.mentor_name}
              </span>
            )}
            {organization.mentor_profile && (
              <div className="text-xs text-muted-foreground dark:text-white/60">
                {organization.mentor_profile.timezone && (
                  <span>🌍 {organization.mentor_profile.timezone}</span>
                )}
                {organization.mentor_profile.availability &&
                  organization.mentor_profile.availability.length > 0 && (
                    <span className="ml-2">
                      ✅ {organization.mentor_profile.availability.join(", ")}
                    </span>
                  )}
              </div>
            )}
          </div>
        )}

        {/* ESoC Specific */}
        {program === "ESoC" && (
          <div className="flex flex-wrap gap-2">
            {project.sponsor && (
              <span className="text-xs px-2 py-1 bg-green-500/20 dark:bg-green-500/20 text-green-700 dark:text-green-300 rounded border border-green-500/50 dark:border-green-500/50 font-medium">
                💰 Sponsor: {project.sponsor}
              </span>
            )}
            {project.hub && (
              <span className="text-xs px-2 py-1 bg-green-500/20 dark:bg-green-500/20 text-green-700 dark:text-green-300 rounded border border-green-500/50 dark:border-green-500/50 font-medium">
                🏢 Hub: {project.hub}
              </span>
            )}
          </div>
        )}

        {/* LFX Specific */}
        {program === "LFX" && (
          <div className="space-y-1">
            {project.skills && project.skills.length > 0 && (
              <div className="flex flex-wrap gap-1">
                <span className="text-xs font-medium text-muted-foreground dark:text-white/70">
                  Skills:
                </span>
                {project.skills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="text-xs px-2 py-1 bg-purple-500/20 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 rounded border border-purple-500/50 dark:border-purple-500/50 font-medium"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}
            {project.mentor_name && (
              <div className="text-xs text-muted-foreground dark:text-white/60">
                👤 Mentor: {project.mentor_name}
              </div>
            )}
            {organization.mentor_profile && (
              <div className="text-xs text-muted-foreground dark:text-white/60">
                {organization.mentor_profile.timezone && (
                  <span>🌍 {organization.mentor_profile.timezone}</span>
                )}
                {organization.mentor_profile.languages &&
                  organization.mentor_profile.languages.length > 0 && (
                    <span className="ml-2">
                      🗣️ {organization.mentor_profile.languages.join(", ")}
                    </span>
                  )}
              </div>
            )}
          </div>
        )}
      </div>

      {(project.short_description || project.description) && (
        <p className="text-sm text-muted-foreground dark:text-white/70 mb-3 line-clamp-3">
          {project.short_description || project.description}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {project.code_url && (
          <a
            href={project.code_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs px-3 py-1 bg-[#8A6FA0]/20 dark:bg-[#8A6FA0]/20 text-[#6B4F7F] dark:text-[#B899D6] rounded-full hover:bg-[#8A6FA0]/30 dark:hover:bg-[#8A6FA0]/30 transition-colors border border-[#8A6FA0]/30 dark:border-[#8A6FA0]/30 font-medium"
          >
            View Code
          </a>
        )}
        {project.project_url && (
          <a
            href={project.project_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs px-3 py-1 bg-teal-600/20 dark:bg-teal-600/20 text-teal-700 dark:text-teal-300 rounded-full hover:bg-teal-600/30 dark:hover:bg-teal-600/30 transition-colors border border-teal-600/50 dark:border-teal-600/50 font-medium"
          >
            Project Details
          </a>
        )}
        {project.proposal_id && (
          <span className="text-xs px-3 py-1 bg-muted/50 dark:bg-[#271E37]/60 text-muted-foreground dark:text-white/70 rounded-full border border-border dark:border-[#8A6FA0]/30">
            Proposal #{project.proposal_id}
          </span>
        )}
      </div>
    </div>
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

  const handleBack = () => {
    router.push("/organizations")
  }

  useEffect(() => {
    async function loadOrganization() {
      try {
        // Load cache first
        loadIndividualOrgCache()

        // Check if we have cached data
        const cached = getCachedIndividualOrg(slug)
        if (cached) {
          console.log(`✅ Using cached data for organization: ${slug}`)
          setOrganization(cached.organization)
          if (cached.relatedOrgs) {
            setRelatedOrgs(cached.relatedOrgs)
          }

          // Set default selected year
          if (cached.organization.participation.length > 0) {
            const allYears = cached.organization.participation.flatMap(
              (p) => p.years
            )
            if (allYears.length > 0) {
              setSelectedYear(Math.max(...allYears))
            }
          }

          setLoading(false)

          // Still fetch fresh data in background if cache is getting old
          backgroundPrefetchIndividualOrg(slug)
          return
        }

        setLoading(true)
        const data = await fetchOrganizationBySlug(slug)
        setOrganization(data)

        // Set default selected year to the most recent year
        if (data.participation.length > 0) {
          const allYears = data.participation.flatMap((p) => p.years)
          if (allYears.length > 0) {
            setSelectedYear(Math.max(...allYears))
          }
        }

        // Load related organizations (same category or topics)
        let relatedOrgs: Organization[] = []
        try {
          const relatedResponse = await fetchOrganizations({
            category: data.category,
            limit: 6,
          })
          // Filter out current organization
          relatedOrgs = relatedResponse.organizations
            .filter((org) => org.slug !== data.slug)
            .slice(0, 5)
          setRelatedOrgs(relatedOrgs)
        } catch (err) {
          // Ignore errors for related orgs
          console.error("Failed to load related organizations:", err)
        }

        // Save to cache for future instant loading
        saveIndividualOrgCache(slug, data, relatedOrgs)
        console.log(`✅ Organization data cached: ${slug}`)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load organization"
        )
      } finally {
        setLoading(false)
      }
    }

    if (slug) {
      loadOrganization()
    }
  }, [slug])

  // Get all projects for selected year or all years
  const displayedProjects = useMemo(() => {
    if (!organization) return []

    type ProjectItem = {
      project: {
        title: string
        short_description?: string
        description?: string
        student_name?: string
        code_url?: string
        proposal_id?: string
        project_url?: string
      }
      year: number
      program: string
    }

    const projects: ProjectItem[] = []

    organization.participation.forEach((participation) => {
      if (participation.yearData) {
        Object.entries(participation.yearData).forEach(([year, data]) => {
          const yearNum = parseInt(year)
          if (selectedYear === null || yearNum === selectedYear) {
            data.projects.forEach((project) => {
              projects.push({
                project,
                year: yearNum,
                program: participation.program,
              })
            })
          }
        })
      }
    })

    // Sort by year (newest first), then by project title
    return projects.sort((a, b) => {
      if (b.year !== a.year) return b.year - a.year
      return a.project.title.localeCompare(b.project.title)
    })
  }, [organization, selectedYear])

  // Get all years from all participations
  const allYears = useMemo(() => {
    if (!organization) return []
    const years = new Set<number>()
    organization.participation.forEach((p) => {
      p.years.forEach((y) => years.add(y))
    })
    return Array.from(years).sort((a, b) => b - a)
  }, [organization])

  // Get GitHub URL - prefer github_url field, fallback to extraction
  const githubUrl = useMemo(() => {
    if (!organization) return null

    // First check if there's a dedicated github_url field
    if (organization.github_url) {
      return organization.github_url
    }

    // Fallback: extract from other URLs
    const mainUrl = extractGitHubUrl(organization.url)
    if (mainUrl) return mainUrl

    // Check if any other field contains GitHub
    const allUrls = [
      organization.url,
      organization.blog_url,
      organization.ideas_url,
      organization.guide_url,
    ].filter(Boolean)

    for (const url of allUrls) {
      if (url && url.includes("github.com")) {
        const extracted = extractGitHubUrl(url)
        if (extracted) return extracted
      }
    }

    return null
  }, [organization])

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="w-12 h-12 border-3 border-border dark:border-white/20 rounded-full"></div>
            <div className="absolute top-0 left-0 w-12 h-12 border-3 border-[#8A6FA0] border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="mt-4 text-muted-foreground dark:text-white/70">
            Loading organization...
          </p>
        </div>
      </div>
    )
  }

  if (error || !organization) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">
            <span className="bg-gradient-to-r from-foreground via-[#8A6FA0] to-foreground dark:from-white dark:via-[#B899D6] dark:to-white bg-clip-text text-transparent">
              Organization Not Found
            </span>
          </h1>
          <p className="text-muted-foreground dark:text-white/70 mb-6">
            {error || "The organization you're looking for doesn't exist."}
          </p>
          <Link
            href="/organizations"
            className="px-3 py-1.5 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors text-sm font-medium shadow-lg"
          >
            Back to Organizations
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="w-full max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <div className="mb-6">
          <button
            onClick={handleBack}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-muted-foreground dark:text-white/70 hover:text-foreground dark:hover:text-white bg-card/50 dark:bg-[#271E37]/40 hover:bg-muted dark:hover:bg-[#271E37]/60 rounded-lg border border-border dark:border-[#8A6FA0]/30 hover:border-accent dark:hover:border-[#8A6FA0]/50 transition-all duration-200"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Organizations</span>
          </button>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Organization Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Organization Header */}
            <div className="bg-card/50 dark:bg-[#271E37]/40 backdrop-blur-md rounded-xl p-6 border border-border dark:border-[#8A6FA0]/30 shadow-lg">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-4 flex-1">
                  {organization.image_url ? (
                    <div className="flex-shrink-0 w-20 h-20 relative rounded-lg overflow-hidden bg-muted/50 dark:bg-[#271E37]/60">
                      <Image
                        src={organization.image_url}
                        alt={`${organization.name} logo`}
                        fill
                        className="object-contain"
                        quality={85}
                        priority
                        style={{
                          backgroundColor:
                            organization.image_background_color ||
                            "transparent",
                        }}
                        onError={(e) => {
                          e.currentTarget.style.display = "none"
                        }}
                      />
                    </div>
                  ) : (
                    <div className="flex-shrink-0 w-20 h-20 bg-gradient-to-br from-accent/20 to-primary/20 dark:from-[#533F67]/30 dark:to-[#8A6FA0]/30 rounded-lg flex items-center justify-center text-foreground dark:text-white text-xl font-semibold border border-border dark:border-[#8A6FA0]/30">
                      {organization.name.substring(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold mb-2">
                      <span className="bg-gradient-to-r from-foreground via-[#8A6FA0] to-foreground dark:from-white dark:via-[#B899D6] dark:to-white bg-clip-text text-transparent">
                        {organization.name}
                      </span>
                    </h2>
                    <p className="text-muted-foreground dark:text-white/70">
                      {organization.description}
                    </p>
                  </div>
                </div>
                <div className="flex-shrink-0 flex items-center gap-2">
                  <WishlistButton
                    organizationId={organization._id}
                    organizationName={organization.name}
                    variant="icon"
                    className="text-muted-foreground dark:text-white/70 hover:text-accent dark:hover:text-[#8A6FA0]"
                  />
                  <SuggestEditButton organization={organization} />
                </div>
              </div>

              {/* Category */}
              {organization.category && (
                <div className="mb-4">
                  <span className="px-3 py-1 text-sm font-medium rounded-full bg-[#8A6FA0]/20 dark:bg-[#8A6FA0]/20 text-[#6B4F7F] dark:text-[#B899D6] border border-[#8A6FA0]/30 dark:border-[#8A6FA0]/30">
                    {normalizeCategoryName(organization.category)}
                  </span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 mb-4">
                <a
                  href={organization.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors text-sm font-medium shadow-lg hover:shadow-xl"
                >
                  Visit Site
                </a>
                {githubUrl ? (
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-muted/50 dark:bg-[#271E37]/60 hover:bg-muted dark:hover:bg-[#271E37]/80 text-foreground dark:text-white rounded-lg transition-colors text-sm font-medium flex items-center gap-2 border border-border dark:border-[#8A6FA0]/30 shadow-lg hover:shadow-xl"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                    </svg>
                    GitHub
                  </a>
                ) : (
                  <div
                    className="px-3 py-1.5 bg-muted/30 dark:bg-[#271E37]/40 text-muted-foreground/50 dark:text-white/50 rounded-lg text-sm font-medium flex items-center gap-2 border border-border/50 dark:border-[#8A6FA0]/20 cursor-not-allowed"
                    title="GitHub link not available"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                    </svg>
                    GitHub (N/A)
                  </div>
                )}
              </div>

              {/* Social Links */}
              <div className="flex flex-wrap gap-3">
                {organization.twitter_url && (
                  <a
                    href={organization.twitter_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground dark:text-white/70 hover:text-foreground dark:hover:text-white transition-colors p-2 hover:bg-muted/50 dark:hover:bg-[#8A6FA0]/20 rounded-lg"
                    title="Twitter"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
                    </svg>
                  </a>
                )}
                {organization.contact_email && (
                  <a
                    href={`mailto:${organization.contact_email}`}
                    className="text-muted-foreground dark:text-white/70 hover:text-foreground dark:hover:text-white transition-colors p-2 hover:bg-muted/50 dark:hover:bg-[#8A6FA0]/20 rounded-lg"
                    title="Email"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
                  </a>
                )}
                {organization.blog_url && (
                  <a
                    href={organization.blog_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground dark:text-white/70 hover:text-foreground dark:hover:text-white transition-colors p-2 hover:bg-muted/50 dark:hover:bg-[#8A6FA0]/20 rounded-lg"
                    title="Blog"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                      />
                    </svg>
                  </a>
                )}
                {organization.ideas_url && (
                  <a
                    href={organization.ideas_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs px-3 py-1 bg-[#8A6FA0]/20 dark:bg-[#8A6FA0]/20 text-[#6B4F7F] dark:text-[#B899D6] rounded-full border border-[#8A6FA0]/30 dark:border-[#8A6FA0]/30 hover:bg-[#8A6FA0]/30 dark:hover:bg-[#8A6FA0]/30 transition-colors font-medium"
                  >
                    View Ideas List
                  </a>
                )}
                {organization.guide_url && (
                  <a
                    href={organization.guide_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs px-3 py-1 bg-[#8A6FA0]/20 dark:bg-[#8A6FA0]/20 text-[#6B4F7F] dark:text-[#B899D6] rounded-full border border-[#8A6FA0]/30 dark:border-[#8A6FA0]/30 hover:bg-[#8A6FA0]/30 dark:hover:bg-[#8A6FA0]/30 transition-colors font-medium"
                  >
                    Contribution Guidelines
                  </a>
                )}
              </div>
            </div>

            {/* Years Filter */}
            {allYears.length > 0 && (
              <div className="bg-card/50 dark:bg-[#271E37]/40 backdrop-blur-md rounded-xl p-4 border border-border dark:border-[#8A6FA0]/30 shadow-lg">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setSelectedYear(null)}
                    className={`px-3 py-1 text-sm rounded-full border transition-colors font-medium ${
                      selectedYear === null
                        ? "bg-teal-600 text-white border-teal-600 shadow-lg"
                        : "bg-muted/50 dark:bg-[#271E37]/60 text-foreground dark:text-white/70 border-border dark:border-[#8A6FA0]/30 hover:bg-muted dark:hover:bg-[#8A6FA0]/20 hover:text-foreground dark:hover:text-white"
                    }`}
                  >
                    All Years
                  </button>
                  {allYears.map((year) => (
                    <button
                      key={year}
                      onClick={() => setSelectedYear(year)}
                      className={`px-3 py-1 text-sm rounded-full border transition-colors font-medium ${
                        selectedYear === year
                          ? "bg-teal-600 text-white border-teal-600 shadow-lg"
                          : "bg-muted/50 dark:bg-[#271E37]/60 text-foreground dark:text-white/70 border-border dark:border-[#8A6FA0]/30 hover:bg-muted dark:hover:bg-[#8A6FA0]/20 hover:text-foreground dark:hover:text-white"
                      }`}
                    >
                      {year}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Technologies */}
            {organization.technologies &&
              organization.technologies.length > 0 && (
                <div className="bg-card/50 dark:bg-[#271E37]/40 backdrop-blur-md rounded-xl p-4 border border-border dark:border-[#8A6FA0]/30 shadow-lg">
                  <h3 className="text-sm font-semibold text-foreground dark:text-white mb-3">
                    Technologies
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {organization.technologies.map((tech, index) => {
                      const normalizedTech = normalizeTechnologyName(tech)
                      if (!normalizedTech) return null
                      const logoUrl = getTechnologyLogo(normalizedTech)
                      return (
                        <span
                          key={index}
                          className="px-3 py-1 text-xs font-medium rounded-full bg-[#8A6FA0]/20 dark:bg-[#8A6FA0]/20 text-[#6B4F7F] dark:text-[#B899D6] border border-[#8A6FA0]/30 dark:border-[#8A6FA0]/30 flex items-center gap-1.5"
                          title={tech}
                        >
                          {logoUrl && (
                            <Image
                              src={logoUrl}
                              alt={normalizedTech}
                              width={16}
                              height={16}
                              className="w-4 h-4 object-contain"
                              loading="lazy"
                              unoptimized
                              onError={(e) => {
                                // Hide image if it fails to load
                                e.currentTarget.style.display = "none"
                              }}
                            />
                          )}
                          <span>{normalizedTech}</span>
                        </span>
                      )
                    })}
                  </div>
                </div>
              )}

            {/* Topics */}
            {organization.topics && organization.topics.length > 0 && (
              <div className="bg-card/50 dark:bg-[#271E37]/40 backdrop-blur-md rounded-xl p-4 border border-border dark:border-[#8A6FA0]/30 shadow-lg">
                <h3 className="text-sm font-semibold text-foreground dark:text-white mb-3">
                  Topics
                </h3>
                <div className="flex flex-wrap gap-2">
                  {organization.topics.map((topic, index) => {
                    const normalizedTopic = normalizeTopicName(topic)
                    if (!normalizedTopic) return null
                    return (
                      <span
                        key={index}
                        className="px-3 py-1 text-xs font-medium rounded-full bg-[#8A6FA0]/20 dark:bg-[#8A6FA0]/20 text-[#6B4F7F] dark:text-[#B899D6] border border-[#8A6FA0]/30 dark:border-[#8A6FA0]/30"
                        title={topic}
                      >
                        {normalizedTopic}
                      </span>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Past Projects */}
            <div className="bg-card/50 dark:bg-[#271E37]/40 backdrop-blur-md rounded-xl p-6 border border-border dark:border-[#8A6FA0]/30 shadow-lg">
              <h3 className="text-xl font-semibold mb-4">
                <span className="bg-gradient-to-r from-foreground via-[#8A6FA0] to-foreground dark:from-white dark:via-[#B899D6] dark:to-white bg-clip-text text-transparent">
                  Past Projects
                </span>
              </h3>
              {displayedProjects.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {displayedProjects.map((item, index) => (
                    <ProjectCard
                      key={index}
                      project={item.project}
                      program={item.program as "GSoC" | "LFX" | "SoB" | "ESoC"}
                      organization={organization}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground dark:text-white/50">
                  <p>No projects available for the selected year.</p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Chart */}
          <div className="lg:col-span-1">
            <div className="bg-card/50 dark:bg-[#271E37]/40 backdrop-blur-md rounded-xl p-6 border border-border dark:border-[#8A6FA0]/30 shadow-lg sticky top-20">
              <ProjectsChart organization={organization} />

              {/* Participation Programs */}
              <div className="mt-6 pt-6 border-t border-border dark:border-[#8A6FA0]/30">
                <h3 className="text-sm font-semibold text-foreground dark:text-white mb-3">
                  Programs
                </h3>
                <div className="space-y-2">
                  {organization.participation.map((participation, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <span
                        className={`px-3 py-1 text-xs font-medium rounded-full border ${getProgramColor(
                          participation.program
                        )}`}
                      >
                        {participation.program}
                      </span>
                      <span className="text-xs text-muted-foreground dark:text-white/70">
                        {participation.years.length} year
                        {participation.years.length !== 1 ? "s" : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Discover More */}
              {relatedOrgs.length > 0 && (
                <div className="mt-6 pt-6 border-t border-border dark:border-[#8A6FA0]/30">
                  <h3 className="text-sm font-semibold text-foreground dark:text-white mb-3">
                    Discover More
                  </h3>
                  <div className="space-y-2">
                    {relatedOrgs.map((org) => (
                      <Link
                        key={org._id}
                        href={`/organizations/${org.slug}`}
                        className="block p-2 rounded-lg hover:bg-muted/50 dark:hover:bg-[#8A6FA0]/20 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          {org.image_url ? (
                            <div className="flex-shrink-0 w-8 h-8 relative rounded-lg overflow-hidden bg-muted/50 dark:bg-[#271E37]/60">
                              <Image
                                src={org.image_url}
                                alt={org.name}
                                fill
                                className="object-contain"
                                quality={85}
                                loading="lazy"
                                style={{
                                  backgroundColor:
                                    org.image_background_color || "transparent",
                                }}
                                onError={(e) => {
                                  e.currentTarget.style.display = "none"
                                }}
                              />
                            </div>
                          ) : (
                            <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-accent/20 to-primary/20 dark:from-[#533F67]/30 dark:to-[#8A6FA0]/30 rounded-lg flex items-center justify-center text-foreground dark:text-white text-xs font-semibold border border-border dark:border-[#8A6FA0]/30">
                              {org.name.substring(0, 2).toUpperCase()}
                            </div>
                          )}
                          <span className="text-sm text-muted-foreground dark:text-white/70 hover:text-foreground dark:hover:text-white transition-colors truncate">
                            {org.name}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
