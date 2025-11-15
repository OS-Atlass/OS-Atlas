"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import {
  Home,
  TrendingUp,
  BarChart3,
  Users,
  Code,
  Calendar,
} from "lucide-react"
import Header from "@/components/Header"
import NavigationSidebar from "@/components/NavigationSidebar"
import { fetchStatistics, StatisticsResponse } from "@/lib/api"

export default function StatisticsPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [stats, setStats] = useState<StatisticsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedProgram, setSelectedProgram] = useState<string>("")
  const [selectedYear, setSelectedYear] = useState<number | null>(null)
  const [selectedTechnology, setSelectedTechnology] = useState<string>("")
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    // Clear previous timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }

    // Debounce the API call, especially for technology input
    debounceTimerRef.current = setTimeout(
      async () => {
        try {
          setLoading(true)
          setError(null)
          // Keep previous stats visible while loading (optimistic UI)
          const data = await fetchStatistics({
            program: selectedProgram || undefined,
            year: selectedYear || undefined,
            technology: selectedTechnology.trim() || undefined,
          })
          setStats(data)
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Failed to load statistics"
          )
          console.error("Statistics fetch error:", err)
          // Don't clear stats on error, keep previous data visible
        } finally {
          setLoading(false)
        }
      },
      selectedTechnology ? 500 : 100
    ) // Longer debounce for technology input

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [selectedProgram, selectedYear, selectedTechnology])

  const getProgramColor = (program: string) => {
    switch (program) {
      case "GSoC":
        return "bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-800"
      case "LFX":
        return "bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-200 border-purple-200 dark:border-purple-800"
      case "SoB":
        return "bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200 border-orange-200 dark:border-orange-800"
      case "ESoC":
        return "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 border-green-200 dark:border-green-800"
      default:
        return "bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-200 border-gray-200 dark:border-gray-800"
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
        <Header />
        <NavigationSidebar onCollapseChange={setSidebarCollapsed} />

        {/* Breadcrumb Navigation */}
        <div className={`bg-[#271E37]/40 backdrop-blur-sm border-b border-[#8A6FA0]/30 py-3 px-4 pt-20 transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}>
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
              <span className="text-white font-medium">
                Statistics & Archive
              </span>
          </nav>
        </div>
      </div>

        {/* Main Content */}
        <div className={`max-w-7xl mx-auto px-4 py-8 transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}>
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-3 flex items-center gap-3">
              <BarChart3 className="w-10 h-10 text-[#B899D6]" />
              <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
                Statistics & Archive
              </span>
            </h1>
            <p className="text-lg text-white/70">
            Explore analytics, trends, and insights across all open source
            programs
          </p>
        </div>

        {/* Filters */}
        <div className="mb-6 bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-lg p-4">
          <div className="flex flex-wrap gap-4 items-center">
            <div>
              <label className="text-sm font-medium text-white mb-1 block">
                Program
              </label>
              <select
                value={selectedProgram}
                onChange={(e) => setSelectedProgram(e.target.value)}
                className="px-3 py-2 border border-[#8A6FA0]/30 rounded-lg bg-[#271E37]/60 text-white focus:outline-none focus:ring-2 focus:ring-[#8A6FA0]/50"
              >
                <option value="">All Programs</option>
                <option value="GSoC">GSoC</option>
                <option value="LFX">LFX</option>
                <option value="SoB">SoB</option>
                <option value="ESoC">ESoC</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-white mb-1 block">
                Year
              </label>
              <select
                value={selectedYear || ""}
                onChange={(e) =>
                  setSelectedYear(
                    e.target.value ? parseInt(e.target.value) : null
                  )
                }
                className="px-3 py-2 border border-[#8A6FA0]/30 rounded-lg bg-[#271E37]/60 text-white focus:outline-none focus:ring-2 focus:ring-[#8A6FA0]/50"
              >
                <option value="">All Years</option>
                {[2025, 2024, 2023, 2022, 2021, 2020].map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-white mb-1 block">
                Technology Growth
              </label>
              <input
                type="text"
                value={selectedTechnology}
                onChange={(e) => setSelectedTechnology(e.target.value)}
                placeholder="e.g., Python, JavaScript, AI, React"
                className="px-3 py-2 border border-[#8A6FA0]/30 rounded-lg bg-[#271E37]/60 text-white placeholder-white/50 w-full max-w-xs focus:outline-none focus:ring-2 focus:ring-[#8A6FA0]/50"
              />
              {selectedTechnology && (
                <p className="text-xs text-white/60 mt-1">
                  Search will update automatically as you type
                </p>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-900/20 backdrop-blur-md border border-red-500/30 rounded-lg text-red-200">
            {error}
          </div>
        )}

        {loading && !stats ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#8A6FA0]"></div>
            <p className="mt-4 text-white/70">Loading statistics...</p>
          </div>
        ) : stats ? (
          <div className={loading ? "opacity-60 pointer-events-none" : ""}>
            <div className="space-y-8">
              {/* Popular Technologies */}
              <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-lg p-6">
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                  <Code className="w-6 h-6 text-[#B899D6]" />
                  Most Popular Technologies
                  {selectedProgram && ` in ${selectedProgram}`}
                  {selectedYear && ` ${selectedYear}`}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {stats.popularTechnologies.slice(0, 15).map((item, idx) => (
                    <div
                      key={item.technology}
                      className="flex items-center justify-between p-3 bg-[#533F67]/30 rounded-lg border border-[#8A6FA0]/30 hover:bg-[#533F67]/40 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-white/70">
                          #{idx + 1}
                        </span>
                        <span className="font-semibold text-white">
                          {item.technology}
                        </span>
                      </div>
                      <span className="px-2 py-1 bg-[#8A6FA0]/30 text-white rounded text-sm font-medium border border-[#8A6FA0]/50">
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Technology Growth */}
              {selectedTechnology && (
                <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-lg p-6">
                  <div className="mb-4">
                    <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
                      <TrendingUp className="w-6 h-6 text-[#B899D6]" />
                      Growth of &quot;{selectedTechnology}&quot; Organizations
                      (2020-2025)
                    </h2>
                    <p className="text-sm text-white/70">
                      Number of organizations using &quot;{selectedTechnology}
                      &quot; that participated in open-source programs (GSoC,
                      LFX, SoB, ESoC) each year
                    </p>
                  </div>
                  {stats.technologyGrowth &&
                  stats.technologyGrowth.length > 0 ? (
                    <div className="space-y-4">
                      <div className="flex items-end justify-between gap-3 px-2 pb-16">
                        {stats.technologyGrowth.map((item) => {
                          const maxCount = Math.max(
                            ...stats.technologyGrowth!.map((i) => i.count),
                            1
                          )
                          const heightPercent =
                            maxCount > 0 ? (item.count / maxCount) * 100 : 0
                          // Reserve space for labels (60px), bars can use up to 200px
                          const availableHeight = 200
                          const barHeight =
                            maxCount > 0
                              ? (heightPercent / 100) * availableHeight
                              : 0
                          return (
                            <div
                              key={item.year}
                              className="flex-1 flex flex-col items-center justify-end min-w-0 relative"
                              style={{ height: "260px" }}
                            >
                              {/* Bar container - fixed height, bars grow from bottom */}
                              <div
                                className="w-full flex items-end justify-center relative"
                                style={{
                                  height: "200px",
                                  marginBottom: "60px",
                                }}
                              >
                                <div
                                  className="w-full bg-[#8A6FA0] rounded-t transition-all hover:opacity-80 shadow-md hover:shadow-[#8A6FA0]/50"
                                  style={{
                                    height: `${barHeight}px`,
                                    minHeight: item.count > 0 ? "4px" : "0px",
                                  }}
                                  title={`${item.count} organizations using ${selectedTechnology} participated in ${item.year}`}
                                />
                              </div>
                              {/* Labels - positioned at absolute bottom */}
                              <div className="absolute bottom-0 left-0 right-0 flex flex-col items-center gap-1">
                                <span className="text-xs font-medium text-white whitespace-nowrap">
                                  {item.year}
                                </span>
                                <span className="text-xs text-white/70 font-semibold whitespace-nowrap">
                                  {item.count}
                                </span>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                      {stats.technologyGrowth.every(
                        (item) => item.count === 0
                      ) && (
                        <div className="text-center py-8 text-white/70">
                          <p>
                            No organizations found with &quot;
                            {selectedTechnology}&quot; technology. Try searching
                            for: &quot;Machine Learning&quot;,
                            &quot;Python&quot;, &quot;JavaScript&quot;, etc.
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-white/70">
                      <p>Loading growth data...</p>
                    </div>
                  )}
                </div>
              )}

              {/* Cross-Program Participation */}
              <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-lg p-6">
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                  <Users className="w-6 h-6 text-[#B899D6]" />
                  Cross-Program Participation
                </h2>
                <p className="text-white/70 mb-4">
                  Organizations that participate in multiple programs
                </p>
                <div className="space-y-4">
                  {stats.crossProgramParticipation.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-4 bg-[#533F67]/30 rounded-lg border border-[#8A6FA0]/30 hover:bg-[#533F67]/40 hover:shadow-md transition-all"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          {item.programs.map((program) => (
                            <span
                              key={program}
                              className="px-3 py-1 rounded-full text-sm font-semibold border border-[#8A6FA0]/50 bg-[#8A6FA0]/20 text-white"
                            >
                              {program}
                            </span>
                          ))}
                        </div>
                        <span className="text-lg font-bold text-white">
                          {item.count}
                        </span>
                      </div>
                      <div className="text-sm text-white/70">
                        {item.organizations.slice(0, 5).map((slug, i) => (
                          <Link
                            key={i}
                            href={`/organizations/${slug}`}
                            className="hover:text-[#B899D6] transition-colors"
                          >
                            {slug}
                            {i < Math.min(item.organizations.length, 5) - 1 &&
                              ", "}
                          </Link>
                        ))}
                        {item.organizations.length > 5 && (
                          <span>
                            {" "}
                            and {item.organizations.length - 5} more...
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Program Participation by Year */}
              <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-lg p-6">
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                  <Calendar className="w-6 h-6 text-[#B899D6]" />
                  Program Participation Over Time
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b-2 border-[#8A6FA0]/30 bg-[#533F67]/40">
                        <th className="text-left p-3 font-semibold text-white">
                          Year
                        </th>
                        <th className="text-center p-3 font-semibold text-white">
                          GSoC
                        </th>
                        <th className="text-center p-3 font-semibold text-white">
                          LFX
                        </th>
                        <th className="text-center p-3 font-semibold text-white">
                          SoB
                        </th>
                        <th className="text-center p-3 font-semibold text-white">
                          ESoC
                        </th>
                        <th className="text-center p-3 font-semibold text-white">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.programParticipationByYear.map((item) => {
                        const total =
                          item.programs.GSoC +
                          item.programs.LFX +
                          item.programs.SoB +
                          item.programs.ESoC
                        return (
                          <tr
                            key={item.year}
                            className="border-b border-[#8A6FA0]/30 hover:bg-[#271E37]/40 transition-colors"
                          >
                            <td className="p-3 font-semibold text-white">
                              {item.year}
                            </td>
                            <td className="p-3 text-center text-white/90">
                              {item.programs.GSoC || "-"}
                            </td>
                            <td className="p-3 text-center text-white/90">
                              {item.programs.LFX || "-"}
                            </td>
                            <td className="p-3 text-center text-white/90">
                              {item.programs.SoB || "-"}
                            </td>
                            <td className="p-3 text-center text-white/90">
                              {item.programs.ESoC || "-"}
                            </td>
                            <td className="p-3 text-center font-bold text-white">
                              {total}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Most Active Organizations */}
              <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-lg p-6">
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                  <Users className="w-6 h-6 text-[#B899D6]" />
                  Most Active Organizations
                </h2>
                <p className="text-white/70 mb-4">
                  Organizations with the most years of participation across all
                  programs
                </p>
                <div className="space-y-2">
                  {stats.mostActiveOrganizations.map((org, idx) => (
                    <Link
                      key={org.slug}
                      href={`/organizations/${org.slug}`}
                      className="flex items-center justify-between p-3 bg-[#533F67]/30 rounded-lg border border-[#8A6FA0]/30 hover:bg-[#533F67]/40 hover:shadow-md transition-all group"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-white/70 w-8">
                          #{idx + 1}
                        </span>
                        <span className="font-semibold text-white group-hover:text-[#B899D6] transition-colors">
                          {org.name}
                        </span>
                        <div className="flex items-center gap-1">
                          {org.programs.map((program) => (
                            <span
                              key={program}
                              className="px-2 py-0.5 rounded text-xs font-medium border border-[#8A6FA0]/50 bg-[#8A6FA0]/20 text-white"
                            >
                              {program}
                            </span>
                          ))}
                        </div>
                      </div>
                      <span className="text-sm font-medium text-white/70">
                        {org.years} year{org.years !== 1 ? "s" : ""}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}
        </div>
      </div>
    </div>
  )
}
