"use client"

import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import {
  GitPullRequest,
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  Activity,
  BarChart3,
  Search,
  X,
  Calendar,
  Mail,
  Heart,
  MessageSquare,
  XCircle,
  Award,
  UserPlus,
  ArrowLeft,
} from "lucide-react"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts"
import {
  fetchProgramAnalytics,
  type ProgramPR,
  type ProgramIssue,
  type ProgramAnalyticsResponse,
} from "@/lib/api"
import {
  getCachedAnalytics,
  saveAnalyticsCache,
  loadAnalyticsCache,
} from "@/lib/analyticsPrefetch"
import { useAuth } from "@/contexts/AuthContext"
import { DistributionPieChart } from "@/components/DistributionPieChart"
import { StatsCard } from "@/components/dashboard/StatsCard"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"

type Program = "GSoC" | "LFX" | "SoB" | "ESoC"

const COLORS = {
  open: "#22c55e", // Vibrant emerald green
  merged: "#b026ff", // Vibrant purple (matches gradient theme)
  closed: "#dc2626", // Deep red for closed PRs and issues (matches closed button color)
  assigned: "#E91E63", // Hot Pink (matches issues theme)
}

// Chart color palette - vibrant purple-to-cyan gradient theme
const CHART_COLORS = {
  prs: "#b026ff", // Vibrant purple (left side of gradient)
  issues: "#26efff", // Vibrant cyan (right side of gradient)
  prsGradient: "#c084fc", // Lighter purple for gradients
  issuesGradient: "#67e8f9", // Lighter cyan for gradients
  prsGradientStart: "#b026ff", // Start of purple gradient
  prsGradientEnd: "#9333ea", // End of purple gradient
  issuesGradientStart: "#26efff", // Start of cyan gradient
  issuesGradientEnd: "#06b6d4", // End of cyan gradient
}

export default function AnalyticsPage() {
  const { token } = useAuth()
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

  const [selectedProgram, setSelectedProgram] =
    useState<Program>(getInitialProgram())
  const [activeMainTab, setActiveMainTab] = useState<"prs" | "issues">("prs")
  const [activePRTab, setActivePRTab] = useState<"open" | "merged" | "closed">(
    "open"
  )
  const [activeIssueTab, setActiveIssueTab] = useState<
    "open" | "closed" | "assigned"
  >("open")
  const [activityChartType, setActivityChartType] = useState<"bar" | "area">(
    "area"
  )
  const [pieChartType, setPieChartType] = useState<"prs" | "issues">("prs")
  const [programAnalytics, setProgramAnalytics] =
    useState<ProgramAnalyticsResponse | null>(null)
  // Track the program for which we're currently loading data to prevent race conditions
  const loadingProgramRef = useRef<Program | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [dateFilter, setDateFilter] = useState<
    "all" | "year" | "month" | "date"
  >("all")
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

        // Try to load from cache first (unless refreshing)
        if (!showRefreshing) {
          const cachedData = getCachedAnalytics(program)
          if (cachedData) {
            console.log(`📊 Loading analytics from cache for ${program}`)
            setProgramAnalytics(cachedData)
            setLoading(false)

            // Start background refresh if cache is getting stale
            const cacheAge =
              Date.now() - (loadAnalyticsCache()[program]?.timestamp || 0)
            if (cacheAge > 7.5 * 60 * 1000) {
              // 7.5 minutes
              console.log(`🔄 Background refreshing analytics for ${program}`)
              fetchProgramAnalytics(token, program, false)
                .then((freshData) => {
                  saveAnalyticsCache(program, freshData)
                  if (loadingProgramRef.current === program) {
                    setProgramAnalytics(freshData)
                  }
                })
                .catch((err) => console.warn("Background refresh failed:", err))
            }
            return
          }
        }

        // Pass refresh flag to bypass cache when refreshing
        const programData = await fetchProgramAnalytics(
          token,
          program,
          showRefreshing
        )

        // Save to cache
        saveAnalyticsCache(program, programData)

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
            err.message.includes("401") ||
            err.message.includes("GitHub authentication failed") ||
            err.message.includes("reconnect your GitHub")
          ) {
            errorMessage =
              "Your GitHub authentication has expired. Please log out and log back in with GitHub to reconnect your account."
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
        dailyPRChange: 0,
        dailyMergedPRChange: 0,
        dailyIssueChange: 0,
        activeOrgsCount: 0,
        prDistribution: [],
        issueDistribution: [],
        orgBreakdown: [],
        activityByMonth: [],
        trends: {
          pr: [],
          mergedPr: [],
          issue: [],
          assignedIssue: [],
          activeOrg: [],
        },
      }
    }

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
    programAnalytics.issues.open.forEach((issue: ProgramIssue) => {
      uniqueIssueMap.set(issue.url, issue)
    })
    programAnalytics.issues.closed.forEach((issue: ProgramIssue) => {
      uniqueIssueMap.set(issue.url, issue)
    })
    programAnalytics.issues.assignedOpen.forEach((issue: ProgramIssue) => {
      uniqueIssueMap.set(issue.url, issue)
    })
    const uniqueTotalIssues = uniqueIssueMap.size

    // Calculate daily changes - compare today vs yesterday
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    // Helper to check if date is today
    const isToday = (dateString: string) => {
      const date = new Date(dateString)
      date.setHours(0, 0, 0, 0)
      return date.getTime() === today.getTime()
    }

    // Helper to check if date is yesterday
    const isYesterday = (dateString: string) => {
      const date = new Date(dateString)
      date.setHours(0, 0, 0, 0)
      return date.getTime() === yesterday.getTime()
    }

    // Count PRs created/updated today and yesterday
    const allPRsForDaily = [
      ...programAnalytics.pr.open,
      ...programAnalytics.pr.merged,
      ...programAnalytics.pr.closed,
    ]
    const prsToday = allPRsForDaily.filter(
      (pr) => isToday(pr.updatedAt) || isToday(pr.createdAt)
    ).length
    const prsYesterday = allPRsForDaily.filter(
      (pr) => isYesterday(pr.updatedAt) || isYesterday(pr.createdAt)
    ).length
    const dailyPRChange =
      prsYesterday > 0
        ? Math.round(((prsToday - prsYesterday) / prsYesterday) * 100)
        : prsToday > 0
          ? 100
          : 0

    // Count merged PRs today and yesterday
    const mergedPRsToday = programAnalytics.pr.merged.filter(
      (pr) => isToday(pr.updatedAt) || isToday(pr.createdAt)
    ).length
    const mergedPRsYesterday = programAnalytics.pr.merged.filter(
      (pr) => isYesterday(pr.updatedAt) || isYesterday(pr.createdAt)
    ).length
    const dailyMergedPRChange =
      mergedPRsYesterday > 0
        ? Math.round(
          ((mergedPRsToday - mergedPRsYesterday) / mergedPRsYesterday) * 100
        )
        : mergedPRsToday > 0
          ? 100
          : 0

    // Count issues today and yesterday
    const allIssuesForDaily = Array.from(uniqueIssueMap.values())
    const issuesToday = allIssuesForDaily.filter(
      (issue) => isToday(issue.updatedAt) || isToday(issue.createdAt)
    ).length
    const issuesYesterday = allIssuesForDaily.filter(
      (issue) => isYesterday(issue.updatedAt) || isYesterday(issue.createdAt)
    ).length
    const dailyIssueChange =
      issuesYesterday > 0
        ? Math.round(((issuesToday - issuesYesterday) / issuesYesterday) * 100)
        : issuesToday > 0
          ? 100
          : 0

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

    // Activity by month - track PRs and Issues separately
    const monthMap = new Map<string, { prs: number; issues: number }>()

    // Process PRs
    allPRs.forEach((pr) => {
      const date = new Date(pr.updatedAt)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
      if (!monthMap.has(monthKey)) {
        monthMap.set(monthKey, { prs: 0, issues: 0 })
      }
      monthMap.get(monthKey)!.prs++
    })

    // Process Issues
    allIssues.forEach((issue) => {
      const date = new Date(issue.updatedAt)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
      if (!monthMap.has(monthKey)) {
        monthMap.set(monthKey, { prs: 0, issues: 0 })
      }
      monthMap.get(monthKey)!.issues++
    })

    const activityByMonth = Array.from(monthMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0])) // Sort by YYYY-MM string chronologically
      .map(([month, data]) => ({
        month: new Date(month + "-01").toLocaleDateString("en-US", {
          month: "short",
        }),
        prs: data.prs,
        issues: data.issues,
        count: data.prs + data.issues,
        value: data.prs + data.issues,
      }))
      .slice(-12) // Last 12 months

    // Active Organizations (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const activeOrgsSet = new Set<string>()

    allPRs.forEach(pr => {
      if (new Date(pr.updatedAt) >= thirtyDaysAgo) {
        activeOrgsSet.add(pr.orgName)
      }
    })

    allIssues.forEach(issue => {
      if (new Date(issue.updatedAt) >= thirtyDaysAgo) {
        activeOrgsSet.add(issue.orgName)
      }
    })

    const activeOrgsCount = activeOrgsSet.size

    // Calculate daily trends for the last 14 days
    const daysToTrack = 14
    const dates = Array.from({ length: daysToTrack }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (daysToTrack - 1 - i))
      d.setHours(0, 0, 0, 0)
      return d
    })

    const getDailyCount = (items: { updatedAt: string }[]) => {
      return dates.map(date => {
        const count = items.filter(item => {
          const itemDate = new Date(item.updatedAt)
          itemDate.setHours(0, 0, 0, 0)
          return itemDate.getTime() === date.getTime()
        }).length
        return { value: count }
      })
    }

    const prTrend = getDailyCount(allPRs)
    const mergedPrTrend = getDailyCount(programAnalytics.pr.merged)
    const issueTrend = getDailyCount(allIssues)
    const assignedIssueTrend = getDailyCount(programAnalytics.issues.assignedOpen)

    const activeOrgTrend = dates.map(date => {
      const orgsOnDate = new Set<string>()

      allPRs.forEach(pr => {
        const prDate = new Date(pr.updatedAt)
        prDate.setHours(0, 0, 0, 0)
        if (prDate.getTime() === date.getTime()) {
          orgsOnDate.add(pr.orgName)
        }
      })

      allIssues.forEach(issue => {
        const issueDate = new Date(issue.updatedAt)
        issueDate.setHours(0, 0, 0, 0)
        if (issueDate.getTime() === date.getTime()) {
          orgsOnDate.add(issue.orgName)
        }
      })

      return { value: orgsOnDate.size }
    })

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
      dailyPRChange,
      dailyMergedPRChange,
      dailyIssueChange,
      activeOrgsCount,
      prDistribution,
      issueDistribution,
      orgBreakdown,
      activityByMonth,
      trends: {
        pr: prTrend,
        mergedPr: mergedPrTrend,
        issue: issueTrend,
        assignedIssue: assignedIssueTrend,
        activeOrg: activeOrgTrend
      }
    }
  }, [programAnalytics])

  const matchesDateFilter = useCallback(
    (dateString: string): boolean => {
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
    },
    [dateFilter, selectedYear, selectedMonth, selectedDate]
  )

  const filterPRs = useCallback(
    (prs: ProgramPR[], query: string): ProgramPR[] => {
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
    },
    [dateFilter, matchesDateFilter]
  )

  const filterIssues = useCallback(
    (issues: ProgramIssue[], query: string): ProgramIssue[] => {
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
        filtered = filtered.filter((issue) =>
          matchesDateFilter(issue.updatedAt)
        )
      }

      return filtered
    },
    [dateFilter, matchesDateFilter]
  )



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
      openIssues: filterIssues(programAnalytics.issues.open, searchQuery)
        .length,
      closedIssues: filterIssues(programAnalytics.issues.closed, searchQuery)
        .length,
      assignedIssues: filterIssues(
        programAnalytics.issues.assignedOpen,
        searchQuery
      ).length,
    }
  }, [programAnalytics, searchQuery, filterPRs, filterIssues])

  return (
    <div className="min-h-screen bg-black relative overflow-hidden selection:bg-cyan-500/30">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none fixed">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-cyan-500/10 blur-[120px] rounded-full opacity-50" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-500/5 blur-[100px] rounded-full opacity-30" />
      </div>

      {/* Content */}
      <div className="relative z-10 w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight mb-2">
              Analytics Dashboard
            </h1>
            <p className="text-zinc-400">
              Track your open source contributions and impact
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex p-1 bg-zinc-900/50 backdrop-blur-xl border border-zinc-800 rounded-xl">
              {(["GSoC", "LFX", "SoB", "ESoC"] as Program[]).map((program) => (
                <button
                  key={program}
                  onClick={() => router.push(`/dashboard/analytics?program=${program}`)}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-bold transition-all",
                    selectedProgram === program
                      ? "bg-cyan-500 text-black shadow-[0_0_20px_rgba(6,182,212,0.3)]"
                      : "text-zinc-400 hover:text-white hover:bg-white/5"
                  )}
                >
                  {program}
                </button>
              ))}
            </div>

            <button
              onClick={() => loadData(true)}
              disabled={loading || refreshing}
              className="p-2.5 bg-zinc-900/50 backdrop-blur-xl border border-zinc-800 rounded-xl hover:border-cyan-500/50 transition-colors group"
            >
              <RefreshCw className={cn(
                "w-5 h-5 text-zinc-400 group-hover:text-cyan-400 transition-colors",
                (loading || refreshing) && "animate-spin text-cyan-500"
              )} />
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          <StatsCard
            title="Total Pull Requests"
            value={stats.totalPRs.toLocaleString()}
            change={stats.dailyPRChange}
            data={stats.trends.pr}
            color={CHART_COLORS.prs}
            icon={GitPullRequest}
            loading={loading || refreshing}
          />
          <StatsCard
            title="Merged PRs"
            value={stats.mergedPRs.toLocaleString()}
            change={stats.dailyMergedPRChange}
            data={stats.trends.mergedPr}
            color="#22c55e"
            icon={CheckCircle2}
            loading={loading || refreshing}
          />
          <StatsCard
            title="Total Issues"
            value={(stats.totalOpenedIssues + stats.totalAssignedIssues).toLocaleString()}
            change={stats.dailyIssueChange}
            data={stats.trends.issue}
            color={CHART_COLORS.issues}
            icon={AlertCircle}
            loading={loading || refreshing}
          />
          <StatsCard
            title="Assigned Issues"
            value={stats.totalAssignedIssues.toLocaleString()}
            change={0}
            data={stats.trends.assignedIssue}
            color={COLORS.assigned}
            icon={UserPlus}
            loading={loading || refreshing}
          />
          <StatsCard
            title="Active Orgs (30d)"
            value={stats.activeOrgsCount.toLocaleString()}
            change={0}
            data={stats.trends.activeOrg}
            color="#f59e0b" // Amber for active orgs
            icon={Activity}
            loading={loading || refreshing}
          />
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Distribution Chart */}
          <div className="p-6 rounded-3xl border border-zinc-800 bg-black/40 backdrop-blur-xl flex flex-col h-[400px]">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {pieChartType === "prs" ? "PR Distribution" : "Issue Distribution"}
                </h3>
                <p className="text-sm text-zinc-400">
                  {pieChartType === "prs" ? "Breakdown by status" : "Breakdown by state"}
                </p>
              </div>
              <div className="flex bg-zinc-900/50 rounded-lg p-1 border border-zinc-800">
                <button
                  onClick={() => setPieChartType("prs")}
                  className={cn(
                    "px-3 py-1.5 text-xs font-medium rounded-md transition-all",
                    pieChartType === "prs"
                      ? "bg-zinc-800 text-white shadow-lg"
                      : "text-zinc-400 hover:text-white"
                  )}
                >
                  PRs
                </button>
                <button
                  onClick={() => setPieChartType("issues")}
                  className={cn(
                    "px-3 py-1.5 text-xs font-medium rounded-md transition-all",
                    pieChartType === "issues"
                      ? "bg-zinc-800 text-white shadow-lg"
                      : "text-zinc-400 hover:text-white"
                  )}
                >
                  Issues
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0">
              <DistributionPieChart
                title=""
                data={pieChartType === "prs" ? stats.prDistribution : stats.issueDistribution}
                totalLabel={pieChartType === "prs" ? "Total PRs" : "Total Issues"}
                totalCount={pieChartType === "prs" ? stats.totalPRs : stats.uniqueTotalIssues}
                emptyStateIcon={pieChartType === "prs" ? GitPullRequest : AlertCircle}
                emptyStateMessage="No data available"
                tooltipLabel={pieChartType === "prs" ? "PRs" : "Issues"}
                loading={loading || refreshing}
                hideHeader={true}
              />
            </div>
          </div>

          {/* Top Organizations */}
          <div className="p-6 rounded-3xl border border-zinc-800 bg-black/40 backdrop-blur-xl flex flex-col h-[400px]">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-bold text-white">Top Organizations</h3>
                <p className="text-sm text-zinc-400">Most active contributions</p>
              </div>
            </div>

            <div className="flex-1 min-h-0 w-full">
              {loading || refreshing ? (
                <div className="h-full flex items-center justify-center">
                  <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : stats.orgBreakdown.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-zinc-500">
                  <BarChart3 className="w-12 h-12 mb-2 opacity-20" />
                  <p>No organization data</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.orgBreakdown.slice(0, 6)}
                    layout="vertical"
                    margin={{ top: 0, right: 30, left: 40, bottom: 0 }}
                    barSize={20}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="rgba(255,255,255,0.05)" />
                    <XAxis type="number" hide />
                    <YAxis
                      dataKey="name"
                      type="category"
                      tick={{ fill: "#a1a1aa", fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                      width={100}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(255,255,255,0.05)" }}
                      content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null
                        const data = payload[0].payload
                        return (
                          <div className="bg-black/90 border border-zinc-800 p-3 rounded-xl backdrop-blur-xl shadow-xl">
                            <p className="font-bold text-white mb-1">{data.fullName}</p>
                            <div className="space-y-1 text-xs">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-cyan-500" />
                                <span className="text-zinc-400">PRs:</span>
                                <span className="text-white font-medium">{data.prs}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-purple-500" />
                                <span className="text-zinc-400">Issues:</span>
                                <span className="text-white font-medium">{data.issues}</span>
                              </div>
                            </div>
                          </div>
                        )
                      }}
                    />
                    <Bar dataKey="prs" stackId="a" fill={CHART_COLORS.prs} radius={[0, 4, 4, 0]} />
                    <Bar dataKey="issues" stackId="a" fill={CHART_COLORS.issues} radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* Activity Overview */}
        <div className="p-6 rounded-3xl border border-zinc-800 bg-black/40 backdrop-blur-xl h-[400px] flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-white">Activity Overview</h3>
              <p className="text-sm text-zinc-400">Contributions over time</p>
            </div>
            <div className="flex bg-zinc-900/50 rounded-lg p-1 border border-zinc-800">
              <button
                onClick={() => setActivityChartType("area")}
                className={cn(
                  "px-3 py-1.5 text-xs font-medium rounded-md transition-all",
                  activityChartType === "area"
                    ? "bg-zinc-800 text-white shadow-lg"
                    : "text-zinc-400 hover:text-white"
                )}
              >
                Area
              </button>
              <button
                onClick={() => setActivityChartType("bar")}
                className={cn(
                  "px-3 py-1.5 text-xs font-medium rounded-md transition-all",
                  activityChartType === "bar"
                    ? "bg-zinc-800 text-white shadow-lg"
                    : "text-zinc-400 hover:text-white"
                )}
              >
                Bar
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 w-full">
            {loading || refreshing ? (
              <div className="h-full flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : stats.activityByMonth.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-zinc-500">
                <Activity className="w-12 h-12 mb-2 opacity-20" />
                <p>No activity data</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                {activityChartType === "area" ? (
                  <AreaChart data={stats.activityByMonth}>
                    <defs>
                      <linearGradient id="colorPrs" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={CHART_COLORS.prs} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={CHART_COLORS.prs} stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorIssues" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={CHART_COLORS.issues} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={CHART_COLORS.issues} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                    <XAxis
                      dataKey="month"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#a1a1aa", fontSize: 12 }}
                      dy={10}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#a1a1aa", fontSize: 12 }}
                    />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null
                        return (
                          <div className="bg-black/90 border border-zinc-800 p-3 rounded-xl backdrop-blur-xl shadow-xl">
                            <p className="font-bold text-white mb-2">{label}</p>
                            <div className="space-y-1 text-xs">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-purple-500" />
                                <span className="text-zinc-400">PRs:</span>
                                <span className="text-white font-medium">{payload[0].value}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-cyan-500" />
                                <span className="text-zinc-400">Issues:</span>
                                <span className="text-white font-medium">{payload[1].value}</span>
                              </div>
                            </div>
                          </div>
                        )
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="prs"
                      stroke={CHART_COLORS.prs}
                      fillOpacity={1}
                      fill="url(#colorPrs)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="issues"
                      stroke={CHART_COLORS.issues}
                      fillOpacity={1}
                      fill="url(#colorIssues)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                ) : (
                  <BarChart data={stats.activityByMonth} barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                    <XAxis
                      dataKey="month"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#a1a1aa", fontSize: 12 }}
                      dy={10}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#a1a1aa", fontSize: 12 }}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(255,255,255,0.05)" }}
                      content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null
                        return (
                          <div className="bg-black/90 border border-zinc-800 p-3 rounded-xl backdrop-blur-xl shadow-xl">
                            <p className="font-bold text-white mb-2">{label}</p>
                            <div className="space-y-1 text-xs">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-purple-500" />
                                <span className="text-zinc-400">PRs:</span>
                                <span className="text-white font-medium">{payload[0].value}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-cyan-500" />
                                <span className="text-zinc-400">Issues:</span>
                                <span className="text-white font-medium">{payload[1].value}</span>
                              </div>
                            </div>
                          </div>
                        )
                      }}
                    />
                    <Bar dataKey="prs" fill={CHART_COLORS.prs} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="issues" fill={CHART_COLORS.issues} radius={[4, 4, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Main Tabs & Filters */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-zinc-800 pb-1 mt-8">
          <div className="flex gap-6">
            <button
              onClick={() => setActiveMainTab("prs")}
              className={cn(
                "pb-3 font-medium text-sm transition-all relative",
                activeMainTab === "prs" ? "text-white" : "text-zinc-500 hover:text-zinc-300"
              )}
            >
              Pull Requests ({stats.totalPRs})
              {activeMainTab === "prs" && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute bottom-[-1px] left-0 w-full h-[2px] bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                />
              )}
            </button>
            <button
              onClick={() => setActiveMainTab("issues")}
              className={cn(
                "pb-3 font-medium text-sm transition-all relative",
                activeMainTab === "issues" ? "text-white" : "text-zinc-500 hover:text-zinc-300"
              )}
            >
              Issues ({stats.uniqueTotalIssues})
              {activeMainTab === "issues" && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute bottom-[-1px] left-0 w-full h-[2px] bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                />
              )}
            </button>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            {/* Date Filter */}
            <div className="relative z-20">
              <div
                className={cn(
                  "absolute right-0 top-0 transition-all duration-300 ease-in-out origin-top-right",
                  isDateFilterOpen ? "scale-100 opacity-100" : "scale-95 opacity-0 pointer-events-none"
                )}
              >
                <div className="absolute right-0 top-12 w-72 bg-black/90 border border-zinc-800 rounded-xl shadow-2xl p-4 backdrop-blur-xl z-50">
                  <h4 className="text-white/90 font-medium mb-3 text-sm">Filter by Date</h4>
                  <div className="space-y-3">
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
                      className="w-full bg-zinc-900/50 text-sm text-white border border-zinc-800 rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500/50 transition-all"
                    >
                      <option value="all" className="bg-black">All Time</option>
                      <option value="year" className="bg-black">By Year</option>
                      <option value="month" className="bg-black">By Month</option>
                      <option value="date" className="bg-black">By Date</option>
                    </select>

                    {dateFilter === "year" && (
                      <input
                        type="number"
                        placeholder="YYYY"
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(e.target.value)}
                        min="2000"
                        max={new Date().getFullYear()}
                        className="w-full bg-zinc-900/50 text-sm text-white border border-zinc-800 rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500/50 transition-all"
                      />
                    )}

                    {dateFilter === "month" && (
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="YYYY"
                          value={selectedYear}
                          onChange={(e) => setSelectedYear(e.target.value)}
                          min="2000"
                          max={new Date().getFullYear()}
                          className="w-20 bg-zinc-900/50 text-sm text-white border border-zinc-800 rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500/50 transition-all"
                        />
                        <select
                          value={selectedMonth}
                          onChange={(e) => setSelectedMonth(e.target.value)}
                          className="flex-1 bg-zinc-900/50 text-sm text-white border border-zinc-800 rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500/50 transition-all"
                        >
                          <option value="" className="bg-black">Month</option>
                          {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
                            <option key={month} value={month.toString().padStart(2, "0")} className="bg-black">
                              {new Date(2000, month - 1).toLocaleString("default", { month: "long" })}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {dateFilter === "date" && (
                      <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="w-full bg-zinc-900/50 text-sm text-white border border-zinc-800 rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500/50 transition-all"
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
                        className="w-full py-2 text-xs font-medium text-zinc-400 hover:text-white bg-zinc-900/50 hover:bg-zinc-800 rounded-lg transition-all"
                      >
                        Clear Filters
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <button
                onClick={() => setIsDateFilterOpen(!isDateFilterOpen)}
                className={cn(
                  "p-2.5 rounded-xl transition-all border",
                  isDateFilterOpen || dateFilter !== "all"
                    ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20"
                    : "bg-zinc-900/50 text-zinc-400 hover:text-white border-zinc-800 hover:border-zinc-700"
                )}
              >
                <Calendar className="w-4 h-4" />
              </button>
            </div>

            {/* Search Bar */}
            <div className={cn("relative transition-all duration-300", isSearchOpen ? "w-full sm:w-64" : "w-10")}>
              <div className={cn("absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none", !isSearchOpen && "hidden")}>
                <Search className="w-4 h-4 text-zinc-500" />
              </div>
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={cn(
                  "w-full bg-zinc-900/50 border border-zinc-800 rounded-xl py-2.5 pl-10 pr-10 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-cyan-500/30 focus:bg-zinc-900 transition-all",
                  isSearchOpen ? "opacity-100 px-10" : "opacity-0 px-0 w-0 pointer-events-none"
                )}
              />
              <button
                onClick={() => {
                  if (isSearchOpen && searchQuery) {
                    setSearchQuery("")
                  } else {
                    setIsSearchOpen(!isSearchOpen)
                  }
                }}
                className={cn(
                  "absolute right-0 top-0 bottom-0 p-2.5 rounded-xl transition-all flex items-center justify-center",
                  !isSearchOpen
                    ? "bg-zinc-900/50 text-zinc-400 hover:text-white border border-zinc-800 hover:border-zinc-700 w-10"
                    : "text-zinc-400 hover:text-white w-10"
                )}
              >
                {isSearchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="bg-black/40 backdrop-blur-xl border border-zinc-800 rounded-3xl p-6 min-h-[200px]">
          {programAnalytics ? (
            <>
              {activeMainTab === "prs" && (
                <>
                  <div className="mb-6">
                    <div className="flex gap-2 p-1 bg-zinc-900/50 rounded-xl inline-flex border border-zinc-800">
                      {(["open", "merged", "closed"] as const).map((tab) => (
                        <button
                          key={tab}
                          onClick={() => setActivePRTab(tab)}
                          className={cn(
                            "px-4 py-1.5 text-xs font-medium rounded-lg transition-all capitalize",
                            activePRTab === tab
                              ? "bg-zinc-800 text-white shadow-lg"
                              : "text-zinc-400 hover:text-white hover:bg-white/5"
                          )}
                        >
                          {tab} ({tab === "open" ? filteredCounts.openPRs : tab === "merged" ? filteredCounts.mergedPRs : filteredCounts.closedPRs})
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4">
                    {filterPRs(
                      activePRTab === "open" ? programAnalytics.pr.open :
                        activePRTab === "merged" ? programAnalytics.pr.merged :
                          programAnalytics.pr.closed,
                      searchQuery
                    ).length === 0 ? (
                      <div className="text-center py-16 text-zinc-500">
                        <GitPullRequest className="w-12 h-12 mx-auto mb-3 opacity-20" />
                        <p>No pull requests found</p>
                      </div>
                    ) : (
                      filterPRs(
                        activePRTab === "open" ? programAnalytics.pr.open :
                          activePRTab === "merged" ? programAnalytics.pr.merged :
                            programAnalytics.pr.closed,
                        searchQuery
                      ).map((pr) => (
                        <div
                          key={pr.id}
                          className="group bg-zinc-900/30 border border-zinc-800/50 rounded-xl p-4 hover:border-cyan-500/30 hover:bg-zinc-900/50 transition-all duration-300"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <a
                                  href={pr.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-white font-semibold hover:text-cyan-400 transition-colors truncate block text-lg"
                                >
                                  {pr.title}
                                </a>
                                <a
                                  href={pr.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-zinc-500 hover:text-white transition-colors"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-zinc-500">
                                <span className="flex items-center gap-1.5">
                                  <div className="w-5 h-5 rounded-full bg-white/5 flex items-center justify-center text-[10px] font-bold text-zinc-400">#</div>
                                  {pr.number}
                                </span>
                                <span className="flex items-center gap-1.5">
                                  <div className="w-5 h-5 rounded-full bg-white/5 flex items-center justify-center">
                                    <Clock className="w-3 h-3 text-zinc-400" />
                                  </div>
                                  {getTimeAgo(pr.updatedAt)}
                                </span>
                                <span className="flex items-center gap-1.5 truncate max-w-[200px]">
                                  <div className="w-5 h-5 rounded-full bg-white/5 flex items-center justify-center text-[10px] font-bold text-zinc-400">R</div>
                                  {pr.repoName}
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <span className={cn(
                                "px-3 py-1 rounded-full text-xs font-semibold border",
                                activePRTab === "open" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                                  activePRTab === "merged" ? "bg-purple-500/10 text-purple-400 border-purple-500/20" :
                                    "bg-red-500/10 text-red-400 border-red-500/20"
                              )}>
                                {activePRTab === "open" ? "Open" : activePRTab === "merged" ? "Merged" : "Closed"}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}

              {activeMainTab === "issues" && (
                <>
                  <div className="mb-6">
                    <div className="flex gap-2 p-1 bg-zinc-900/50 rounded-xl inline-flex border border-zinc-800">
                      {(["open", "assigned", "closed"] as const).map((tab) => (
                        <button
                          key={tab}
                          onClick={() => setActiveIssueTab(tab)}
                          className={cn(
                            "px-4 py-1.5 text-xs font-medium rounded-lg transition-all capitalize",
                            activeIssueTab === tab
                              ? "bg-zinc-800 text-white shadow-lg"
                              : "text-zinc-400 hover:text-white hover:bg-white/5"
                          )}
                        >
                          {tab} ({tab === "open" ? filteredCounts.openIssues : tab === "assigned" ? filteredCounts.assignedIssues : filteredCounts.closedIssues})
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4">
                    {filterIssues(
                      activeIssueTab === "open" ? programAnalytics.issues.open :
                        activeIssueTab === "assigned" ? programAnalytics.issues.assignedOpen :
                          programAnalytics.issues.closed,
                      searchQuery
                    ).length === 0 ? (
                      <div className="text-center py-16 text-zinc-500">
                        <AlertCircle className="w-12 h-12 mx-auto mb-3 opacity-20" />
                        <p>No issues found</p>
                      </div>
                    ) : (
                      filterIssues(
                        activeIssueTab === "open" ? programAnalytics.issues.open :
                          activeIssueTab === "assigned" ? programAnalytics.issues.assignedOpen :
                            programAnalytics.issues.closed,
                        searchQuery
                      ).map((issue) => (
                        <div
                          key={issue.id}
                          className="group bg-zinc-900/30 border border-zinc-800/50 rounded-xl p-4 hover:border-cyan-500/30 hover:bg-zinc-900/50 transition-all duration-300"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <a
                                  href={issue.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-white font-semibold hover:text-cyan-400 transition-colors truncate block text-lg"
                                >
                                  {issue.title}
                                </a>
                                <a
                                  href={issue.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-zinc-500 hover:text-white transition-colors"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-zinc-500">
                                <span className="flex items-center gap-1.5">
                                  <div className="w-5 h-5 rounded-full bg-white/5 flex items-center justify-center text-[10px] font-bold text-zinc-400">#</div>
                                  {issue.number}
                                </span>
                                <span className="flex items-center gap-1.5">
                                  <div className="w-5 h-5 rounded-full bg-white/5 flex items-center justify-center">
                                    <Clock className="w-3 h-3 text-zinc-400" />
                                  </div>
                                  {getTimeAgo(issue.updatedAt)}
                                </span>
                                <span className="flex items-center gap-1.5 truncate max-w-[200px]">
                                  <div className="w-5 h-5 rounded-full bg-white/5 flex items-center justify-center text-[10px] font-bold text-zinc-400">R</div>
                                  {issue.repoName}
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <span className={cn(
                                "px-3 py-1 rounded-full text-xs font-semibold border",
                                activeIssueTab === "closed"
                                  ? "bg-red-500/10 text-red-400 border-red-500/20"
                                  : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                              )}>
                                {activeIssueTab === "closed" ? "Closed" : "Open"}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              {loading ? (
                <>
                  <div className="w-12 h-12 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mb-4" />
                  <p className="text-zinc-400">Loading analytics data...</p>
                </>
              ) : error ? (
                <>
                  <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-4">
                    <AlertCircle className="w-8 h-8 text-red-400" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">Failed to load data</h3>
                  <p className="text-zinc-400 max-w-md mx-auto mb-6">{error}</p>
                  <button
                    onClick={() => loadData(true)}
                    className="px-6 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-xl text-white transition-all"
                  >
                    Try Again
                  </button>
                </>
              ) : (
                <>
                  <div className="w-20 h-20 bg-gradient-to-br from-cyan-500/20 to-purple-500/20 rounded-2xl flex items-center justify-center mb-6">
                    <BarChart3 className="w-10 h-10 text-white/80" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2">Ready to Analyze</h3>
                  <p className="text-zinc-400 max-w-md mx-auto">
                    Select a program above to view detailed analytics and track your open source contributions.
                  </p>
                </>
              )}
            </div>
          )}
        </div>


      </div>
    </div>
  )
}
