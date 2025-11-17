"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import {
  Home,
  GitPullRequest,
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  TrendingUp,
} from "lucide-react"
import Header from "@/components/Header"
import NavigationSidebar from "@/components/NavigationSidebar"
import {
  fetchUserPRs,
  fetchUserOpenedIssues,
  fetchUserAssignedIssues,
  fetchProgramAnalytics,
  GitHubPR,
  GitHubIssue,
  ProgramPR,
  ProgramIssue,
  ProgramAnalyticsResponse,
} from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"

type Program = "GSoC" | "LFX" | "SoB" | "ESoC"

export default function AnalyticsPage() {
  const { token } = useAuth()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [selectedProgram, setSelectedProgram] = useState<Program>("GSoC")
  const [activeTab, setActiveTab] = useState<"prs" | "opened" | "assigned">(
    "prs"
  )
  const [prs, setPRs] = useState<GitHubPR[]>([])
  const [openedIssues, setOpenedIssues] = useState<GitHubIssue[]>([])
  const [assignedIssues, setAssignedIssues] = useState<GitHubIssue[]>([])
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

        // Load program-specific analytics (including "All" which aggregates all programs)
        const programData = await fetchProgramAnalytics(token, selectedProgram)
        setProgramAnalytics(programData)
        setPRs([])
        setOpenedIssues([])
        setAssignedIssues([])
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

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (diffInSeconds < 60) return "just now"
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
    if (diffInSeconds < 604800)
      return `${Math.floor(diffInSeconds / 86400)}d ago`
    return formatDate(dateString)
  }

  const renderPRs = () => {
    if (loading && prs.length === 0) {
      return (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#8A6FA0]"></div>
          <p className="mt-4 text-white/70">Loading your pull requests...</p>
        </div>
      )
    }

    if (prs.length === 0) {
      return (
        <div className="text-center py-12">
          <GitPullRequest className="w-16 h-16 mx-auto text-white/30 mb-4" />
          <p className="text-white/70">No pull requests found</p>
          <p className="text-white/50 text-sm mt-2">
            Start contributing to see your PRs here!
          </p>
        </div>
      )
    }

    return (
      <div className="space-y-4">
        {prs.map((pr) => (
          <div
            key={pr.id}
            className="bg-[#271E37]/60 backdrop-blur-sm border border-[#8A6FA0]/30 rounded-lg p-4 hover:border-[#8A6FA0]/50 transition-all"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <GitPullRequest
                    className={`w-4 h-4 flex-shrink-0 ${
                      pr.state === "open"
                        ? "text-green-400"
                        : pr.mergedAt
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
                <div className="flex items-center gap-4 text-sm text-white/60">
                  <span className="truncate">{pr.repository.fullName}</span>
                  <span>#{pr.number}</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {getTimeAgo(pr.updatedAt)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {pr.state === "open" && (
                  <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs font-medium">
                    Open
                  </span>
                )}
                {pr.mergedAt && (
                  <span className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded text-xs font-medium">
                    Merged
                  </span>
                )}
                {pr.state === "closed" && !pr.mergedAt && (
                  <span className="px-2 py-1 bg-gray-500/20 text-gray-400 rounded text-xs font-medium">
                    Closed
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  const renderIssues = (issues: GitHubIssue[], type: "opened" | "assigned") => {
    if (loading && issues.length === 0) {
      return (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#8A6FA0]"></div>
          <p className="mt-4 text-white/70">Loading your issues...</p>
        </div>
      )
    }

    if (issues.length === 0) {
      return (
        <div className="text-center py-12">
          <AlertCircle className="w-16 h-16 mx-auto text-white/30 mb-4" />
          <p className="text-white/70">
            No {type === "opened" ? "opened" : "assigned"} issues found
          </p>
          <p className="text-white/50 text-sm mt-2">
            {type === "opened"
              ? "Start opening issues to see them here!"
              : "No issues are currently assigned to you."}
          </p>
        </div>
      )
    }

    return (
      <div className="space-y-4">
        {issues.map((issue) => (
          <div
            key={issue.id}
            className="bg-[#271E37]/60 backdrop-blur-sm border border-[#8A6FA0]/30 rounded-lg p-4 hover:border-[#8A6FA0]/50 transition-all"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <AlertCircle
                    className={`w-4 h-4 flex-shrink-0 ${
                      issue.state === "open"
                        ? "text-green-400"
                        : "text-gray-400"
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
                  <span className="truncate">{issue.repository.fullName}</span>
                  <span>#{issue.number}</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {getTimeAgo(issue.updatedAt)}
                  </span>
                </div>
                {issue.labels.length > 0 && (
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    {issue.labels.slice(0, 3).map((label, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded text-xs font-medium"
                        style={{
                          backgroundColor: `#${label.color}20`,
                          color: `#${label.color}`,
                        }}
                      >
                        {label.name}
                      </span>
                    ))}
                    {issue.labels.length > 3 && (
                      <span className="text-white/50 text-xs">
                        +{issue.labels.length - 3} more
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {issue.state === "open" && (
                  <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs font-medium">
                    Open
                  </span>
                )}
                {issue.state === "closed" && (
                  <span className="px-2 py-1 bg-gray-500/20 text-gray-400 rounded text-xs font-medium">
                    Closed
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  // Render program-specific PRs
  const renderProgramPRs = (prs: ProgramPR[], category: "open" | "merged" | "closed") => {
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
            className="bg-[#271E37]/60 backdrop-blur-sm border border-[#8A6FA0]/30 rounded-lg p-4 hover:border-[#8A6FA0]/50 transition-all"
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
                  <span className="font-medium text-white/80">{pr.orgName}</span>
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
                  {category === "open" ? "Open" : category === "merged" ? "Merged" : "Closed"}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  // Render program-specific issues
  const renderProgramIssues = (issues: ProgramIssue[], category: "open" | "assignedOpen" | "closed") => {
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
          <p className="text-white/70">No {category === "assignedOpen" ? "assigned open" : category} issues found</p>
        </div>
      )
    }

    return (
      <div className="space-y-4">
        {issues.map((issue, idx) => (
          <div
            key={`${issue.url}-${idx}`}
            className="bg-[#271E37]/60 backdrop-blur-sm border border-[#8A6FA0]/30 rounded-lg p-4 hover:border-[#8A6FA0]/50 transition-all"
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
                  <span className="font-medium text-white/80">{issue.orgName}</span>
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
        totalOpenedIssues: programAnalytics.issues.open.length,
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
              <span className="text-white">Analytics</span>
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <div
          className={`min-h-screen p-4 pt-6 transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}
        >
          <div className="max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-3xl font-bold text-white mb-2">
                  Analytics
                </h1>
                <p className="text-white/70">
                  Track your GitHub contributions, pull requests, and issues
                </p>
              </div>
              <div className="flex items-center gap-4">
                {/* Program Selector */}
                <select
                  value={selectedProgram}
                  onChange={(e) => setSelectedProgram(e.target.value as Program)}
                  className="px-4 py-2 bg-[#271E37]/60 border border-[#8A6FA0]/30 rounded-lg text-white focus:outline-none focus:border-[#8A6FA0]/50 transition-colors"
                >
                  <option value="GSoC">GSoC</option>
                  <option value="LFX">LFX</option>
                  <option value="SoB">SoB</option>
                  <option value="ESoC">ESoC</option>
                </select>
                <button
                  onClick={() => loadData(true)}
                  disabled={refreshing || loading}
                  className="flex items-center gap-2 px-4 py-2 bg-[#8A6FA0]/20 hover:bg-[#8A6FA0]/30 border border-[#8A6FA0]/30 rounded-lg text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
                  />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-500/20 border border-red-500/30 rounded-lg text-red-400">
                {error}
              </div>
            )}

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <div className="bg-[#271E37]/60 backdrop-blur-sm border border-[#8A6FA0]/30 rounded-lg p-4">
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
              <div className="bg-[#271E37]/60 backdrop-blur-sm border border-[#8A6FA0]/30 rounded-lg p-4">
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
              <div className="bg-[#271E37]/60 backdrop-blur-sm border border-[#8A6FA0]/30 rounded-lg p-4">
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
              <div className="bg-[#271E37]/60 backdrop-blur-sm border border-[#8A6FA0]/30 rounded-lg p-4">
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
            <div className="bg-[#271E37]/40 backdrop-blur-sm border border-[#8A6FA0]/30 rounded-lg p-6">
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
                        {renderProgramIssues(programAnalytics.issues.open, "open")}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-white mb-4">
                          Closed Issues ({programAnalytics.issues.closed.length})
                        </h3>
                        {renderProgramIssues(programAnalytics.issues.closed, "closed")}
                      </div>
                    </div>
                  )}
                  {activeTab === "assigned" && (
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-4">
                        Assigned Open Issues ({programAnalytics.issues.assignedOpen.length})
                      </h3>
                      {renderProgramIssues(programAnalytics.issues.assignedOpen, "assignedOpen")}
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-12">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#8A6FA0]"></div>
                  <p className="mt-4 text-white/70">Loading {selectedProgram} analytics...</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
