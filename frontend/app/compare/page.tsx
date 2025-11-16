"use client"

import { useState, useEffect, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Home, ChevronRight } from "lucide-react"
import { Organization } from "@/lib/api"
import Header from "@/components/Header"
import NavigationSidebar from "@/components/NavigationSidebar"
import Image from "next/image"

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000"

function CompareContent() {
  const searchParams = useSearchParams()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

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

          <div
            className={`flex items-center justify-center min-h-screen transition-all duration-300 ${
              sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"
            }`}
          >
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#B899D6]"></div>
              <p className="mt-4 text-white/70">Loading comparison...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error || organizations.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <div className="bg-green-600 dark:bg-green-700 text-white py-3 px-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <Link
              href={getBackUrl()}
              className="text-white hover:text-green-100"
            >
              ← Back to Organizations
            </Link>
            <ThemeSwitcher />
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 py-16 text-center">
          <div className="text-6xl mb-4">❌</div>
          <h2 className="text-2xl font-bold text-foreground mb-2">
            {error || "No organizations found"}
          </h2>
          <p className="text-muted-foreground mb-6">
            Please select at least 2 organizations to compare
          </p>
          <Link
            href="/dashboard/organizations"
            className="inline-block px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium transition-colors"
          >
            <div className="relative w-full max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
              <div className="text-6xl mb-4">❌</div>
              <h2 className="text-2xl font-bold text-white mb-2">
                {error || "No organizations found"}
              </h2>
              <p className="text-white/70 mb-6">
                Please select at least 2 organizations to compare
              </p>
              <Link
                href="/organizations"
                className="inline-block px-6 py-3 bg-[#B899D6] hover:bg-[#8A6FA0] text-white rounded-lg font-medium transition-colors"
              >
                Browse Organizations
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const getProgramColor = (program: string) => {
    switch (program) {
      case "GSoC":
        return "bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200"
      case "LFX":
        return "bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-200"
      case "SoB":
        return "bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200"
      case "ESoC":
        return "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200"
      default:
        return "bg-muted text-muted-foreground"
    }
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
        {/* Header */}
        <Header />

        {/* Navigation Sidebar */}
        <NavigationSidebar onCollapseChange={setSidebarCollapsed} />

        {/* Hero Section */}
        <div
          className={`relative border-b border-[#8A6FA0]/30 transition-all duration-300 pt-16 ${
            sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"
          }`}
        >
          <div className="relative w-full max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-sm mb-6">
              <Link
                href="/"
                className="flex items-center gap-1 text-white/70 hover:text-white transition-colors"
              >
                <Home className="w-4 h-4" />
                <span>Home</span>
              </Link>
              <ChevronRight className="w-4 h-4 text-white/50" />
              <Link
                href="/organizations"
                className="text-white/70 hover:text-white transition-colors"
              >
                Organizations
              </Link>
              <ChevronRight className="w-4 h-4 text-white/50" />
              <span className="text-white font-medium">Compare</span>
            </nav>

            {/* Title and Description */}
            <div className="mb-6">
              <h1 className="text-3xl font-bold mb-2">
                <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
                  🔄 Organization Comparison
                </span>
              </h1>
              <p className="text-white/70 text-base">
                Comparing {organizations.length} organizations side by side
              </p>
            </div>
          </div>
        </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-foreground mb-8">
          🔄 Organization Comparison
        </h1>

        {/* Comparison Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b-2 border-border">
                <th className="text-left p-4 bg-muted font-semibold text-foreground sticky left-0 z-10">
                  Feature
                </th>
                {organizations.map((org) => (
                  <th
                    key={org._id}
                    className="p-4 bg-muted text-center min-w-[250px]"
                  >
                    <div className="flex flex-col items-center gap-2">
                      {org.image_url ? (
                        <div className="w-16 h-16 relative">
                          <Image
                            src={org.image_url}
                            alt={org.name}
                            fill
                            className="object-contain"
                          />
                        </div>
                      ) : (
                        <div className="w-16 h-16 bg-accent rounded flex items-center justify-center text-xl font-bold">
                          {org.name.substring(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="font-semibold text-foreground">
                        {org.name}
                      </div>
                      <a
                        href={`/dashboard/organizations/${org.slug}`}
                        className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        <div className="flex flex-col items-center gap-2">
                          {org.image_url ? (
                            <div className="w-16 h-16 relative">
                              <Image
                                src={org.image_url}
                                alt={org.name}
                                fill
                                className="object-contain"
                              />
                            </div>
                          ) : (
                            <div className="w-16 h-16 bg-[#8A6FA0]/30 rounded flex items-center justify-center text-xl font-bold text-white">
                              {org.name.substring(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="font-semibold text-white">
                            {org.name}
                          </div>
                          <a
                            href={`/organizations/${org.slug}`}
                            className="text-xs text-[#B899D6] hover:underline"
                          >
                            View Details
                          </a>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {/* Description */}
                  <tr className="border-b border-[#8A6FA0]/20 hover:bg-[#271E37]/30">
                    <td className="p-4 font-semibold text-white sticky left-0 bg-[#1A1528]/90">
                      Description
                    </td>
                    {organizations.map((org) => (
                      <td key={org._id} className="p-4 text-sm text-white/70">
                        {org.description.substring(0, 150)}
                        {org.description.length > 150 && "..."}
                      </td>
                    ))}
                  </tr>

                  {/* Programs */}
                  <tr className="border-b border-[#8A6FA0]/20 hover:bg-[#271E37]/30">
                    <td className="p-4 font-semibold text-white sticky left-0 bg-[#1A1528]/90">
                      Programs
                    </td>
                    {organizations.map((org) => (
                      <td key={org._id} className="p-4">
                        <div className="flex flex-wrap gap-2 justify-center">
                          {org.participation.map((p, idx) => (
                            <span
                              key={idx}
                              className={`px-3 py-1 rounded-full text-sm font-medium ${getProgramColor(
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
                  <tr className="border-b border-[#8A6FA0]/20 hover:bg-[#271E37]/30">
                    <td className="p-4 font-semibold text-white sticky left-0 bg-[#1A1528]/90">
                      Years Active
                    </td>
                    {organizations.map((org) => (
                      <td key={org._id} className="p-4 text-center">
                        <div className="flex flex-wrap gap-1 justify-center">
                          {org.participation
                            .flatMap((p) => p.years)
                            .sort((a, b) => b - a)
                            .slice(0, 8)
                            .map((year, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 rounded"
                              >
                                {year}
                              </span>
                            ))}
                        </div>
                      </td>
                    ))}
                  </tr>

                  {/* Category */}
                  <tr className="border-b border-[#8A6FA0]/20 hover:bg-[#271E37]/30">
                    <td className="p-4 font-semibold text-white sticky left-0 bg-[#1A1528]/90">
                      Category
                    </td>
                    {organizations.map((org) => (
                      <td key={org._id} className="p-4 text-center">
                        <span className="px-3 py-1 rounded-full text-sm bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200">
                          {org.category}
                        </span>
                      </td>
                    ))}
                  </tr>

                  {/* Technologies */}
                  <tr className="border-b border-[#8A6FA0]/20 hover:bg-[#271E37]/30">
                    <td className="p-4 font-semibold text-white sticky left-0 bg-[#1A1528]/90">
                      Technologies
                    </td>
                    {organizations.map((org) => (
                      <td key={org._id} className="p-4">
                        <div className="flex flex-wrap gap-1 justify-center max-h-32 overflow-y-auto">
                          {org.technologies.slice(0, 10).map((tech, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-1 text-xs bg-[#8A6FA0]/20 text-white rounded border border-[#8A6FA0]/30"
                            >
                              {tech}
                            </span>
                          ))}
                          {org.technologies.length > 10 && (
                            <span className="text-xs text-white/50">
                              +{org.technologies.length - 10} more
                            </span>
                          )}
                        </div>
                      </td>
                    ))}
                  </tr>

                  {/* GitHub */}
                  {organizations.some((org) => org.github_url) && (
                    <tr className="border-b border-[#8A6FA0]/20 hover:bg-[#271E37]/30">
                      <td className="p-4 font-semibold text-white sticky left-0 bg-[#1A1528]/90">
                        GitHub
                      </td>
                      {organizations.map((org) => (
                        <td key={org._id} className="p-4 text-center">
                          {org.github_url ? (
                            <a
                              href={org.github_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#B899D6] hover:underline text-sm"
                            >
                              View Repository →
                            </a>
                          ) : (
                            <span className="text-white/50 text-sm">N/A</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  )}

                  {/* Website */}
                  <tr className="border-b border-[#8A6FA0]/20 hover:bg-[#271E37]/30">
                    <td className="p-4 font-semibold text-white sticky left-0 bg-[#1A1528]/90">
                      Website
                    </td>
                    {organizations.map((org) => (
                      <td key={org._id} className="p-4 text-center">
                        <a
                          href={org.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#B899D6] hover:underline text-sm"
                        >
                          Visit Site →
                        </a>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Action Buttons */}
            <div className="mt-8 flex justify-center gap-4">
              <Link
                href={getBackUrl()}
                className="px-6 py-3 bg-[#8A6FA0]/30 hover:bg-[#8A6FA0]/50 text-white rounded-lg font-medium transition-colors border border-[#8A6FA0]/50"
              >
                Compare More
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="relative min-h-screen">
          {/* Background matching landing page */}
          <div className="fixed inset-0 bg-gradient-to-b from-[#0F0B18] via-[#1A1528] to-[#271E37] -z-10" />

          {/* Flowing Organic Shapes - Purple */}
          <div className="fixed top-0 left-0 w-full h-1/2 bg-gradient-to-br from-[#533F67]/20 via-[#8A6FA0]/15 to-transparent rounded-b-[50%] blur-3xl -z-10" />
          <div className="fixed bottom-0 right-0 w-full h-1/2 bg-gradient-to-tl from-[#8A6FA0]/20 via-[#533F67]/15 to-transparent rounded-t-[50%] blur-3xl -z-10" />

          {/* Radial Gradients for Depth */}
          <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_20%_30%,rgba(138,111,160,0.15),transparent_60%)] -z-10" />
          <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_80%_70%,rgba(83,63,103,0.15),transparent_60%)] -z-10" />

          <div className="flex items-center justify-center min-h-screen">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#B899D6]"></div>
              <p className="mt-4 text-white/70">Loading...</p>
            </div>
          </div>
        </div>
      }
    >
      <CompareContent />
    </Suspense>
  )
}
