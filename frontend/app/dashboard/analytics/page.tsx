"use client"

import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import Link from "next/link"
import { useSearchParams, useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  GitPullRequest,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Activity,
  BarChart3,
  Search,
  UserPlus,
  ExternalLink,
  Clock,
  Info,
  Github,
} from "lucide-react"
import { CompassLoader } from "@/components/ui/compass-loader"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import {
  fetchProgramAnalytics,
  type ProgramPR,
  type ProgramIssue,
  type ProgramAnalyticsResponse,
} from "@/lib/api"
import { signInWithOAuth } from "@/lib/supabaseAuth"
import {
  getCachedAnalytics,
  saveAnalyticsCache,
  loadAnalyticsCache,
} from "@/lib/analyticsPrefetch"
import { useAuth } from "@/contexts/AuthContext"
import { DistributionPieChart } from "@/components/DistributionPieChart"
import { StatsCard } from "@/components/dashboard/StatsCard"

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

import { hasFeatureAccess } from "@/lib/featureAccess"
import { FeatureLocked } from "@/components/shared/FeatureLocked"

export default function AnalyticsPage() {
  const { token, user, loading: authLoading } = useAuth()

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

  const [pieChartType, setPieChartType] = useState<"prs" | "issues">("prs")
  const [programAnalytics, setProgramAnalytics] =
    useState<ProgramAnalyticsResponse | null>(null)
  // Track the program for which we're currently loading data to prevent race conditions
  const loadingProgramRef = useRef<Program | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [rateLimitResetTime, setRateLimitResetTime] = useState<Date | null>(
    null
  )

  const [searchQuery, setSearchQuery] = useState("")
  const [isSearchOpen, setIsSearchOpen] = useState(false)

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
        setRateLimitResetTime(null)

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

            // Try to extract reset time
            const match = err.message.match(/Reset time: (.*?)\./)
            if (match && match[1]) {
              setRateLimitResetTime(new Date(match[1]))
            } else {
              // Default to 1 hour if not specified but rate limit hit
              setRateLimitResetTime(new Date(Date.now() + 60 * 60 * 1000))
            }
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
    if (!token) return

    const programParam = searchParams.get("program")?.toLowerCase()
    let programFromUrl: Program = "GSoC"
    if (programParam === "gsoc") programFromUrl = "GSoC"
    else if (programParam === "lfx") programFromUrl = "LFX"
    else if (programParam === "sob") programFromUrl = "SoB"
    else if (programParam === "esoc") programFromUrl = "ESoC"

    // Case 1: URL mismatch -> Update State & Fetch
    if (programFromUrl !== selectedProgram) {
      setProgramAnalytics(null)
      setSelectedProgram(programFromUrl)
      loadData(false, programFromUrl)
    }
    // Case 2: URL matched but no data loaded yet (syncs with initial loading state)
    // This handles the "token loaded late" or "initial mount" case
    else if (!programAnalytics && !error) {
      loadData(false, selectedProgram)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, token, selectedProgram]) // Re-run when these change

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
        prDistribution: [],
        issueDistribution: [],
        orgBreakdown: [],
        activityByMonth: [],
        activeOrgs30d: 0,
        activeOrgsChange: 0,
        assignedIssuesChange: 0,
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

    // Activity by month - Calculate last 12 months (Yearly)
    const activityByMonth = []
    const todayDate = new Date()
    for (let i = 11; i >= 0; i--) {
      const d = new Date(todayDate.getFullYear(), todayDate.getMonth() - i, 1)
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
      const monthLabel = d.toLocaleDateString("en-US", { month: "short" })

      const prsCount = monthMap.get(monthKey)?.prs || 0
      const issuesCount = monthMap.get(monthKey)?.issues || 0

      activityByMonth.push({
        month: monthLabel,
        prs: prsCount,
        issues: issuesCount,
        count: prsCount + issuesCount,
        value: prsCount + issuesCount, // For the main area
      })
    }

    // Assigned Issues Change
    const assignedIssuesToday = programAnalytics.issues.assignedOpen.filter(
      (issue) => isToday(issue.updatedAt) || isToday(issue.createdAt)
    ).length
    const assignedIssuesYesterday = programAnalytics.issues.assignedOpen.filter(
      (issue) => isYesterday(issue.updatedAt) || isYesterday(issue.createdAt)
    ).length
    const assignedIssuesChange =
      assignedIssuesYesterday > 0
        ? Math.round(
            ((assignedIssuesToday - assignedIssuesYesterday) /
              assignedIssuesYesterday) *
              100
          )
        : assignedIssuesToday > 0
          ? 100
          : 0

    // Active Orgs (30d)
    const thirtyDaysAgo = new Date(today)
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const activeOrgsSet = new Set<string>()
    // Check PRs
    allPRs.forEach((pr) => {
      if (new Date(pr.updatedAt) >= thirtyDaysAgo) {
        activeOrgsSet.add(pr.orgName)
      }
    })
    // Check Issues
    allIssues.forEach((issue) => {
      if (new Date(issue.updatedAt) >= thirtyDaysAgo) {
        activeOrgsSet.add(issue.orgName)
      }
    })
    const activeOrgs30d = activeOrgsSet.size
    const activeOrgsChange = 0 // Placeholder for now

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
      prDistribution,
      issueDistribution,
      orgBreakdown,
      activeOrgs30d,
      activeOrgsChange,
      assignedIssuesChange,
    }
  }, [programAnalytics])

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

      return filtered
    },
    []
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

      return filtered
    },
    []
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

  const renderProgramPRs = (
    prs: ProgramPR[],
    category: "open" | "merged" | "closed"
  ) => {
    const filteredPRs = filterPRs(prs, searchQuery)

    if (loading && prs.length === 0) {
      return (
        <div className="text-center py-12">
          <div
            className="inline-block animate-spin rounded-full h-8 w-8 border-b-2"
            style={{ borderColor: CHART_COLORS.prs }}
          ></div>
          <p className="mt-4 text-white/50 font-medium">
            Loading pull requests...
          </p>
        </div>
      )
    }

    if (filteredPRs.length === 0) {
      return (
        <div className="text-center py-16">
          <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
            <GitPullRequest className="w-8 h-8 text-white/30" />
          </div>
          <p className="text-white/50 font-medium">No pull requests found</p>
        </div>
      )
    }

    return (
      <div className="grid gap-4">
        {filteredPRs.map((pr) => (
          <div
            key={pr.url}
            className="group bg-[#0b0e0f] border border-white/5 rounded-xl p-4 transition-all duration-300 hover:-translate-y-0.5"
            style={{
              borderColor: "rgba(255,255,255,0.05)",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = `${CHART_COLORS.prs}4D`
              e.currentTarget.style.boxShadow = `0 0 20px ${CHART_COLORS.prs}1A`
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "rgba(255,255,255,0.05)"
              e.currentTarget.style.boxShadow = "none"
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <a
                    href={pr.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white font-semibold transition-colors truncate block text-lg hover:opacity-80"
                    style={{ color: "white" }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = CHART_COLORS.prs
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = "white"
                    }}
                  >
                    {pr.title}
                  </a>
                  <a
                    href={pr.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/30 hover:text-white transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/50">
                  <span className="flex items-center gap-1.5">
                    <div className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-[10px] font-bold text-white/70">
                      #
                    </div>
                    {pr.number}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <div className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center">
                      <Clock className="w-3 h-3 text-white/70" />
                    </div>
                    {getTimeAgo(pr.updatedAt)}
                  </span>
                  <span className="flex items-center gap-1.5 truncate max-w-[200px]">
                    <div className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-[10px] font-bold text-white/70">
                      R
                    </div>
                    {pr.repoName}
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                    category === "open"
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                      : category === "merged"
                        ? "bg-violet-500/10 text-violet-400 border-violet-500/20"
                        : "bg-red-600/10 text-red-500 border-red-600/20"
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
          <div
            className="inline-block animate-spin rounded-full h-8 w-8 border-b-2"
            style={{ borderColor: CHART_COLORS.prs }}
          ></div>
          <p className="mt-4 text-white/50 font-medium">Loading issues...</p>
        </div>
      )
    }

    if (filteredIssues.length === 0) {
      return (
        <div className="text-center py-16">
          <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-white/30" />
          </div>
          <p className="text-white/50 font-medium">No issues found</p>
        </div>
      )
    }

    return (
      <div className="grid gap-4">
        {filteredIssues.map((issue) => (
          <div
            key={issue.url}
            className="group bg-[#0b0e0f] border border-white/5 rounded-xl p-4 hover:border-[#26efff]/30 transition-all duration-300 hover:shadow-[0_0_20px_rgba(38,239,255,0.1)] hover:-translate-y-0.5"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <a
                    href={issue.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white font-semibold hover:text-[#26efff] transition-colors truncate block text-lg"
                  >
                    {issue.title}
                  </a>
                  <a
                    href={issue.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/30 hover:text-white transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/50">
                  <span className="flex items-center gap-1.5">
                    <div className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-[10px] font-bold text-white/70">
                      #
                    </div>
                    {issue.number}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <div className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center">
                      <Clock className="w-3 h-3 text-white/70" />
                    </div>
                    {getTimeAgo(issue.updatedAt)}
                  </span>
                  <span className="flex items-center gap-1.5 truncate max-w-[200px]">
                    <div className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-[10px] font-bold text-white/70">
                      R
                    </div>
                    {issue.repoName}
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                    category === "closed"
                      ? "bg-red-500/10 text-red-400 border-red-500/20"
                      : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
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

  if (!authLoading && !hasFeatureAccess(user, "analytics")) {
    return (
      <div className="pt-20 px-6">
        <FeatureLocked featureName="Analytics" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black relative overflow-hidden font-sans selection:bg-cyan-500/30">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none fixed">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-cyan-500/10 blur-[120px] rounded-full opacity-50" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-500/5 blur-[100px] rounded-full opacity-30" />
      </div>

      <div className="relative z-10 w-full max-w-none px-4 sm:px-6 lg:px-8 py-6">
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative mb-6"
        >
          <div className="w-full bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-2 flex flex-col lg:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 px-2">
              <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/5">
                <BarChart3 className="w-5 h-5 text-cyan-500" />
              </div>
              <p className="text-zinc-400 text-sm font-medium">
                Track your open source contributions and impact across programs.
              </p>
            </div>

            <div className="flex items-center gap-3 w-full lg:w-auto overflow-x-auto pb-1 lg:pb-0 scrollbar-hide">
              {/* Program Selector */}
              <div className="flex p-1 bg-white/5 border border-white/5 rounded-xl">
                {(["GSoC", "LFX", "SoB", "ESoC"] as Program[]).map((prog) => (
                  <button
                    key={prog}
                    onClick={() => {
                      const params = new URLSearchParams(
                        searchParams.toString()
                      )
                      params.set("program", prog)
                      router.push(`?${params.toString()}`)
                    }}
                    className={`
                      px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-300
                      ${
                        selectedProgram === prog
                          ? "bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg shadow-cyan-500/20"
                          : "text-zinc-400 hover:text-white hover:bg-white/5"
                      }
                    `}
                  >
                    {prog}
                  </button>
                ))}
              </div>

              {/* Refresh Button */}
              <button
                onClick={() => loadData(true)}
                disabled={loading || refreshing}
                className="p-2 bg-white/5 border border-white/5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
                />
              </button>
            </div>
          </div>
        </motion.div>

        {/* Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32">
            <CompassLoader size={80} />
            <p className="text-zinc-500 font-medium animate-pulse">
              Analyzing contributor data...
            </p>
          </div>
        ) : error && rateLimitResetTime ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 bg-amber-500/10 rounded-full flex items-center justify-center mb-6">
              <Clock className="w-10 h-10 text-amber-500" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">
              GitHub API Rate Limit Exceeded
            </h2>
            <p className="text-zinc-400 mb-2">
              You have made too many requests recently.
            </p>
            <p className="text-amber-400 font-mono text-lg mb-8">
              Resets at{" "}
              {rateLimitResetTime.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
            <Button
              onClick={() => loadData(true)}
              className="bg-white text-black hover:bg-zinc-200"
              disabled={new Date() < rateLimitResetTime}
            >
              Try Again
            </Button>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mb-6">
              <AlertCircle className="w-10 h-10 text-red-500" />
            </div>
            <h2 className="2xl font-bold text-white mb-2">
              Unable to load analytics
            </h2>
            <p className="text-zinc-400 mb-8 max-w-md">{error}</p>
            {error &&
            (error.includes("connect") ||
              error.includes("authentication") ||
              error.includes("expired") ||
              error.includes("not found")) ? (
              <Button
                onClick={async () => {
                  try {
                    localStorage.setItem(
                      "auth_redirect",
                      "/dashboard/analytics"
                    )
                    await signInWithOAuth("github", false)
                  } catch (err) {
                    console.error("GitHub reauth error:", err)
                    toast.error("Failed to start GitHub authentication")
                  }
                }}
                className="bg-[#24292F] text-white hover:bg-[#24292F]/90 gap-2"
              >
                <Github className="w-4 h-4" />
                Connect with GitHub
              </Button>
            ) : (
              <Button
                onClick={() => loadData(true)}
                className="bg-white text-black hover:bg-zinc-200"
              >
                Try Again
              </Button>
            )}
          </div>
        ) : !programAnalytics ? (
          <div className="flex flex-col items-center justify-center py-32 text-center text-zinc-500">
            <p>Select a program to view analytics</p>
          </div>
        ) : (
          <motion.div
            variants={{
              hidden: { opacity: 0 },
              show: {
                opacity: 1,
                transition: {
                  staggerChildren: 0.1,
                  delayChildren: 0.2,
                },
              },
            }}
            initial="hidden"
            animate="show"
            className="space-y-6 lg:space-y-8"
          >
            {/* Stats Cards Row */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 flex items-start gap-3"
            >
              <Info className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
              <p className="text-sm text-blue-200">
                Don&apos;t see your contributions? We track activity using
                GitHub/GitLab URLs. If an organization is missing from your
                stats, please find it on the{" "}
                <Link
                  href="/dashboard/organizations"
                  className="text-white font-medium hover:underline decoration-blue-400 underline-offset-2"
                >
                  Organizations page
                </Link>{" "}
                and use &quot;Suggest an edit&quot; to add their GitHub/GitLab
                link.
              </p>
            </motion.div>

            <motion.div
              variants={{
                hidden: { opacity: 0, y: 20 },
                show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 lg:gap-6"
            >
              <StatsCard
                title="Total Pull Requests"
                value={stats.totalPRs.toString()}
                change={stats.dailyPRChange}
                data={[
                  { value: 10 },
                  { value: 15 },
                  { value: 12 },
                  { value: 20 },
                  { value: 25 },
                  { value: stats.totalPRs },
                ]}
                color={CHART_COLORS.prs}
                icon={GitPullRequest}
                loading={loading}
              />
              <StatsCard
                title="Merged PRs"
                value={stats.mergedPRs.toString()}
                change={stats.dailyMergedPRChange}
                data={[
                  { value: 2 },
                  { value: 5 },
                  { value: 8 },
                  { value: 12 },
                  { value: stats.mergedPRs },
                ]}
                color="#22c55e"
                icon={CheckCircle2}
                loading={loading}
              />
              <StatsCard
                title="Total Issues"
                value={stats.uniqueTotalIssues.toString()}
                change={stats.dailyIssueChange}
                data={[
                  { value: 5 },
                  { value: 10 },
                  { value: 8 },
                  { value: 15 },
                  { value: stats.uniqueTotalIssues },
                ]}
                color={CHART_COLORS.issues}
                icon={AlertCircle}
                loading={loading}
              />
              <StatsCard
                title="Assigned Issues"
                value={stats.totalAssignedIssues.toString()}
                change={stats.assignedIssuesChange}
                data={[
                  { value: 3 },
                  { value: 6 },
                  { value: 4 },
                  { value: 8 },
                  { value: stats.totalAssignedIssues },
                ]}
                color="#e11d48" // Rose-600 logic
                icon={UserPlus}
                loading={loading}
              />
              <StatsCard
                title="Active Orgs (30d)"
                value={stats.activeOrgs30d.toString()}
                change={stats.activeOrgsChange}
                data={[
                  { value: 1 },
                  { value: 3 },
                  { value: 2 },
                  { value: 4 },
                  { value: stats.activeOrgs30d },
                ]}
                color="#f59e0b" // Amber-500 logic
                icon={Activity}
                loading={loading}
              />
            </motion.div>

            {/* Charts Row */}
            <motion.div
              variants={{
                hidden: { opacity: 0, y: 20 },
                show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
              }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8"
            >
              {/* Distribution Chart */}
              <motion.div
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
                }}
                className="bg-zinc-900/40 backdrop-blur-xl border border-white/10 rounded-3xl p-6 md:p-8 lg:col-span-1"
              >
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-1">
                      Distribution
                    </h3>
                    <p className="text-sm text-zinc-400">Breakdown by status</p>
                  </div>
                  <div className="flex p-1 bg-white/5 rounded-lg">
                    <button
                      onClick={() => setPieChartType("prs")}
                      className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                        pieChartType === "prs"
                          ? "bg-purple-500 text-white"
                          : "text-zinc-500 hover:text-white"
                      }`}
                    >
                      PRs
                    </button>
                    <button
                      onClick={() => setPieChartType("issues")}
                      className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                        pieChartType === "issues"
                          ? "bg-cyan-500 text-white"
                          : "text-zinc-500 hover:text-white"
                      }`}
                    >
                      Issues
                    </button>
                  </div>
                </div>
                <div className="h-[300px] lg:h-[350px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <DistributionPieChart
                      title=""
                      totalLabel={
                        pieChartType === "prs" ? "Total PRs" : "Total Issues"
                      }
                      totalCount={
                        pieChartType === "prs"
                          ? stats.totalPRs
                          : stats.uniqueTotalIssues
                      }
                      emptyStateIcon={
                        pieChartType === "prs" ? GitPullRequest : AlertCircle
                      }
                      tooltipLabel={pieChartType === "prs" ? "PRs" : "Issues"}
                      hideHeader={true}
                      emptyStateMessage=""
                      data={
                        pieChartType === "prs"
                          ? [
                              {
                                name: "Merged",
                                value: stats.mergedPRs,
                                color: COLORS.merged,
                              },
                              {
                                name: "Open",
                                value: stats.openPRs,
                                color: COLORS.open,
                              },
                              {
                                name: "Closed",
                                value: stats.closedPRs,
                                color: COLORS.closed,
                              },
                            ]
                          : [
                              {
                                name: "Open",
                                value: stats.openOpenedIssues,
                                color: COLORS.open,
                              },
                              {
                                name: "Assigned",
                                value: stats.totalAssignedIssues,
                                color: COLORS.assigned,
                              },
                              {
                                name: "Closed",
                                value: stats.closedIssues,
                                color: COLORS.closed,
                              },
                            ]
                      }
                    />
                  </ResponsiveContainer>
                </div>
              </motion.div>

              {/* Organization Chart */}
              <motion.div
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
                }}
                className="bg-zinc-900/40 backdrop-blur-xl border border-white/10 rounded-3xl p-6 md:p-8 lg:col-span-2"
              >
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-1">
                      Top Organizations
                    </h3>
                    <p className="text-sm text-zinc-400">
                      Where you contributed most
                    </p>
                  </div>
                </div>
                <div className="h-[300px] lg:h-[350px] w-full">
                  {stats.orgBreakdown.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-zinc-500">
                      <p>No organization data yet</p>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={stats.orgBreakdown}
                        layout="vertical"
                        margin={{ left: 20 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#333"
                          horizontal={true}
                          vertical={false}
                          opacity={0.5}
                        />
                        <XAxis type="number" hide />
                        <YAxis
                          dataKey="name"
                          type="category"
                          width={100}
                          tick={{ fill: "#9ca3af", fontSize: 12 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#18181b",
                            borderColor: "#27272a",
                            borderRadius: "12px",
                            color: "#fff",
                          }}
                          cursor={{ fill: "rgba(255,255,255,0.05)" }}
                        />
                        <Bar
                          dataKey="prs"
                          name="PRs"
                          fill={CHART_COLORS.prs}
                          radius={[0, 4, 4, 0]}
                          barSize={20}
                        />
                        <Bar
                          dataKey="issues"
                          name="Issues"
                          fill={CHART_COLORS.issues}
                          radius={[0, 4, 4, 0]}
                          barSize={20}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </motion.div>
            </motion.div>

            {/* List Section */}
            <motion.div
              variants={{
                hidden: { opacity: 0, y: 20 },
                show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
              }}
              className="bg-zinc-900/40 backdrop-blur-xl border border-white/10 rounded-3xl p-6 md:p-8 min-h-[600px]"
            >
              {/* Tabs */}
              <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-8">
                <div className="flex items-center gap-1 p-1 bg-white/5 rounded-xl self-start w-full md:w-auto">
                  <button
                    onClick={() => setActiveMainTab("prs")}
                    className={`flex-1 md:flex-none px-6 py-2.5 rounded-lg text-sm font-bold transition-all duration-300 relative ${
                      activeMainTab === "prs"
                        ? "text-white bg-white/10 shadow-lg"
                        : "text-zinc-500 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    Pull Requests
                    <span
                      className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                        activeMainTab === "prs"
                          ? "bg-cyan-500/20 text-cyan-400"
                          : "bg-white/10 text-zinc-400"
                      }`}
                    >
                      {stats.totalPRs}
                    </span>
                    {activeMainTab === "prs" && (
                      <motion.div
                        layoutId="activeTabBottom"
                        className="absolute bottom-0 left-2 right-2 h-0.5 bg-cyan-500 rounded-full"
                      />
                    )}
                  </button>
                  <button
                    onClick={() => setActiveMainTab("issues")}
                    className={`flex-1 md:flex-none px-6 py-2.5 rounded-lg text-sm font-bold transition-all duration-300 relative ${
                      activeMainTab === "issues"
                        ? "text-white bg-white/10 shadow-lg"
                        : "text-zinc-500 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    Issues
                    <span
                      className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                        activeMainTab === "issues"
                          ? "bg-cyan-500/20 text-cyan-400"
                          : "bg-white/10 text-zinc-400"
                      }`}
                    >
                      {stats.uniqueTotalIssues}
                    </span>
                    {activeMainTab === "issues" && (
                      <motion.div
                        layoutId="activeTabBottom"
                        className="absolute bottom-0 left-2 right-2 h-0.5 bg-cyan-500 rounded-full"
                      />
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto">
                  <div
                    className={`relative group flex-1 md:w-64 transition-all duration-300 ${isSearchOpen ? "w-full" : ""}`}
                  >
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-cyan-400 transition-colors" />
                    <input
                      type="text"
                      placeholder="Search..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onFocus={() => setIsSearchOpen(true)}
                      onBlur={() => setIsSearchOpen(false)}
                      className="w-full bg-white/5 border border-white/5 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/50 focus:bg-white/10 transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Status Filters */}
              <div className="flex flex-wrap items-center gap-2 mb-6">
                {activeMainTab === "prs" ? (
                  <>
                    {(["open", "merged", "closed"] as const).map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setActivePRTab(tab)}
                        className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wide border transition-all duration-300 ${
                          activePRTab === tab
                            ? "bg-white/10 border-white/20 text-white shadow-lg"
                            : "bg-transparent border-transparent text-zinc-500 hover:bg-white/5 hover:text-zinc-300"
                        }`}
                      >
                        {tab} (
                        {tab === "open"
                          ? filteredCounts.openPRs
                          : tab === "merged"
                            ? filteredCounts.mergedPRs
                            : filteredCounts.closedPRs}
                        )
                      </button>
                    ))}
                  </>
                ) : (
                  <>
                    {(["open", "assigned", "closed"] as const).map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setActiveIssueTab(tab)}
                        className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wide border transition-all duration-300 ${
                          activeIssueTab === tab
                            ? "bg-white/10 border-white/20 text-white shadow-lg"
                            : "bg-transparent border-transparent text-zinc-500 hover:bg-white/5 hover:text-zinc-300"
                        }`}
                      >
                        {tab} (
                        {tab === "open"
                          ? filteredCounts.openIssues
                          : tab === "assigned"
                            ? filteredCounts.assignedIssues
                            : filteredCounts.closedIssues}
                        )
                      </button>
                    ))}
                  </>
                )}
              </div>

              {/* List Content */}
              <div className="min-h-[400px]">
                <motion.div
                  key={`${activeMainTab}-${activePRTab}-${activeIssueTab}`}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  {activeMainTab === "prs"
                    ? renderProgramPRs(
                        activePRTab === "open"
                          ? programAnalytics.pr.open
                          : activePRTab === "merged"
                            ? programAnalytics.pr.merged
                            : programAnalytics.pr.closed,
                        activePRTab
                      )
                    : renderProgramIssues(
                        activeIssueTab === "open"
                          ? programAnalytics.issues.open
                          : activeIssueTab === "assigned"
                            ? programAnalytics.issues.assignedOpen
                            : programAnalytics.issues.closed,
                        activeIssueTab === "assigned"
                          ? "assignedOpen"
                          : activeIssueTab
                      )}
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </div>
    </div>
  )
}
