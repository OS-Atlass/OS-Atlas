"use client"

import { useState, useEffect, useCallback } from "react"
import Image from "next/image"
import {
  GitPullRequest,
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  TrendingUp,
} from "lucide-react"
import {
  fetchProgramAnalytics,
  ProgramPR,
  ProgramIssue,
  ProgramAnalyticsResponse,
} from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"

type Program = "GSoC" | "LFX" | "SoB" | "ESoC"

export default function AnalyticsPage() {
  const { token } = useAuth()
  const [selectedProgram, setSelectedProgram] = useState<Program>("GSoC")
  const [activeTab, setActiveTab] = useState<"prs" | "opened" | "assigned">(
    "prs"
  )
  const [programAnalytics, setProgramAnalytics] =
    useState<ProgramAnalyticsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const loadData = useCallback(
    async (showRefreshing = false) => {
      if (!token) {
        setError("Please log in to view your analytics")
        setLoading(false)
        return
      }

      try {
        if (showRefreshing) {
          setRefreshing(true)
        } else {
          setLoading(true)
        }
        setError(null)

        // Load program-specific analytics
        const programData = await fetchProgramAnalytics(token, selectedProgram)
        setProgramAnalytics(programData)
      } catch (err) {
        let errorMessage = "Failed to load analytics"

        if (err instanceof Error) {
          errorMessage = err.message

          // Provide more user-friendly error messages
          if (err.message.includes("rate limit")) {
            errorMessage =
              "GitHub API rate limit exceeded. Please try again in a few minutes."
          } else if (
            err.message.includes("GitHub username not found") ||
            err.message.includes("connect your GitHub")
          ) {
            errorMessage =
              "Please connect your GitHub account to view your analytics. If you signed up with email, please link your GitHub account in settings."
          } else if (
            err.message.includes("Unauthorized") ||
            err.message.includes("401")
          ) {
            errorMessage = "Please log in to view your analytics."
          } else if (
            err.message.includes("not found") ||
            err.message.includes("404")
          ) {
            errorMessage =
              "Could not find your GitHub account. Please verify your GitHub username is correct."
          }
        } else {
          errorMessage =
            "Failed to load analytics. Please make sure your GitHub account is connected."
        }

        setError(errorMessage)
        console.error("Analytics fetch error:", err)
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [token, selectedProgram]
  )

  useEffect(() => {
    loadData()
  }, [loadData])

  // Reset to first tab when program changes
  useEffect(() => {
    setActiveTab("prs")
  }, [selectedProgram])

  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (diffInSeconds < 60) return "just now"
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
    if (diffInSeconds < 604800)
      return `${Math.floor(diffInSeconds / 86400)}d ago`
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  // Render program-specific PRs
  const renderProgramPRs = (
    prs: ProgramPR[],
    category: "open" | "merged" | "closed"
  ) => {
    if (loading && prs.length === 0) {
      return (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#8A6FA0]"></div>
          <p className="mt-4 text-white/70">Loading pull requests...</p>
        </div>
      )
    }

    if (prs.length === 0) {
      return (
        <div className="text-center py-12">
          <GitPullRequest className="w-16 h-16 mx-auto text-white/30 mb-4" />
          <p className="text-white/70">No {category} pull requests found</p>
        </div>
      )
    }

    return (
      <div className="space-y-4">
        {prs.map((pr, idx) => (
          <div
            key={`${pr.url}-${idx}`}
            className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-4 hover:border-[#8A6FA0]/50 transition-all shadow-lg"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <GitPullRequest
                    className={`w-4 h-4 flex-shrink-0 ${
                      category === "open"
                        ? "text-green-400"
                        : category === "merged"
                          ? "text-purple-400"
                          : "text-gray-400"
                    }`}
                  />
                  <a
                    href={pr.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white font-semibold hover:text-[#B899D6] transition-colors truncate"
                  >
                    {pr.title}
                  </a>
                  <ExternalLink className="w-3 h-3 text-white/50 flex-shrink-0" />
                </div>
                <div className="flex items-center gap-4 text-sm text-white/60 flex-wrap">
                  <span className="font-medium text-white/80">
                    {pr.orgName}
                  </span>
                  <span className="text-white/50">/</span>
                  <span className="truncate">{pr.repoName}</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {getTimeAgo(pr.updatedAt)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span
                  className={`px-2 py-1 rounded text-xs font-medium ${
                    category === "open"
                      ? "bg-green-500/20 text-green-400"
                      : category === "merged"
                        ? "bg-purple-500/20 text-purple-400"
                        : "bg-gray-500/20 text-gray-400"
                  }`}
                >
                  {category === "open"
                    ? "Open"
                    : category === "merged"
                      ? "Merged"
                      : "Closed"}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  // Render program-specific issues
  const renderProgramIssues = (
    issues: ProgramIssue[],
    category: "open" | "assignedOpen" | "closed"
  ) => {
    if (loading && issues.length === 0) {
      return (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#8A6FA0]"></div>
          <p className="mt-4 text-white/70">Loading issues...</p>
        </div>
      )
    }

    if (issues.length === 0) {
      return (
        <div className="text-center py-12">
          <AlertCircle className="w-16 h-16 mx-auto text-white/30 mb-4" />
          <p className="text-white/70">
            No {category === "assignedOpen" ? "assigned open" : category} issues
            found
          </p>
        </div>
      )
    }

    return (
      <div className="space-y-4">
        {issues.map((issue, idx) => (
          <div
            key={`${issue.url}-${idx}`}
            className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-4 hover:border-[#8A6FA0]/50 transition-all shadow-lg"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <AlertCircle
                    className={`w-4 h-4 flex-shrink-0 ${
                      category === "closed" ? "text-gray-400" : "text-green-400"
                    }`}
                  />
                  <a
                    href={issue.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white font-semibold hover:text-[#B899D6] transition-colors truncate"
                  >
                    {issue.title}
                  </a>
                  <ExternalLink className="w-3 h-3 text-white/50 flex-shrink-0" />
                </div>
                <div className="flex items-center gap-4 text-sm text-white/60 flex-wrap">
                  <span className="font-medium text-white/80">
                    {issue.orgName}
                  </span>
                  <span className="text-white/50">/</span>
                  <span className="truncate">{issue.repoName}</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {getTimeAgo(issue.updatedAt)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span
                  className={`px-2 py-1 rounded text-xs font-medium ${
                    category === "closed"
                      ? "bg-gray-500/20 text-gray-400"
                      : "bg-green-500/20 text-green-400"
                  }`}
                >
                  {category === "closed" ? "Closed" : "Open"}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  const stats = programAnalytics
    ? {
        totalPRs:
          programAnalytics.pr.open.length +
          programAnalytics.pr.merged.length +
          programAnalytics.pr.closed.length,
        openPRs: programAnalytics.pr.open.length,
        mergedPRs: programAnalytics.pr.merged.length,
        totalOpenedIssues:
          programAnalytics.issues.open.length +
          programAnalytics.issues.closed.length,
        openOpenedIssues: programAnalytics.issues.open.length,
        totalAssignedIssues: programAnalytics.issues.assignedOpen.length,
        openAssignedIssues: programAnalytics.issues.assignedOpen.length,
      }
    : {
        totalPRs: 0,
        openPRs: 0,
        mergedPRs: 0,
        totalOpenedIssues: 0,
        openOpenedIssues: 0,
        totalAssignedIssues: 0,
        openAssignedIssues: 0,
      }

  return (
    <>
      {/* Hero Section */}
      <div className="relative border-b border-[#8A6FA0]/30">
        <div className="relative w-full max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Title and Description */}
          <div className="mb-6">
            <h1 className="text-3xl font-bold mb-2">
              <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
                Analytics
              </span>
            </h1>
            <p className="text-white/70 text-base">
              Track your GitHub contributions, pull requests, and issues across
              open source programs
            </p>
          </div>

          {/* Program Selector */}
          <div className="mb-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-medium text-white/70">
                Filter by program:
              </span>
              {[
                {
                  name: "GSoC" as Program,
                  logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Google_Summer_of_Code_sun_logo_2022.svg/1200px-Google_Summer_of_Code_sun_logo_2022.svg.png",
                },
                {
                  name: "LFX" as Program,
                  logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Linux_Foundation_logo_2013.svg/1200px-Linux_Foundation_logo_2013.svg.png",
                },
                {
                  name: "SoB" as Program,
                  logo: "https://assets.softr-files.com/applications/5abf9a13-d06f-44d6-b50c-187328a34a81/assets/c44fe3ae-957b-45e6-b30f-37986cc291f3.png",
                },
                {
                  name: "ESoC" as Program,
                  logo: "https://www.esoc.dev/logo.png",
                },
              ].map(({ name: program, logo }) => {
                const isSelected = selectedProgram === program
                const getProgramColor = (prog: Program) => {
                  switch (prog) {
                    case "GSoC":
                      return {
                        bg: "bg-yellow-500/20 hover:bg-yellow-500/30",
                        border: isSelected
                          ? "border-yellow-400 border-2"
                          : "border-yellow-400/50",
                        text: "text-yellow-300",
                      }
                    case "LFX":
                      return {
                        bg: "bg-blue-600/20 hover:bg-blue-600/30",
                        border: isSelected
                          ? "border-blue-500 border-2"
                          : "border-blue-500/50",
                        text: "text-blue-300",
                      }
                    case "SoB":
                      return {
                        bg: "bg-orange-600/20 hover:bg-orange-600/30",
                        border: isSelected
                          ? "border-orange-500 border-2"
                          : "border-orange-500/50",
                        text: "text-orange-300",
                      }
                    case "ESoC":
                      return {
                        bg: "bg-blue-800/20 hover:bg-blue-800/30",
                        border: isSelected
                          ? "border-blue-700 border-2"
                          : "border-blue-700/50",
                        text: "text-blue-300",
                      }
                  }
                }
                const colors = getProgramColor(program)
                return (
                  <button
                    key={program}
                    onClick={() => setSelectedProgram(program)}
                    className={`px-3 py-2.5 rounded-lg font-medium text-sm transition-all flex items-center justify-center ${
                      isSelected
                        ? `${colors.bg} ${colors.text} ${colors.border} shadow-lg`
                        : `${colors.bg} ${colors.text} ${colors.border}`
                    }`}
                    title={program}
                  >
                    <Image
                      src={logo}
                      alt={program}
                      width={24}
                      height={24}
                      className={`w-6 h-6 object-contain ${
                        program === "LFX" ? "brightness-0 invert" : ""
                      }`}
                      unoptimized
                    />
                  </button>
                )
              })}
              <button
                onClick={() => loadData(true)}
                disabled={refreshing || loading}
                className="px-3 py-2 text-sm text-white/70 hover:text-white border border-white/20 hover:border-white/40 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <RefreshCw
                  className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
                />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="w-full max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-7xl mx-auto">
          {error && (
            <div className="mb-6 p-4 bg-red-900/20 backdrop-blur-md border border-red-500/30 rounded-xl text-red-200">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5" />
                <span className="font-medium">{error}</span>
              </div>
            </div>
          )}

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-4 shadow-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-500/20 rounded-lg">
                  <GitPullRequest className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <p className="text-white/60 text-sm">Total PRs</p>
                  <p className="text-2xl font-bold text-white">
                    {stats.totalPRs}
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-4 shadow-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-500/20 rounded-lg">
                  <CheckCircle2 className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <p className="text-white/60 text-sm">Merged PRs</p>
                  <p className="text-2xl font-bold text-white">
                    {stats.mergedPRs}
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-4 shadow-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-500/20 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-white/60 text-sm">Opened Issues</p>
                  <p className="text-2xl font-bold text-white">
                    {stats.totalOpenedIssues}
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-4 shadow-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-500/20 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-orange-400" />
                </div>
                <div>
                  <p className="text-white/60 text-sm">Assigned Issues</p>
                  <p className="text-2xl font-bold text-white">
                    {stats.totalAssignedIssues}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="mb-6">
            <div className="flex gap-2 border-b border-[#8A6FA0]/30">
              <button
                onClick={() => setActiveTab("prs")}
                className={`px-6 py-3 font-medium transition-colors ${
                  activeTab === "prs"
                    ? "text-white border-b-2 border-[#8A6FA0]"
                    : "text-white/60 hover:text-white"
                }`}
              >
                Pull Requests ({stats.totalPRs})
              </button>
              <button
                onClick={() => setActiveTab("opened")}
                className={`px-6 py-3 font-medium transition-colors ${
                  activeTab === "opened"
                    ? "text-white border-b-2 border-[#8A6FA0]"
                    : "text-white/60 hover:text-white"
                }`}
              >
                Opened Issues ({stats.totalOpenedIssues})
              </button>
              <button
                onClick={() => setActiveTab("assigned")}
                className={`px-6 py-3 font-medium transition-colors ${
                  activeTab === "assigned"
                    ? "text-white border-b-2 border-[#8A6FA0]"
                    : "text-white/60 hover:text-white"
                }`}
              >
                Assigned Issues ({stats.totalAssignedIssues})
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-6 shadow-lg">
            {programAnalytics ? (
              <>
                {activeTab === "prs" && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-4">
                        Open PRs ({programAnalytics.pr.open.length})
                      </h3>
                      {renderProgramPRs(programAnalytics.pr.open, "open")}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-4">
                        Merged PRs ({programAnalytics.pr.merged.length})
                      </h3>
                      {renderProgramPRs(programAnalytics.pr.merged, "merged")}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-4">
                        Closed PRs ({programAnalytics.pr.closed.length})
                      </h3>
                      {renderProgramPRs(programAnalytics.pr.closed, "closed")}
                    </div>
                  </div>
                )}
                {activeTab === "opened" && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-4">
                        Open Issues ({programAnalytics.issues.open.length})
                      </h3>
                      {renderProgramIssues(
                        programAnalytics.issues.open,
                        "open"
                      )}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-4">
                        Closed Issues ({programAnalytics.issues.closed.length})
                      </h3>
                      {renderProgramIssues(
                        programAnalytics.issues.closed,
                        "closed"
                      )}
                    </div>
                  </div>
                )}
                {activeTab === "assigned" && (
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-4">
                      Assigned Open Issues (
                      {programAnalytics.issues.assignedOpen.length})
                    </h3>
                    {renderProgramIssues(
                      programAnalytics.issues.assignedOpen,
                      "assignedOpen"
                    )}
                  </div>
                )}
              </>
            ) : loading ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#8A6FA0]"></div>
                <p className="mt-4 text-white/70">
                  Loading {selectedProgram} analytics...
                </p>
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-white/70">No analytics available</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
