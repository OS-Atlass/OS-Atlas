"use client"

import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Image from "next/image"
import {
  GitPullRequest,
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  TrendingUp,
  Activity,
  BarChart3,
  PieChart,
  Search,
  X,
  Calendar,
} from "lucide-react"
import {
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts"
import {
  fetchProgramAnalytics,
  ProgramPR,
  ProgramIssue,
  ProgramAnalyticsResponse,
} from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import { DistributionPieChart } from "@/components/DistributionPieChart"

type Program = "GSoC" | "LFX" | "SoB" | "ESoC"

const COLORS = {
  open: "#10b981",
  merged: "#8b5cf6",
  closed: "#6b7280",
  assigned: "#f59e0b",
}

export default function AnalyticsPage() {
  const { token } = useAuth()
  const [selectedProgram, setSelectedProgram] = useState<Program>("GSoC")
  const [activeTab, setActiveTab] = useState<"prs" | "opened" | "assigned">(
    "prs"
  )
  const searchParams = useSearchParams()
  const router = useRouter()
  
  // Get program from URL params, default to GSoC
  const getInitialProgram = (): Program => {
    const programParam = searchParams.get("program")?.toLowerCase()
    if (programParam === "gsoc") return "GSoC"
    if (programParam === "lfx") return "LFX"
    if (programParam === "sob") return "SoB"
    if (programParam === "esoc") return "ESoC"
    return "GSoC"
  }
  
  const [selectedProgram, setSelectedProgram] = useState<Program>(getInitialProgram())
  const [activeMainTab, setActiveMainTab] = useState<"prs" | "issues">("prs")
  const [activePRTab, setActivePRTab] = useState<"open" | "merged" | "closed">("open")
  const [activeIssueTab, setActiveIssueTab] = useState<"open" | "closed" | "assigned">("open")
  const [programAnalytics, setProgramAnalytics] =
    useState<ProgramAnalyticsResponse | null>(null)
  // Track the program for which we're currently loading data to prevent race conditions
  const loadingProgramRef = useRef<Program | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [dateFilter, setDateFilter] = useState<"all" | "year" | "month" | "date">("all")
  const [isDateFilterOpen, setIsDateFilterOpen] = useState(false)
  const [selectedYear, setSelectedYear] = useState<string>("")
  const [selectedMonth, setSelectedMonth] = useState<string>("")
  const [selectedDate, setSelectedDate] = useState<string>("")

  const loadData = useCallback(
    async (showRefreshing = false, programToLoad?: Program) => {
      if (!token) {
        setError("Please log in to view your analytics")
        setLoading(false)
        return
      }

      // Use the provided program or fall back to selectedProgram
      const program = programToLoad || selectedProgram
      
      // Set the loading program ref to track which program we're loading
      loadingProgramRef.current = program

      try {
        if (showRefreshing) {
          setRefreshing(true)
        } else {
          setLoading(true)
        }
        setError(null)
        
        // Clear old data immediately when switching programs
        if (programToLoad && programToLoad !== selectedProgram) {
          setProgramAnalytics(null)
        }

        const programData = await fetchProgramAnalytics(token, program)
        
        // Only set data if this is still the program we're loading (prevent race conditions)
        if (loadingProgramRef.current === program) {
          setProgramAnalytics(programData)
          loadingProgramRef.current = null
        }
      } catch (err) {
        let errorMessage = "Failed to load analytics"

        if (err instanceof Error) {
          errorMessage = err.message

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

  // Sync selectedProgram with URL params and load data
  useEffect(() => {
    const programParam = searchParams.get("program")?.toLowerCase()
    let programFromUrl: Program = "GSoC"
    if (programParam === "gsoc") programFromUrl = "GSoC"
    else if (programParam === "lfx") programFromUrl = "LFX"
    else if (programParam === "sob") programFromUrl = "SoB"
    else if (programParam === "esoc") programFromUrl = "ESoC"
    
    // Only update if URL param exists and is different from current state
    if (programParam && programFromUrl !== selectedProgram) {
      // Clear old data immediately to prevent showing stale data
      setProgramAnalytics(null)
      setSelectedProgram(programFromUrl)
      // Load new data with the new program
      if (token) {
        loadData(false, programFromUrl)
      }
    } else if (!programParam && selectedProgram !== "GSoC") {
      // If no program param, default to GSoC
      setProgramAnalytics(null)
      setSelectedProgram("GSoC")
      if (token) {
        loadData(false, "GSoC")
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, token])

  // Initial load when component mounts
  useEffect(() => {
    if (token && selectedProgram) {
      loadData()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    setActiveMainTab("prs")
    setActivePRTab("open")
    setActiveIssueTab("open")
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

  // Calculate statistics with percentages
  const stats = useMemo(() => {
    if (!programAnalytics) {
      return {
        totalPRs: 0,
        openPRs: 0,
        mergedPRs: 0,
        closedPRs: 0,
        totalOpenedIssues: 0,
        openOpenedIssues: 0,
        closedIssues: 0,
        totalAssignedIssues: 0,
        uniqueTotalIssues: 0,
        mergeRate: 0,
        prDistribution: [],
        issueDistribution: [],
        orgBreakdown: [],
        activityByMonth: [],
      }
    }

    // Ensure we have valid data structures
    const prOpen = programAnalytics.pr?.open || []
    const prMerged = programAnalytics.pr?.merged || []
    const prClosed = programAnalytics.pr?.closed || []
    const issuesOpen = programAnalytics.issues?.open || []
    const issuesClosed = programAnalytics.issues?.closed || []
    const issuesAssigned = programAnalytics.issues?.assignedOpen || []

    const totalPRs =
      programAnalytics.pr.open.length +
      programAnalytics.pr.merged.length +
      programAnalytics.pr.closed.length
    const totalOpenedIssues =
      programAnalytics.issues.open.length +
      programAnalytics.issues.closed.length
    const mergedPRs = programAnalytics.pr.merged.length
    const mergeRate = totalPRs > 0 ? (mergedPRs / totalPRs) * 100 : 0

    // Deduplicate issues: issues can appear in both open and assignedOpen
    // Use URL as unique identifier to avoid double-counting
    const uniqueIssueMap = new Map<string, ProgramIssue>()
    programAnalytics.issues.open.forEach((issue) => {
      uniqueIssueMap.set(issue.url, issue)
    })
    programAnalytics.issues.closed.forEach((issue) => {
      uniqueIssueMap.set(issue.url, issue)
    })
    programAnalytics.issues.assignedOpen.forEach((issue) => {
      uniqueIssueMap.set(issue.url, issue)
    })
    const uniqueTotalIssues = uniqueIssueMap.size

    // PR Distribution for pie chart
    const prDistribution = [
      {
        name: "Merged",
        value: programAnalytics.pr.merged.length,
        color: COLORS.merged,
      },
      {
        name: "Open",
        value: programAnalytics.pr.open.length,
        color: COLORS.open,
      },
      {
        name: "Closed",
        value: programAnalytics.pr.closed.length,
        color: COLORS.closed,
      },
    ]

    // Issue Distribution
    const issueDistribution = [
      {
        name: "Open",
        value: programAnalytics.issues.open.length,
        color: COLORS.open,
      },
      {
        name: "Closed",
        value: programAnalytics.issues.closed.length,
        color: COLORS.closed,
      },
    ]

    // Organization breakdown - process PRs and issues separately
    const orgMap = new Map<string, { prs: number; issues: number }>()
    
    // Process PRs
    const allPRs = [
      ...programAnalytics.pr.open,
      ...programAnalytics.pr.merged,
      ...programAnalytics.pr.closed,
    ]
    
    allPRs.forEach((pr) => {
      const orgName = pr.orgName
      if (!orgMap.has(orgName)) {
        orgMap.set(orgName, { prs: 0, issues: 0 })
      }
      orgMap.get(orgName)!.prs++
    })
    
    // Process Issues - use deduplicated unique issues
    const allIssues = Array.from(uniqueIssueMap.values())
    
    allIssues.forEach((issue) => {
      const orgName = issue.orgName
      if (!orgMap.has(orgName)) {
        orgMap.set(orgName, { prs: 0, issues: 0 })
      }
      orgMap.get(orgName)!.issues++
    })

    const orgBreakdown = Array.from(orgMap.entries())
      .map(([name, data]) => ({
        name: name.length > 15 ? name.substring(0, 15) + "..." : name,
        fullName: name,
        prs: data.prs,
        issues: data.issues,
        total: data.prs + data.issues,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10)

    // Activity by month (simplified - using updated dates)
    const monthMap = new Map<string, number>()
    const allItems = [...allPRs, ...allIssues]
    allItems.forEach((item) => {
      const date = new Date(item.updatedAt)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
      monthMap.set(monthKey, (monthMap.get(monthKey) || 0) + 1)
    })

    const activityByMonth = Array.from(monthMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0])) // Sort by YYYY-MM string chronologically
      .map(([month, count]) => ({
        month: new Date(month + "-01").toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
        }),
        count,
      }))
      .slice(-6) // Last 6 months

    return {
      totalPRs,
      openPRs: programAnalytics.pr.open.length,
      mergedPRs,
      closedPRs: programAnalytics.pr.closed.length,
      totalOpenedIssues,
      openOpenedIssues: programAnalytics.issues.open.length,
      closedIssues: programAnalytics.issues.closed.length,
      totalAssignedIssues: programAnalytics.issues.assignedOpen.length,
      uniqueTotalIssues, // Deduplicated total count of unique issues
      mergeRate: Math.round(mergeRate),
      prDistribution,
      issueDistribution,
      orgBreakdown,
      activityByMonth,
    }
  }, [programAnalytics])

  const matchesDateFilter = (dateString: string): boolean => {
    if (dateFilter === "all") return true
    
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return true // Invalid date, include it
    
    if (dateFilter === "year" && selectedYear) {
      return date.getFullYear().toString() === selectedYear
    }
    
    if (dateFilter === "month" && selectedYear && selectedMonth) {
      return (
        date.getFullYear().toString() === selectedYear &&
        (date.getMonth() + 1).toString().padStart(2, "0") === selectedMonth
      )
    }
    
    if (dateFilter === "date" && selectedDate) {
      const filterDate = new Date(selectedDate)
      return (
        date.getFullYear() === filterDate.getFullYear() &&
        date.getMonth() === filterDate.getMonth() &&
        date.getDate() === filterDate.getDate()
      )
    }
    
    return true
  }

  const filterPRs = (prs: ProgramPR[], query: string): ProgramPR[] => {
    let filtered = prs
    
    // Apply search query filter
    if (query.trim()) {
      const lowerQuery = query.toLowerCase()
      filtered = filtered.filter(
        (pr) =>
          pr.title.toLowerCase().includes(lowerQuery) ||
          pr.orgName.toLowerCase().includes(lowerQuery) ||
          pr.repoName.toLowerCase().includes(lowerQuery)
      )
    }
    
    // Apply date filter
    if (dateFilter !== "all") {
      filtered = filtered.filter((pr) => matchesDateFilter(pr.updatedAt))
    }
    
    return filtered
  }

  const filterIssues = (issues: ProgramIssue[], query: string): ProgramIssue[] => {
    let filtered = issues
    
    // Apply search query filter
    if (query.trim()) {
      const lowerQuery = query.toLowerCase()
      filtered = filtered.filter(
        (issue) =>
          issue.title.toLowerCase().includes(lowerQuery) ||
          issue.orgName.toLowerCase().includes(lowerQuery) ||
          issue.repoName.toLowerCase().includes(lowerQuery)
      )
    }
    
    // Apply date filter
    if (dateFilter !== "all") {
      filtered = filtered.filter((issue) => matchesDateFilter(issue.updatedAt))
    }
    
    return filtered
  }

  // Memoized filtered counts for tab labels to avoid redundant computation
  const filteredCounts = useMemo(() => {
    if (!programAnalytics) {
      return {
        openPRs: 0,
        mergedPRs: 0,
        closedPRs: 0,
        openIssues: 0,
        closedIssues: 0,
        assignedIssues: 0,
      }
    }

    return {
      openPRs: filterPRs(programAnalytics.pr.open, searchQuery).length,
      mergedPRs: filterPRs(programAnalytics.pr.merged, searchQuery).length,
      closedPRs: filterPRs(programAnalytics.pr.closed, searchQuery).length,
      openIssues: filterIssues(programAnalytics.issues.open, searchQuery).length,
      closedIssues: filterIssues(programAnalytics.issues.closed, searchQuery).length,
      assignedIssues: filterIssues(programAnalytics.issues.assignedOpen, searchQuery).length,
    }
  }, [programAnalytics, searchQuery, dateFilter, selectedYear, selectedMonth, selectedDate])

  const renderProgramPRs = (
    prs: ProgramPR[],
    category: "open" | "merged" | "closed"
  ) => {
    const filteredPRs = filterPRs(prs, searchQuery)

    if (loading && prs.length === 0) {
      return (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#8A6FA0]"></div>
          <p className="mt-4 text-white/70">Loading pull requests...</p>
        </div>
      )
    }

    if (filteredPRs.length === 0) {
      return (
        <div className="text-center py-12">
          <GitPullRequest className="w-16 h-16 mx-auto text-white/30 mb-4" />
          <p className="text-white/70">
            {searchQuery
              ? `No ${category} pull requests found matching "${searchQuery}"`
              : `No ${category} pull requests found`}
          </p>
        </div>
      )
    }

    return (
      <div className="space-y-3">
        {filteredPRs.map((pr, idx) => (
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

  const renderProgramIssues = (
    issues: ProgramIssue[],
    category: "open" | "assignedOpen" | "closed"
  ) => {
    const filteredIssues = filterIssues(issues, searchQuery)

    if (loading && issues.length === 0) {
      return (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#8A6FA0]"></div>
          <p className="mt-4 text-white/70">Loading issues...</p>
        </div>
      )
    }

    if (filteredIssues.length === 0) {
      return (
        <div className="text-center py-12">
          <AlertCircle className="w-16 h-16 mx-auto text-white/30 mb-4" />
          <p className="text-white/70">
            {searchQuery
              ? `No ${category === "assignedOpen" ? "assigned open" : category} issues found matching "${searchQuery}"`
              : `No ${category === "assignedOpen" ? "assigned open" : category} issues found`}
          </p>
        </div>
      )
    }

    return (
      <div className="space-y-3">
        {filteredIssues.map((issue, idx) => (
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
            <h1 className="text-3xl font-bold mb-2">
              <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
                Analytics Dashboard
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
                    onClick={() => {
                      // Navigate directly to the program URL like navbar buttons
                      router.push(`/dashboard/analytics?program=${program}`)
                    }}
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

          {/* Enhanced Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-5 shadow-lg hover:border-[#8A6FA0]/50 transition-all">
              <div className="flex items-start justify-between mb-3">
                <div className="p-2.5 bg-purple-500/20 rounded-lg">
                    <GitPullRequest className="w-5 h-5 text-purple-400" />
                </div>
                <TrendingUp className="w-4 h-4 text-green-400" />
                  </div>
                  <div>
                <p className="text-white/60 text-sm mb-1">Total Pull Requests</p>
                <p className="text-3xl font-bold text-white mb-1">
                      {loading || refreshing ? (
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2 h-2 bg-white/60 rounded-full animate-pulse" style={{ animationDelay: '0ms' }}></span>
                          <span className="w-2 h-2 bg-white/60 rounded-full animate-pulse" style={{ animationDelay: '150ms' }}></span>
                          <span className="w-2 h-2 bg-white/60 rounded-full animate-pulse" style={{ animationDelay: '300ms' }}></span>
                        </span>
                      ) : (
                        stats.totalPRs
                      )}
                    </p>
                <p className="text-xs text-white/50">
                  {loading || refreshing ? (
                    <span className="inline-flex items-center gap-1">
                      <span className="w-1 h-1 bg-white/40 rounded-full animate-pulse" style={{ animationDelay: '0ms' }}></span>
                      <span className="w-1 h-1 bg-white/40 rounded-full animate-pulse" style={{ animationDelay: '150ms' }}></span>
                      <span className="w-1 h-1 bg-white/40 rounded-full animate-pulse" style={{ animationDelay: '300ms' }}></span>
                    </span>
                  ) : (
                    `${stats.mergeRate}% merge rate`
                  )}
                    </p>
                  </div>
                </div>

            <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-5 shadow-lg hover:border-[#8A6FA0]/50 transition-all">
              <div className="flex items-start justify-between mb-3">
                <div className="p-2.5 bg-green-500/20 rounded-lg">
                    <CheckCircle2 className="w-5 h-5 text-green-400" />
                </div>
                <TrendingUp className="w-4 h-4 text-green-400" />
                  </div>
                  <div>
                <p className="text-white/60 text-sm mb-1">Merged PRs</p>
                <p className="text-3xl font-bold text-white mb-1">
                      {loading || refreshing ? (
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2 h-2 bg-white/60 rounded-full animate-pulse" style={{ animationDelay: '0ms' }}></span>
                          <span className="w-2 h-2 bg-white/60 rounded-full animate-pulse" style={{ animationDelay: '150ms' }}></span>
                          <span className="w-2 h-2 bg-white/60 rounded-full animate-pulse" style={{ animationDelay: '300ms' }}></span>
                        </span>
                      ) : (
                        stats.mergedPRs
                      )}
                    </p>
                <p className="text-xs text-white/50">
                  {loading || refreshing ? (
                    <span className="inline-flex items-center gap-1">
                      <span className="w-1 h-1 bg-white/40 rounded-full animate-pulse" style={{ animationDelay: '0ms' }}></span>
                      <span className="w-1 h-1 bg-white/40 rounded-full animate-pulse" style={{ animationDelay: '150ms' }}></span>
                      <span className="w-1 h-1 bg-white/40 rounded-full animate-pulse" style={{ animationDelay: '300ms' }}></span>
                    </span>
                  ) : (
                    `${stats.totalPRs > 0 ? Math.round((stats.mergedPRs / stats.totalPRs) * 100) : 0}% of total`
                  )}
                    </p>
                  </div>
                </div>

            <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-5 shadow-lg hover:border-[#8A6FA0]/50 transition-all">
              <div className="flex items-start justify-between mb-3">
                <div className="p-2.5 bg-blue-500/20 rounded-lg">
                    <AlertCircle className="w-5 h-5 text-blue-400" />
                </div>
                <Activity className="w-4 h-4 text-blue-400" />
                  </div>
                  <div>
                <p className="text-white/60 text-sm mb-1">Opened Issues</p>
                <p className="text-3xl font-bold text-white mb-1">
                      {loading || refreshing ? (
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2 h-2 bg-white/60 rounded-full animate-pulse" style={{ animationDelay: '0ms' }}></span>
                          <span className="w-2 h-2 bg-white/60 rounded-full animate-pulse" style={{ animationDelay: '150ms' }}></span>
                          <span className="w-2 h-2 bg-white/60 rounded-full animate-pulse" style={{ animationDelay: '300ms' }}></span>
                        </span>
                      ) : (
                        stats.totalOpenedIssues
                      )}
                    </p>
                <p className="text-xs text-white/50">
                  {loading || refreshing ? (
                    <span className="inline-flex items-center gap-1">
                      <span className="w-1 h-1 bg-white/40 rounded-full animate-pulse" style={{ animationDelay: '0ms' }}></span>
                      <span className="w-1 h-1 bg-white/40 rounded-full animate-pulse" style={{ animationDelay: '150ms' }}></span>
                      <span className="w-1 h-1 bg-white/40 rounded-full animate-pulse" style={{ animationDelay: '300ms' }}></span>
                    </span>
                  ) : (
                    `${stats.openOpenedIssues} currently open`
                  )}
                    </p>
                  </div>
                </div>

            <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-5 shadow-lg hover:border-[#8A6FA0]/50 transition-all">
              <div className="flex items-start justify-between mb-3">
                <div className="p-2.5 bg-orange-500/20 rounded-lg">
                    <TrendingUp className="w-5 h-5 text-orange-400" />
                </div>
                <BarChart3 className="w-4 h-4 text-orange-400" />
                  </div>
                  <div>
                <p className="text-white/60 text-sm mb-1">Assigned Issues</p>
                <p className="text-3xl font-bold text-white mb-1">
                      {loading || refreshing ? (
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2 h-2 bg-white/60 rounded-full animate-pulse" style={{ animationDelay: '0ms' }}></span>
                          <span className="w-2 h-2 bg-white/60 rounded-full animate-pulse" style={{ animationDelay: '150ms' }}></span>
                          <span className="w-2 h-2 bg-white/60 rounded-full animate-pulse" style={{ animationDelay: '300ms' }}></span>
                        </span>
                      ) : (
                        stats.totalAssignedIssues
                      )}
                    </p>
                <p className="text-xs text-white/50">
                  {loading || refreshing ? (
                    <span className="inline-flex items-center gap-1">
                      <span className="w-1 h-1 bg-white/40 rounded-full animate-pulse" style={{ animationDelay: '0ms' }}></span>
                      <span className="w-1 h-1 bg-white/40 rounded-full animate-pulse" style={{ animationDelay: '150ms' }}></span>
                      <span className="w-1 h-1 bg-white/40 rounded-full animate-pulse" style={{ animationDelay: '300ms' }}></span>
                    </span>
                  ) : (
                    'Active assignments'
                  )}
                    </p>
                  </div>
                </div>
              </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
              {/* Left Side - Pie Charts */}
              <div className="lg:col-span-1 grid grid-cols-1 gap-4 h-full">
                {/* PR Distribution Pie Chart */}
                <DistributionPieChart
                  title="Pull Request Distribution"
                  data={stats.prDistribution}
                  totalLabel="Total PRs"
                  totalCount={stats.totalPRs}
                  emptyStateIcon={GitPullRequest}
                  emptyStateMessage="No PR data available"
                  tooltipLabel="PRs"
                  loading={loading || refreshing}
                />

                {/* Issue Distribution Pie Chart */}
                <DistributionPieChart
                  title="Issue Distribution"
                  data={stats.issueDistribution}
                  totalLabel="Total Issues"
                  totalCount={stats.totalOpenedIssues}
                  emptyStateIcon={AlertCircle}
                  emptyStateMessage="No issue data available"
                  tooltipLabel="Issues"
                  loading={loading || refreshing}
                />
              </div>

              {/* Right Side - Bar Graph and Activity Timeline */}
              <div className="lg:col-span-2 flex flex-col gap-6 h-full">
                {/* Top Organizations Bar Chart */}
                <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-6 shadow-lg pb-2 flex-1 flex flex-col" style={{ minHeight: '400px', maxHeight: '400px' }}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-[#B899D6]" />
                      <h3 className="text-lg font-semibold text-white">
                        Top Organizations
                      </h3>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-white/60">
                        Total:{" "}
                        <span className="text-white font-semibold text-sm">
                          {stats.orgBreakdown.reduce(
                            (sum, org) => sum + org.prs + org.issues,
                            0
                          )}
                        </span>
                      </p>
                    </div>
                  </div>
                  {loading || refreshing ? (
                    <div className="flex-1 flex items-center justify-center">
                      <div className="text-center">
                        <RefreshCw className="w-8 h-8 text-[#B899D6] animate-spin mx-auto mb-3" />
                        <p className="text-sm text-white/60">Loading chart data...</p>
                      </div>
                    </div>
                  ) : stats.orgBreakdown.length > 0 ? (
                    <div className="w-full -mb-2 mt-auto flex-1">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={stats.orgBreakdown}
                          margin={{ top: 20, right: 30, left: 20, bottom: 45 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#8a6fa0"
                            opacity={0.15}
                            horizontal={true}
                            vertical={false}
                          />
                          <XAxis
                            dataKey="name"
                            stroke="#b899d6"
                            style={{ fontSize: "11px", fontWeight: "500" }}
                            tick={{ fill: "#ffffff" }}
                            angle={-45}
                            textAnchor="end"
                            height={70}
                          />
                          <YAxis
                            stroke="#b899d6"
                            style={{ fontSize: "12px" }}
                            tick={{ fill: "#b899d6" }}
                          />
                          <Tooltip
                            content={({ active, payload }) => {
                              if (active && payload && payload.length) {
                                const prs = payload.find((p) => p.dataKey === "prs")
                                  ?.value as number
                                const issues = payload.find(
                                  (p) => p.dataKey === "issues"
                                )?.value as number
                                const total = (prs || 0) + (issues || 0)
                                return (
                                  <div className="bg-[#1a1528] border border-[#8a6fa0] rounded-lg p-3 shadow-xl">
                                    <p className="text-white font-semibold mb-2 text-sm">
                                      {payload[0].payload.name}
                                    </p>
                                    <div className="space-y-1">
                                      {prs > 0 && (
                                        <div className="flex items-center gap-2">
                                          <div className="w-3 h-3 rounded-full bg-[#8b5cf6]" />
                                          <span className="text-[#b899d6] text-sm">
                                            PRs: <span className="text-white font-medium">{prs}</span>
                                          </span>
                                        </div>
                                      )}
                                      {issues > 0 && (
                                        <div className="flex items-center gap-2">
                                          <div className="w-3 h-3 rounded-full bg-[#10b981]" />
                                          <span className="text-[#b899d6] text-sm">
                                            Issues: <span className="text-white font-medium">{issues}</span>
                                          </span>
                                        </div>
                                      )}
                                      <div className="pt-1 mt-1 border-t border-[#8a6fa0]/30">
                                        <span className="text-[#b899d6] text-sm">
                                          Total: <span className="text-white font-semibold">{total}</span>
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                )
                              }
                              return null
                            }}
                          />
                          <Bar
                            dataKey="prs"
                            fill="#8b5cf6"
                            name="PRs"
                            radius={[4, 4, 0, 0]}
                            style={{
                              filter: "drop-shadow(0 2px 4px rgba(139, 92, 246, 0.3))",
                            }}
                          >
                            {stats.orgBreakdown.map((entry, index) => (
                              <Cell
                                key={`prs-cell-${index}`}
                                fill="#8b5cf6"
                              />
                            ))}
                          </Bar>
                          <Bar
                            dataKey="issues"
                            fill="#10b981"
                            name="Issues"
                            radius={[4, 4, 0, 0]}
                            style={{
                              filter: "drop-shadow(0 2px 4px rgba(16, 185, 129, 0.3))",
                            }}
                          >
                            {stats.orgBreakdown.map((entry, index) => (
                              <Cell
                                key={`issues-cell-${index}`}
                                fill="#10b981"
                              />
                            ))}
                          </Bar>
                          <Legend
                            wrapperStyle={{
                              color: "#b899d6",
                              fontSize: "12px",
                              paddingTop: "6px",
                              paddingBottom: "0px",
                              marginBottom: "0px",
                            }}
                            iconType="circle"
                            formatter={(value) => (
                              <span className="text-white/90 text-xs">{value}</span>
                            )}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center">
                      <div className="text-center py-16 text-white/50">
                        <BarChart3 className="w-12 h-12 mx-auto mb-3 opacity-30" />
                        <p>No organization data available</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Activity Timeline */}
                <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-6 shadow-lg pb-2 flex-1 flex flex-col" style={{ minHeight: '400px', maxHeight: '400px' }}>
                  <div className="flex items-center gap-2 mb-2">
                    <Activity className="w-5 h-5 text-[#B899D6]" />
                    <h3 className="text-lg font-semibold text-white">
                      Activity Timeline (Last 6 Months)
                    </h3>
                  </div>
                  {loading || refreshing ? (
                    <div className="flex-1 flex items-center justify-center">
                      <div className="text-center">
                        <RefreshCw className="w-8 h-8 text-[#B899D6] animate-spin mx-auto mb-3" />
                        <p className="text-sm text-white/60">Loading chart data...</p>
                      </div>
                    </div>
                  ) : stats.activityByMonth.length > 0 ? (
                    <div className="w-full -mb-2 flex-1 flex items-center">
                      <ResponsiveContainer width="100%" height="80%">
                        <LineChart data={stats.activityByMonth}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#8a6fa0"
                            opacity={0.2}
                          />
                          <XAxis
                            dataKey="month"
                            stroke="#b899d6"
                            style={{ fontSize: "12px" }}
                          />
                          <YAxis stroke="#b899d6" style={{ fontSize: "12px" }} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#1a1528",
                              border: "1px solid #8a6fa0",
                              borderRadius: "8px",
                              color: "#fff",
                            }}
                          />
                          <Line
                            type="monotone"
                            dataKey="count"
                            stroke="#8a6fa0"
                            strokeWidth={2}
                            dot={{ fill: "#b899d6", r: 4 }}
                            activeDot={{ r: 6 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center">
                      <div className="text-center py-16 text-white/50">
                        <Activity className="w-12 h-12 mx-auto mb-3 opacity-30" />
                        <p>No activity data available</p>
                      </div>
                    </div>
                  )}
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
          {/* Main Tabs */}
            <div className="mb-6">
              <div className="flex items-center gap-4">
                <div className="flex gap-2 border-b border-[#8A6FA0]/30 flex-1">
                  <button
                    onClick={() => setActiveMainTab("prs")}
                    className={`px-6 py-3 font-medium transition-colors ${
                      activeMainTab === "prs"
                        ? "text-white border-b-2 border-[#8A6FA0]"
                        : "text-white/60 hover:text-white"
                    }`}
                  >
                    Pull Requests ({stats.totalPRs})
                  </button>
                  <button
                    onClick={() => setActiveMainTab("issues")}
                    className={`px-6 py-3 font-medium transition-colors ${
                      activeMainTab === "issues"
                        ? "text-white border-b-2 border-[#8A6FA0]"
                        : "text-white/60 hover:text-white"
                    }`}
                  >
                    Issues ({stats.uniqueTotalIssues})
                  </button>
                </div>
                {/* Date Filter and Search Bar */}
                <div className="flex items-center gap-2">
                  {/* Date Filter */}
                  <div className="flex items-center gap-2">
                    <div
                      className={`relative overflow-hidden transition-all duration-300 ease-in-out ${
                        isDateFilterOpen ? "w-80 opacity-100" : "w-0 opacity-0"
                      }`}
                    >
                      <div className="relative w-80">
                        <div className={`flex items-center gap-2 p-2 bg-[#271E37]/60 backdrop-blur-md border border-[#8A6FA0]/30 rounded-lg ${
                          (selectedYear || selectedMonth || selectedDate) ? "pr-10" : ""
                        }`}>
                          <select
                            value={dateFilter}
                            onChange={(e) => {
                              const newFilter = e.target.value as "all" | "year" | "month" | "date"
                              setDateFilter(newFilter)
                              if (newFilter === "all") {
                                setSelectedYear("")
                                setSelectedMonth("")
                                setSelectedDate("")
                              }
                            }}
                            className="flex-1 min-w-0 bg-transparent text-sm text-white border border-[#8A6FA0]/30 rounded px-2 py-1 focus:outline-none focus:border-[#8A6FA0]/50"
                          >
                            <option value="all" className="bg-[#271E37]">All Time</option>
                            <option value="year" className="bg-[#271E37]">By Year</option>
                            <option value="month" className="bg-[#271E37]">By Month</option>
                            <option value="date" className="bg-[#271E37]">By Date</option>
                          </select>
                          {dateFilter === "year" && (
                            <input
                              type="number"
                              placeholder="YYYY"
                              value={selectedYear}
                              onChange={(e) => setSelectedYear(e.target.value)}
                              min="2000"
                              max={new Date().getFullYear()}
                              className="w-20 flex-shrink-0 bg-transparent text-sm text-white border border-[#8A6FA0]/30 rounded px-2 py-1 focus:outline-none focus:border-[#8A6FA0]/50"
                            />
                          )}
                          {dateFilter === "month" && (
                            <>
                              <input
                                type="number"
                                placeholder="YYYY"
                                value={selectedYear}
                                onChange={(e) => setSelectedYear(e.target.value)}
                                min="2000"
                                max={new Date().getFullYear()}
                                className="w-20 flex-shrink-0 bg-transparent text-sm text-white border border-[#8A6FA0]/30 rounded px-2 py-1 focus:outline-none focus:border-[#8A6FA0]/50"
                              />
                              <select
                                value={selectedMonth}
                                onChange={(e) => setSelectedMonth(e.target.value)}
                                className="w-28 flex-shrink-0 bg-transparent text-sm text-white border border-[#8A6FA0]/30 rounded px-2 py-1 focus:outline-none focus:border-[#8A6FA0]/50"
                              >
                                <option value="" className="bg-[#271E37]">Month</option>
                                {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
                                  <option key={month} value={month.toString().padStart(2, "0")} className="bg-[#271E37]">
                                    {new Date(2000, month - 1).toLocaleString("default", { month: "long" })}
                                  </option>
                                ))}
                              </select>
                            </>
                          )}
                          {dateFilter === "date" && (
                            <input
                              type="date"
                              value={selectedDate}
                              onChange={(e) => setSelectedDate(e.target.value)}
                              className="flex-1 min-w-0 bg-transparent text-sm text-white border border-[#8A6FA0]/30 rounded px-2 py-1 focus:outline-none focus:border-[#8A6FA0]/50"
                            />
                          )}
                          {(selectedYear || selectedMonth || selectedDate) && (
                            <button
                              onClick={() => {
                                setDateFilter("all")
                                setSelectedYear("")
                                setSelectedMonth("")
                                setSelectedDate("")
                              }}
                              className="absolute right-2 top-1/2 transform -translate-y-1/2 text-white/50 hover:text-white transition-colors flex-shrink-0 z-10"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    {/* Date Filter Toggle Button */}
                    <button
                      onClick={() => {
                        setIsDateFilterOpen(!isDateFilterOpen)
                        if (isDateFilterOpen) {
                          setDateFilter("all")
                          setSelectedYear("")
                          setSelectedMonth("")
                          setSelectedDate("")
                        }
                      }}
                      className={`p-2 rounded-lg transition-all flex-shrink-0 ${
                        isDateFilterOpen || dateFilter !== "all"
                          ? "bg-[#8A6FA0]/30 text-white"
                          : "text-white/60 hover:text-white hover:bg-[#8A6FA0]/20"
                      }`}
                      title="Filter by Date"
                    >
                      <Calendar className="w-5 h-5" />
                    </button>
                  </div>
                  
                  {/* Collapsible Search Bar */}
                  <div className="flex items-center gap-2">
                    <div
                      className={`relative overflow-hidden transition-all duration-300 ease-in-out ${
                        isSearchOpen ? "w-64 opacity-100" : "w-0 opacity-0"
                      }`}
                    >
                      <div className="relative w-64">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-white/50 pointer-events-none" />
                        <input
                          type="text"
                          placeholder="Search by org, repo, PR, or issue..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full pl-9 pr-8 py-2 bg-[#271E37]/60 backdrop-blur-md border border-[#8A6FA0]/30 rounded-lg text-sm text-white placeholder-white/50 focus:outline-none focus:border-[#8A6FA0]/50 focus:ring-2 focus:ring-[#8A6FA0]/20 transition-all"
                          autoFocus={isSearchOpen}
                        />
                        {searchQuery && (
                          <button
                            onClick={() => setSearchQuery("")}
                            className="absolute right-2 top-1/2 transform -translate-y-1/2 text-white/50 hover:text-white transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    {/* Search Toggle Button */}
                    <button
                      onClick={() => {
                        setIsSearchOpen(!isSearchOpen)
                        if (isSearchOpen) setSearchQuery("")
                      }}
                      className={`p-2 rounded-lg transition-all flex-shrink-0 ${
                        isSearchOpen
                          ? "bg-[#8A6FA0]/30 text-white"
                          : "text-white/60 hover:text-white hover:bg-[#8A6FA0]/20"
                      }`}
                      title="Search"
                    >
                      {isSearchOpen ? (
                        <X className="w-5 h-5" />
                      ) : (
                        <Search className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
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
          {/* Sub Tabs and Content */}
          <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-6 shadow-lg">
            {programAnalytics ? (
              <>
                {activeMainTab === "prs" && (
                  <>
                    {/* PR Sub Tabs */}
                    <div className="mb-6">
                      <div className="flex gap-2 border-b border-[#8A6FA0]/20">
                        <button
                          onClick={() => setActivePRTab("open")}
                          className={`px-4 py-2 text-sm font-medium transition-colors ${
                            activePRTab === "open"
                              ? "text-white border-b-2 border-green-400"
                              : "text-white/60 hover:text-white"
                          }`}
                        >
                          Open ({filteredCounts.openPRs})
                        </button>
                        <button
                          onClick={() => setActivePRTab("merged")}
                          className={`px-4 py-2 text-sm font-medium transition-colors ${
                            activePRTab === "merged"
                              ? "text-white border-b-2 border-purple-400"
                              : "text-white/60 hover:text-white"
                          }`}
                        >
                          Merged ({filteredCounts.mergedPRs})
                        </button>
                        <button
                          onClick={() => setActivePRTab("closed")}
                          className={`px-4 py-2 text-sm font-medium transition-colors ${
                            activePRTab === "closed"
                              ? "text-white border-b-2 border-gray-400"
                              : "text-white/60 hover:text-white"
                          }`}
                        >
                          Closed ({filteredCounts.closedPRs})
                        </button>
                      </div>
                    </div>

                    {/* PR Content */}
                    {activePRTab === "open" && (
                      <div>
                        {renderProgramPRs(programAnalytics.pr.open, "open")}
                      </div>
                    )}
                    {activePRTab === "merged" && (
                      <div>
                        {renderProgramPRs(programAnalytics.pr.merged, "merged")}
                      </div>
                    )}
                    {activePRTab === "closed" && (
                      <div>
                        {renderProgramPRs(programAnalytics.pr.closed, "closed")}
                    </div>
                  )}
                  </>
                )}

                {activeMainTab === "issues" && (
                  <>
                    {/* Issue Sub Tabs */}
                    <div className="mb-6">
                      <div className="flex gap-2 border-b border-[#8A6FA0]/20">
                        <button
                          onClick={() => setActiveIssueTab("open")}
                          className={`px-4 py-2 text-sm font-medium transition-colors ${
                            activeIssueTab === "open"
                              ? "text-white border-b-2 border-green-400"
                              : "text-white/60 hover:text-white"
                          }`}
                        >
                          Open ({filteredCounts.openIssues})
                        </button>
                        <button
                          onClick={() => setActiveIssueTab("closed")}
                          className={`px-4 py-2 text-sm font-medium transition-colors ${
                            activeIssueTab === "closed"
                              ? "text-white border-b-2 border-gray-400"
                              : "text-white/60 hover:text-white"
                          }`}
                        >
                          Closed ({filteredCounts.closedIssues})
                        </button>
                        <button
                          onClick={() => setActiveIssueTab("assigned")}
                          className={`px-4 py-2 text-sm font-medium transition-colors ${
                            activeIssueTab === "assigned"
                              ? "text-white border-b-2 border-orange-400"
                              : "text-white/60 hover:text-white"
                          }`}
                        >
                          Assigned ({filteredCounts.assignedIssues})
                        </button>
                      </div>
                    </div>

                    {/* Issue Content */}
                    {activeIssueTab === "open" && (
                      <div>
                        {renderProgramIssues(
                          programAnalytics.issues.open,
                          "open"
                        )}
                      </div>
                    )}
                    {activeIssueTab === "closed" && (
                      <div>
                        {renderProgramIssues(
                          programAnalytics.issues.closed,
                          "closed"
                        )}
                    </div>
                  )}
                    {activeIssueTab === "assigned" && (
                    <div>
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
                    )}
                  </>
                  )}
                </>
              ) : (
                <div className="text-center py-12">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#8A6FA0]"></div>
                  <p className="mt-4 text-white/70">
                    Loading {selectedProgram} analytics...
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
    </>
  )
}