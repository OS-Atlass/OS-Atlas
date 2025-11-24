"use client"

import { useState, useEffect, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Organization } from "@/lib/api"

import Image from "next/image"
import { normalizeCategoryName } from "@/lib/categoryUtils"
import { normalizeTechnologyName } from "@/lib/technologyUtils"
import { getTechnologyLogo } from "@/lib/technologyLogos"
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
  FolderOpen,
} from "lucide-react"

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000"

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
    if (slugs.length === 0) {
      setError("No organizations selected for comparison")
      setLoading(false)
      return
    }

    fetchOrganizations(slugs)
  }, [searchParams])

  // Get the back URL with compare param to preserve selection
  const getBackUrl = () => {
    const orgsParam = searchParams.get("orgs")
    if (orgsParam) {
      return `/dashboard/organizations?compare=${orgsParam}`
    }
    return "/dashboard/organizations"
  }

  // Remove an organization from comparison
  const handleRemoveOrg = (orgSlug: string) => {
    // Find the organization being removed to get its ID
    const orgToRemove = organizations.find((org) => org.slug === orgSlug)

    // Update state immediately for better UX
    const remainingOrgs = organizations.filter((org) => org.slug !== orgSlug)

    // Update state
    setOrganizations(remainingOrgs)

    // Update localStorage to sync with organizations page
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("compareSelection")
        if (saved && orgToRemove) {
          const ids = JSON.parse(saved) as string[]
          const updatedIds = ids.filter((id) => id !== orgToRemove._id)

          if (updatedIds.length > 0) {
            localStorage.setItem("compareSelection", JSON.stringify(updatedIds))
          } else {
            // Clear localStorage if no organizations remain
            localStorage.removeItem("compareSelection")
          }
        }
      } catch (error) {
        console.error(
          "Failed to update compare selection in localStorage:",
          error
        )
      }
    }

    // Update URL with remaining organizations
    const updatedSlugs = remainingOrgs.map((org) => org.slug)
    router.replace(`/dashboard/compare?orgs=${updatedSlugs.join(",")}`)
  }

  const fetchOrganizations = async (slugs: string[]) => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/organizations/compare`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ slugs }),
        }
      )

      if (!response.ok) {
        throw new Error("Failed to fetch organizations")
      }

      const data = await response.json()
      setOrganizations(data.organizations)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch organizations"
      )
      console.error("Error fetching organizations:", err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
          <p className="mt-4 text-gray-400">Loading comparison...</p>
        </div>
      </div>
    )
  }

  if (error || organizations.length === 0) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-black/20 backdrop-blur-xl border border-white/10 rounded-2xl p-8 text-center">
          <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <X className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">
            {error || "No organizations found"}
          </h2>
          <p className="text-gray-400 mb-6">
            Please select organizations to compare
          </p>
          <Link
            href="/dashboard/organizations"
            className="inline-flex items-center justify-center px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-medium transition-colors"
          >
            Browse Organizations
          </Link>
        </div>
      </div>
    )
  }

  const getProgramColor = (program: string) => {
    switch (program) {
      case "GSoC":
        return "bg-blue-500/10 text-blue-400 border-blue-500/20"
      case "LFX":
        return "bg-purple-500/10 text-purple-400 border-purple-500/20"
      case "SoB":
        return "bg-orange-500/10 text-orange-400 border-orange-500/20"
      case "ESoC":
        return "bg-green-500/10 text-green-400 border-green-500/20"
      default:
        return "bg-white/5 text-gray-400 border-white/10"
    }
  }

  const getTotalProjects = (org: Organization): number => {
    let total = 0
    org.participation.forEach((participation) => {
      if (participation.yearData) {
        Object.values(participation.yearData).forEach((yearData) => {
          total += yearData.num_projects || 0
        })
      }
    })
    return total
  }

  return (
    <div className="p-6 lg:p-8 max-w-[1800px] mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
              Organization Comparison
            </span>
            <span className="text-sm font-medium text-gray-400 bg-white/5 px-3 py-1 rounded-full border border-white/10">
              {organizations.length} selected
            </span>
          </h1>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-black/20 backdrop-blur-2xl shadow-2xl shadow-black/50">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/10">
                <th className="p-4 bg-black/40 font-semibold text-gray-300 sticky left-0 z-20 min-w-[200px] backdrop-blur-xl border-r border-white/10 align-middle">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400">
                      <Layers className="w-4 h-4" />
                    </div>
                    <span>Feature</span>
                  </div>
                </th>
                {organizations.map((org) => (
                  <th
                    key={org._id}
                    className="p-4 text-center min-w-[260px] border-r border-white/5 last:border-r-0 relative group"
                  >
                    <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    {/* Remove button */}
                    <button
                      onClick={() => handleRemoveOrg(org.slug)}
                      className="absolute top-2 right-2 z-30 p-1.5 rounded-full bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 hover:text-red-300 transition-all hover:scale-110"
                      title="Remove from comparison"
                      aria-label={`Remove ${org.name} from comparison`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <div className="relative flex flex-col items-center gap-4">
                      <div className="relative">
                        <div className="absolute -inset-4 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-full blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        <div className="w-16 h-16 relative bg-white rounded-xl p-2 border border-white/10 shadow-xl shadow-black/30 group-hover:scale-105 transition-transform duration-300">
                          {org.image_url ? (
                            <Image
                              src={org.image_url}
                              alt={org.name}
                              fill
                              className="object-contain p-1"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xl font-bold text-gray-500">
                              {org.name.substring(0, 2).toUpperCase()}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="font-bold text-lg text-white leading-tight px-2">
                          {org.name}
                        </div>
                        <Link
                          href={`/dashboard/organizations/${org.slug}`}
                          className="inline-flex items-center gap-1 text-[10px] font-medium text-purple-400 hover:text-purple-300 transition-colors px-2 py-0.5 rounded-full bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20"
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
                <td className="p-4 font-medium text-gray-300 sticky left-0 bg-black/40 backdrop-blur-xl border-r border-white/10 z-10 group-hover:bg-black/50 transition-colors">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
                      <FileText className="w-4 h-4" />
                    </div>
                    Description
                  </div>
                </td>
                {organizations.map((org) => (
                  <td
                    key={org._id}
                    className="p-4 text-gray-400 leading-relaxed border-r border-white/5 last:border-r-0 min-w-[260px] align-top"
                  >
                    <div className="line-clamp-4 text-sm">
                      {org.description}
                    </div>
                  </td>
                ))}
              </tr>

              {/* Programs */}
              <tr className="group hover:bg-white/[0.02] transition-colors">
                <td className="p-4 font-medium text-gray-300 sticky left-0 bg-black/40 backdrop-blur-xl border-r border-white/10 z-10 group-hover:bg-black/50 transition-colors">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-green-500/10 text-green-400">
                      <Layers className="w-4 h-4" />
                    </div>
                    Programs
                  </div>
                </td>
                {organizations.map((org) => (
                  <td
                    key={org._id}
                    className="p-4 border-r border-white/5 last:border-r-0 align-middle"
                  >
                    <div className="flex flex-wrap gap-2 justify-center">
                      {org.participation.map((p, idx) => (
                        <span
                          key={idx}
                          className={`px-3 py-1 rounded-full text-xs font-medium border shadow-lg shadow-black/10 ${getProgramColor(
                            p.program
                          )}`}
                        >
                          {p.program}
                        </span>
                      ))}
                    </div>
                  </td>
                ))}
              </tr>

              {/* Years Active */}
              <tr className="group hover:bg-white/[0.02] transition-colors">
                <td className="p-4 font-medium text-gray-300 sticky left-0 bg-black/40 backdrop-blur-xl border-r border-white/10 z-10 group-hover:bg-black/50 transition-colors">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-orange-500/10 text-orange-400">
                      <Calendar className="w-4 h-4" />
                    </div>
                    Years Active
                  </div>
                </td>
                {organizations.map((org) => (
                  <td
                    key={org._id}
                    className="p-4 text-center border-r border-white/5 last:border-r-0 align-middle"
                  >
                    <div className="flex flex-wrap gap-1.5 justify-center">
                      {org.participation
                        .flatMap((p) => p.years)
                        .sort((a, b) => b - a)
                        .slice(0, 8)
                        .map((year, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 text-[10px] font-medium bg-white/5 text-gray-300 rounded border border-white/10 hover:bg-white/10 transition-colors"
                          >
                            {year}
                          </span>
                        ))}
                    </div>
                  </td>
                ))}
              </tr>

              {/* Number of Projects */}
              <tr className="group hover:bg-white/[0.02] transition-colors">
                <td className="p-4 font-medium text-gray-300 sticky left-0 bg-black/40 backdrop-blur-xl border-r border-white/10 z-10 group-hover:bg-black/50 transition-colors">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-yellow-500/10 text-yellow-400">
                      <FolderOpen className="w-4 h-4" />
                    </div>
                    Number of Projects
                  </div>
                </td>
                {organizations.map((org) => {
                  const totalProjects = getTotalProjects(org)
                  return (
                    <td
                      key={org._id}
                      className="p-4 text-center border-r border-white/5 last:border-r-0 align-middle"
                    >
                      <div className="text-gray-400">
                        {totalProjects.toLocaleString()}
                      </div>
                    </td>
                  )
                })}
              </tr>

              {/* Category */}
              <tr className="group hover:bg-white/[0.02] transition-colors">
                <td className="p-4 font-medium text-gray-300 sticky left-0 bg-black/40 backdrop-blur-xl border-r border-white/10 z-10 group-hover:bg-black/50 transition-colors">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400">
                      <Tag className="w-4 h-4" />
                    </div>
                    Category
                  </div>
                </td>
                {organizations.map((org) => (
                  <td
                    key={org._id}
                    className="p-4 text-center border-r border-white/5 last:border-r-0 align-middle"
                  >
                    <span className="inline-flex px-3 py-1 rounded-full text-xs font-medium bg-purple-500/10 text-purple-300 border border-purple-500/20">
                      {normalizeCategoryName(org.category)}
                    </span>
                  </td>
                ))}
              </tr>

              {/* Technologies */}
              <tr className="group hover:bg-white/[0.02] transition-colors">
                <td className="p-4 font-medium text-gray-300 sticky left-0 bg-black/40 backdrop-blur-xl border-r border-white/10 z-10 group-hover:bg-black/50 transition-colors">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-pink-500/10 text-pink-400">
                      <Code className="w-4 h-4" />
                    </div>
                    Technologies
                  </div>
                </td>
                {organizations.map((org) => (
                  <td
                    key={org._id}
                    className="p-4 border-r border-white/5 last:border-r-0 align-middle"
                  >
                    <div className="flex flex-wrap gap-1.5 justify-center max-h-32 overflow-y-auto custom-scrollbar p-1">
                      {org.technologies.slice(0, 10).map((tech, idx) => {
                        const normalizedTech = normalizeTechnologyName(tech)
                        if (!normalizedTech) return null
                        const logoUrl = getTechnologyLogo(normalizedTech)
                        return (
                          <span
                            key={idx}
                            className="px-2 py-1 text-[10px] font-medium bg-[#1A1528] text-gray-300 rounded border border-white/10 flex items-center gap-1.5 hover:bg-white/10 hover:border-white/20 transition-all hover:scale-105"
                          >
                            {logoUrl && (
                              <Image
                                src={logoUrl}
                                alt={normalizedTech}
                                width={12}
                                height={12}
                                className="w-3 h-3 object-contain"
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
                      {org.technologies.length > 10 && (
                        <span className="text-[10px] font-medium text-gray-500 px-2 py-1 flex items-center">
                          +{org.technologies.length - 10} more
                        </span>
                      )}
                    </div>
                  </td>
                ))}
              </tr>

              {/* GitHub */}
              {organizations.some((org) => org.github_url) && (
                <tr className="group hover:bg-white/[0.02] transition-colors">
                  <td className="p-4 font-medium text-gray-300 sticky left-0 bg-black/40 backdrop-blur-xl border-r border-white/10 z-10 group-hover:bg-black/50 transition-colors">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-gray-500/10 text-gray-400">
                        <Github className="w-4 h-4" />
                      </div>
                      GitHub
                    </div>
                  </td>
                  {organizations.map((org) => (
                    <td
                      key={org._id}
                      className="p-4 text-center border-r border-white/5 last:border-r-0 align-middle"
                    >
                      {org.github_url ? (
                        <a
                          href={org.github_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-gray-400 hover:text-white transition-colors text-xs font-medium group/link"
                        >
                          <Github className="w-3.5 h-3.5 group-hover/link:scale-110 transition-transform" />
                          View Repository
                        </a>
                      ) : (
                        <span className="text-gray-600 text-xs">N/A</span>
                      )}
                    </td>
                  ))}
                </tr>
              )}

              {/* Website */}
              <tr className="group hover:bg-white/[0.02] transition-colors">
                <td className="p-4 font-medium text-gray-300 sticky left-0 bg-black/40 backdrop-blur-xl border-r border-white/10 z-10 group-hover:bg-black/50 transition-colors">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400">
                      <Globe className="w-4 h-4" />
                    </div>
                    Website
                  </div>
                </td>
                {organizations.map((org) => (
                  <td
                    key={org._id}
                    className="p-4 text-center border-r border-white/5 last:border-r-0 align-middle"
                  >
                    <a
                      href={org.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 transition-colors text-xs font-medium group/link"
                    >
                      <Globe className="w-3.5 h-3.5 group-hover/link:scale-110 transition-transform" />
                      Visit Site
                    </a>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center pb-12">
        <Link
          href={getBackUrl()}
          className="group relative px-8 py-4 bg-[#8A6FA0] hover:bg-[#8A6FA0]/90 text-white rounded-xl font-bold shadow-lg shadow-purple-500/20 transition-all hover:scale-105 active:scale-95 overflow-hidden"
        >
          <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
          <span className="relative flex items-center gap-2">
            Compare More Organizations
            <ArrowLeft className="w-4 h-4 rotate-180" />
          </span>
        </Link>
      </div>
    </div>
  )
}

// Need to re-import ArrowLeft for the button
import { ArrowLeft } from "lucide-react"

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
            <p className="mt-4 text-gray-400">Loading...</p>
          </div>
        </div>
      }
    >
      <CompareContent />
    </Suspense>
  )
}
