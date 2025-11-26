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
  fetchUserActivities,
  type UserActivity,
} from "@/lib/api"
import {
  getCachedAnalytics,
  saveAnalyticsCache,
  getCachedUserActivities,
  saveUserActivitiesCache,
  loadAnalyticsCache,
  loadUserActivitiesCache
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
  const [recentActivities, setRecentActivities] = useState<UserActivity[]>([])
  const [loadingActivities, setLoadingActivities] = useState(false)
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
            const cacheAge = Date.now() - (loadAnalyticsCache()[program]?.timestamp || 0)
            if (cacheAge > 7.5 * 60 * 1000) { // 7.5 minutes
              console.log(`🔄 Background refreshing analytics for ${program}`)
              fetchProgramAnalytics(token, program, false)
                .then(freshData => {
                  saveAnalyticsCache(program, freshData)
                  if (loadingProgramRef.current === program) {
                    setProgramAnalytics(freshData)
                  }
                })
                .catch(err => console.warn("Background refresh failed:", err))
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
<<<<<<< HEAD
=======

        // Save to cache
        saveAnalyticsCache(program, programData)
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d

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

  const loadingActivitiesRef = useRef(false)
  const hasLoadedRef = useRef(false)

  const loadActivities = useCallback(async () => {
    if (!token) return
    if (loadingActivitiesRef.current) return // Prevent duplicate calls
    if (hasLoadedRef.current) return // Already loaded, don't reload

    try {
      loadingActivitiesRef.current = true
      setLoadingActivities(true)
      
      // Try to load from cache first
      const cachedActivities = getCachedUserActivities()
      if (cachedActivities) {
        console.log("📊 Loading user activities from cache")
        setRecentActivities(cachedActivities)
        hasLoadedRef.current = true
        setLoadingActivities(false)
        
        // Start background refresh if cache is getting stale
        const cacheAge = Date.now() - (loadUserActivitiesCache()?.timestamp || 0)
        if (cacheAge > 5 * 60 * 1000) { // 5 minutes
          console.log("🔄 Background refreshing user activities")
          fetchUserActivities(token, 50)
            .then(async (data) => {
      const activities = data.activities || []

      // Enhance activities with organization names for old format activities
      const enhancedActivities = await Promise.all(
        activities.map(async (activity) => {
          // Check if this is a wishlist activity with an organization ID
          if (
            (activity.action === "wishlist_add" ||
              activity.action === "wishlist_remove") &&
            activity.details &&
            activity.details.includes("organization")
          ) {
            // Check if details contains an ObjectId (24 hex characters)
            const orgIdMatch = activity.details.match(
              /organization\s+([a-f0-9]{24})(\s|$)/i
            )
            if (orgIdMatch) {
              const orgId = orgIdMatch[1]
              try {
                const { fetchOrganizationNameById } = await import("@/lib/api")
                const orgData = await fetchOrganizationNameById(orgId)
                // Update details with organization name
                return {
                  ...activity,
                  details: activity.details.replace(
                    `organization ${orgId}`,
                    `organization ${orgData.name}`
                  ),
                }
              } catch (err) {
                console.warn(
                  `Failed to fetch organization name for ${orgId}:`,
                  err
                )
                // Return activity as-is if fetch fails
                return activity
              }
            }
          }
          return activity
        })
<<<<<<< HEAD
      )
=======
      );
              
              saveUserActivitiesCache(enhancedActivities)
              setRecentActivities(enhancedActivities)
            })
            .catch(err => console.warn("Background activities refresh failed:", err))
        }
        return
      }
      
      const data = await fetchUserActivities(token, 50)
      const activities = data.activities || []

      // Enhance activities with organization names for old format activities
      const enhancedActivities = await Promise.all(
        activities.map(async (activity) => {
          // Check if this is a wishlist activity with an organization ID
          if (
            (activity.action === "wishlist_add" ||
              activity.action === "wishlist_remove") &&
            activity.details &&
            activity.details.includes("organization")
          ) {
            // Check if details contains an ObjectId (24 hex characters)
            const orgIdMatch = activity.details.match(
              /organization\s+([a-f0-9]{24})(\s|$)/i
            )
            if (orgIdMatch) {
              const orgId = orgIdMatch[1]
              try {
                const { fetchOrganizationNameById } = await import("@/lib/api")
                const orgData = await fetchOrganizationNameById(orgId)
                // Update details with organization name
                return {
                  ...activity,
                  details: activity.details.replace(
                    `organization ${orgId}`,
                    `organization ${orgData.name}`
                  ),
                }
              } catch (err) {
                console.warn(
                  `Failed to fetch organization name for ${orgId}:`,
                  err
                )
                // Return activity as-is if fetch fails
                return activity
              }
            }
          }
          return activity
        })
      )
      // Save to cache
      saveUserActivitiesCache(enhancedActivities)
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d

      setRecentActivities(enhancedActivities)
      hasLoadedRef.current = true
    } catch (err: unknown) {
      console.error("Error loading activities:", err)
      // Set empty array on error to prevent UI issues
      setRecentActivities([])
    } finally {
      setLoadingActivities(false)
      loadingActivitiesRef.current = false
    }
  }, [token])

  useEffect(() => {
    setActiveMainTab("prs")
    setActivePRTab("open")
    setActiveIssueTab("open")
  }, [selectedProgram])

  // Load activities only once when token becomes available
  useEffect(() => {
    if (token && !hasLoadedRef.current && !loadingActivitiesRef.current) {
      loadActivities()
    }
    // Only check token, don't re-run if already loaded
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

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

  // Helper to get activity icon and color
  const getActivityIcon = (action: string) => {
    switch (action) {
      case "project_submitted":
        return { Icon: Award, color: CHART_COLORS.prs }
      case "alert_created":
        return { Icon: Mail, color: CHART_COLORS.issues }
      case "wishlist_add":
        return { Icon: Heart, color: "#E91E63" }
      case "suggestion_created":
        return { Icon: MessageSquare, color: "#22c55e" }
      case "issue_opened":
      case "issue_reopened":
        return { Icon: AlertCircle, color: COLORS.open }
      case "issue_closed":
        return { Icon: XCircle, color: COLORS.closed }
      case "pr_opened":
        return { Icon: GitPullRequest, color: COLORS.open }
      case "pr_merged":
        return { Icon: CheckCircle2, color: COLORS.merged }
      case "pr_closed":
        return { Icon: XCircle, color: COLORS.closed }
      case "pr_commented":
        return { Icon: MessageSquare, color: CHART_COLORS.prs }
      case "login":
      case "signup":
        return { Icon: UserPlus, color: "#22c55e" }
      default:
        return { Icon: Activity, color: "#64748b" }
    }
  }

  // Helper to format activity message
  const formatActivityMessage = (activity: UserActivity) => {
    const { action, details } = activity

    // If details exist, use it (it may contain organization name or other info)
    if (details) {
      // For wishlist activities, check if details contains organization ID (for backward compatibility)
      if (
        (action === "wishlist_add" || action === "wishlist_remove") &&
        details.includes("organization")
      ) {
        // Check if it's an ObjectId (24 hex characters) - if so, it's an old format
        // Pattern: "Added organization <id>" where id is 24 hex chars
        const orgIdMatch = details.match(/organization\s+([a-f0-9]{24})(\s|$)/i)
        if (orgIdMatch) {
          // Old format with just ID - return generic message
          return action === "wishlist_add"
            ? "Added an organization to wishlist"
            : "Removed an organization from wishlist"
        }
        // New format with organization name - return as is
        // Format: "Added organization <OrgName> to wishlist"
        return details
      }
      return details
    }

    switch (action) {
      case "project_submitted":
        return "Submitted a project to showcase"
      case "alert_created":
        return "Created an email alert"
      case "wishlist_add":
        return "Added an organization to wishlist"
      case "wishlist_remove":
        return "Removed an organization from wishlist"
      case "alert_deleted":
        return "Deleted an email alert"
      case "suggestion_created":
        return "Created a community suggestion"
      case "profile_updated":
        return "Updated profile"
      case "issue_opened":
        return "Opened an issue"
      case "issue_reopened":
        return "Reopened an issue"
      case "issue_closed":
        return "Closed an issue"
      case "pr_opened":
        return "Opened a pull request"
      case "pr_merged":
        return "Merged a pull request"
      case "pr_closed":
        return "Closed a pull request"
      case "pr_commented":
        return "Commented on a pull request"
      case "login":
        return "Logged in"
      case "signup":
        return "Signed up"
      default:
        return action
          .replace(/_/g, " ")
          .replace(/\b\w/g, (l) => l.toUpperCase())
    }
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
      activityByMonth,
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
            key={pr.id}
            className="group bg-[#1A1528] border border-white/5 rounded-xl p-4 transition-all duration-300 hover:-translate-y-0.5"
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
<<<<<<< HEAD
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                      : category === "merged"
                        ? "bg-violet-500/10 text-violet-400 border-violet-500/20"
                        : "bg-red-600/10 text-red-500 border-red-600/20"
                  }`}
=======
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                    : category === "merged"
                      ? "bg-violet-500/10 text-violet-400 border-violet-500/20"
                      : "bg-red-600/10 text-red-500 border-red-600/20"
                    }`}
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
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
            key={issue.id}
            className="group bg-[#1A1528] border border-white/5 rounded-xl p-4 hover:border-[#26efff]/30 transition-all duration-300 hover:shadow-[0_0_20px_rgba(38,239,255,0.1)] hover:-translate-y-0.5"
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
<<<<<<< HEAD
                      ? "bg-red-500/10 text-red-400 border-red-500/20"
                      : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                  }`}
=======
                    ? "bg-red-500/10 text-red-400 border-red-500/20"
                    : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                    }`}
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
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
    <div className="min-h-screen bg-[#0A0416] p-6">
      <div className="max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent mb-2">
                Analytics Dashboard
              </h1>
              <p className="text-white/40 text-sm">
                Track your program metrics and performance
              </p>
            </div>

            {/* Program Selector */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 p-1 bg-white/5 rounded-xl">
                {(["GSoC", "LFX", "SoB", "ESoC"] as Program[]).map(
                  (program) => (
<<<<<<< HEAD
                    <button
                      key={program}
=======
                  <button
                    key={program}
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
                      onClick={() =>
                        router.push(`/dashboard/analytics?program=${program}`)
                      }
                      className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${
                        selectedProgram === program
<<<<<<< HEAD
                          ? "bg-[#b026ff] text-white shadow-lg"
                          : "text-white/60 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      {program}
                    </button>
=======
                      ? "bg-[#b026ff] text-white shadow-lg"
                      : "text-white/60 hover:text-white hover:bg-white/5"
                      }`}
                  >
                    {program}
                  </button>
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
                  )
                )}
              </div>
              <button
                onClick={() => loadData(true)}
                disabled={loading || refreshing}
                className="p-3 bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 rounded-xl hover:border-white/10 transition-all duration-200 disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-5 h-5 text-white/60 ${loading || refreshing ? "animate-spin" : ""}`}
                />
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-sm">
            {error}
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <StatsCard
            title="Total Pull Requests"
            value={stats.totalPRs.toLocaleString()}
            change={stats.dailyPRChange}
            data={[
              { value: 12 },
              { value: 19 },
              { value: 15 },
              { value: 28 },
              { value: 35 },
              { value: 42 },
              { value: 38 },
              { value: 45 },
            ]}
            color={CHART_COLORS.prs}
            icon={GitPullRequest}
            loading={loading || refreshing}
          />
          <StatsCard
            title="Merged PRs"
            value={stats.mergedPRs.toLocaleString()}
            change={stats.dailyMergedPRChange}
            data={[
              { value: 8 },
              { value: 12 },
              { value: 18 },
              { value: 15 },
              { value: 22 },
              { value: 28 },
              { value: 32 },
              { value: 38 },
            ]}
            color="#22c55e"
            icon={CheckCircle2}
            loading={loading || refreshing}
          />
          <StatsCard
            title="Total Issues"
            value={(
              stats.totalOpenedIssues + stats.totalAssignedIssues
            ).toLocaleString()}
            change={stats.dailyIssueChange}
            data={[
              { value: 15 },
              { value: 22 },
              { value: 18 },
              { value: 32 },
              { value: 28 },
              { value: 38 },
              { value: 42 },
              { value: 48 },
            ]}
            color={CHART_COLORS.issues}
            icon={AlertCircle}
            loading={loading || refreshing}
          />
        </div>

        {/* Top Row: PR/Issues Distribution Pie Chart and Top Organizations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* PR/Issues Distribution Pie Chart with Toggle */}
          <div className="rounded-3xl bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 p-6 shadow-lg h-full">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-white">
                  {pieChartType === "prs"
                    ? "PR Distribution"
                    : "Issue Distribution"}
                </h3>
                <p className="text-sm text-white/40">
                  {pieChartType === "prs"
                    ? "Total Pull Requests"
                    : "Total Issues"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 bg-[#1A1528] border border-white/10 rounded-lg p-1">
                  <button
                    onClick={() => setPieChartType("prs")}
                    className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                      pieChartType === "prs"
<<<<<<< HEAD
                        ? "bg-white/10 text-white"
                        : "text-white/40 hover:text-white/60"
                    }`}
=======
                      ? "bg-white/10 text-white"
                      : "text-white/40 hover:text-white/60"
                      }`}
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
                  >
                    PRs
                  </button>
                  <button
                    onClick={() => setPieChartType("issues")}
                    className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                      pieChartType === "issues"
<<<<<<< HEAD
                        ? "bg-white/10 text-white"
                        : "text-white/40 hover:text-white/60"
                    }`}
=======
                      ? "bg-white/10 text-white"
                      : "text-white/40 hover:text-white/60"
                      }`}
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
                  >
                    Issues
                  </button>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-white">
                    {loading
                      ? "..."
                      : pieChartType === "prs"
                        ? stats.totalPRs
                        : stats.uniqueTotalIssues}
                  </p>
                </div>
              </div>
            </div>
            <DistributionPieChart
              title=""
              data={
                pieChartType === "prs"
                  ? stats.prDistribution
                  : stats.issueDistribution
              }
              totalLabel={
                pieChartType === "prs" ? "Total Pull Requests" : "Total Issues"
              }
              totalCount={
                pieChartType === "prs"
                  ? stats.totalPRs
                  : stats.uniqueTotalIssues
              }
              emptyStateIcon={
                pieChartType === "prs" ? GitPullRequest : AlertCircle
              }
              emptyStateMessage={
                pieChartType === "prs"
                  ? "No available data to show"
                  : "No available data to show"
              }
              tooltipLabel={pieChartType === "prs" ? "PRs" : "Issues"}
              loading={loading || refreshing}
              hideHeader={true}
            />
          </div>

          {/* Top Organizations Chart */}
          <div className="rounded-3xl bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 shadow-lg overflow-hidden">
            <div className="flex items-center justify-between px-6 pt-6 pb-20">
              <div>
                <h3 className="text-lg font-semibold text-white">
                  Top Organizations
                </h3>
                <p className="text-sm text-white/40">
                  Organizations where you contributed
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: CHART_COLORS.prs }}
                  ></div>
                  <span className="text-xs text-white/60">PRs</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: CHART_COLORS.issues }}
                  ></div>
                  <span className="text-xs text-white/60">Issues</span>
                </div>
              </div>
            </div>
            <div className="h-[320px] w-full -mx-0">
              {loading || refreshing ? (
                <div className="h-full w-full flex items-center justify-center">
                  <div className="flex flex-col items-center gap-3">
                    <div
                      className="inline-block animate-spin rounded-full h-10 w-10 border-b-2"
                      style={{ borderColor: CHART_COLORS.prs }}
                    ></div>
                    <p className="text-white/50 text-sm">
                      Loading chart data...
                    </p>
                  </div>
                </div>
              ) : stats.orgBreakdown.length === 0 ? (
                <div className="h-full w-full flex flex-col items-center justify-center text-white/40">
                  <BarChart3 className="w-12 h-12 mb-3 opacity-30" />
                  <p className="text-sm">No available data to show</p>
                  <p className="text-xs text-white/30 mt-1">
                    Start contributing to organizations to see data here
                  </p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.orgBreakdown.slice(0, 6)}
                    margin={{ top: 0, right: 0, left: 0, bottom: 60 }}
                    barGap={0}
                    barCategoryGap="20%"
                  >
                    <defs>
                      <linearGradient
                        id="prBarGradient"
                        x1="0"
                        y1="0"
                        x2="1"
                        y2="0"
                      >
                        <stop
                          offset="0%"
                          stopColor={CHART_COLORS.prs}
                          stopOpacity={1}
                        />
                        <stop
                          offset="20%"
                          stopColor="#ffffff"
                          stopOpacity={0.4}
                        />
                        <stop
                          offset="50%"
                          stopColor={CHART_COLORS.prs}
                          stopOpacity={0.9}
                        />
                        <stop
                          offset="100%"
                          stopColor={CHART_COLORS.prs}
                          stopOpacity={0.8}
                        />
                      </linearGradient>
                      <linearGradient
                        id="issueBarGradient"
                        x1="0"
                        y1="0"
                        x2="1"
                        y2="0"
                      >
                        <stop
                          offset="0%"
                          stopColor={CHART_COLORS.issues}
                          stopOpacity={1}
                        />
                        <stop
                          offset="20%"
                          stopColor="#ffffff"
                          stopOpacity={0.4}
                        />
                        <stop
                          offset="50%"
                          stopColor={CHART_COLORS.issues}
                          stopOpacity={0.9}
                        />
                        <stop
                          offset="100%"
                          stopColor={CHART_COLORS.issues}
                          stopOpacity={0.8}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#ffffff"
                      opacity={0.05}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      stroke="#ffffff"
                      opacity={0.2}
                      tick={{ fill: "#ffffff", opacity: 0.6, fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      angle={-45}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis
                      stroke="#ffffff"
                      opacity={0.2}
                      tick={{ fill: "#ffffff", opacity: 0.4, fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1A1528",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "12px",
                        color: "#fff",
                      }}
                      cursor={{ fill: "rgba(255,255,255,0.05)" }}
                    />
                    <Bar
                      dataKey="prs"
                      fill="url(#prBarGradient)"
                      radius={[10, 10, 0, 0]}
                      barSize={12}
                      style={{
                        filter: `drop-shadow(0 4px 6px ${CHART_COLORS.prs}30)`,
                      }}
                      stroke={CHART_COLORS.prs}
                      strokeOpacity={0.3}
                    />
                    <Bar
                      dataKey="issues"
                      fill="url(#issueBarGradient)"
                      radius={[10, 10, 0, 0]}
                      barSize={12}
                      style={{
                        filter: `drop-shadow(0 4px 6px ${CHART_COLORS.issues}30)`,
                      }}
                      stroke={CHART_COLORS.issues}
                      strokeOpacity={0.3}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Row: Activity Overview (Full Width) */}
        <div className="mb-8">
          <div className="rounded-3xl bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 p-6 shadow-lg">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-white">
                  Activity Overview
                </h3>
                <p className="text-sm text-white/40">
                  Pull requests vs Issues over time
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 bg-[#1A1528] border border-white/10 rounded-lg p-1">
                  <button
                    onClick={() => setActivityChartType("bar")}
                    className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                      activityChartType === "bar"
<<<<<<< HEAD
                        ? "bg-white/10 text-white"
                        : "text-white/40 hover:text-white/60"
                    }`}
=======
                      ? "bg-white/10 text-white"
                      : "text-white/40 hover:text-white/60"
                      }`}
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
                  >
                    Bar
                  </button>
                  <button
                    onClick={() => setActivityChartType("area")}
                    className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                      activityChartType === "area"
<<<<<<< HEAD
                        ? "bg-white/10 text-white"
                        : "text-white/40 hover:text-white/60"
                    }`}
=======
                      ? "bg-white/10 text-white"
                      : "text-white/40 hover:text-white/60"
                      }`}
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
                  >
                    Area
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: CHART_COLORS.prs }}
                    ></div>
                    <span className="text-xs text-white/60">PRs</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: CHART_COLORS.issues }}
                    ></div>
                    <span className="text-xs text-white/60">Issues</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="h-[320px] w-full">
              {loading || refreshing ? (
                <div className="h-full w-full flex items-center justify-center">
                  <div className="flex flex-col items-center gap-3">
                    <div
                      className="inline-block animate-spin rounded-full h-10 w-10 border-b-2"
                      style={{ borderColor: CHART_COLORS.prs }}
                    ></div>
                    <p className="text-white/50 text-sm">
                      Loading chart data...
                    </p>
                  </div>
                </div>
              ) : stats.activityByMonth.length === 0 ? (
                <div className="h-full w-full flex flex-col items-center justify-center text-white/40">
                  <Activity className="w-12 h-12 mb-3 opacity-30" />
                  <p className="text-sm">No available data to show</p>
                  <p className="text-xs text-white/30 mt-1">
                    Your activity will appear here once you start contributing
                  </p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  {activityChartType === "bar" ? (
                    <BarChart
                      data={stats.activityByMonth}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#ffffff"
                        opacity={0.05}
                        vertical={false}
                      />
                      <XAxis
                        dataKey="month"
                        stroke="#ffffff"
                        opacity={0.2}
                        tick={{ fill: "#ffffff", opacity: 0.4, fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                        dy={10}
                      />
                      <YAxis
                        stroke="#ffffff"
                        opacity={0.2}
                        tick={{ fill: "#ffffff", opacity: 0.4, fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1A1528",
                          border: "1px solid rgba(255,255,255,0.1)",
                          borderRadius: "12px",
                          boxShadow: "0 4px 20px rgba(0,0,0,0.5)",
                          color: "#fff",
                        }}
                        itemStyle={{ color: "#fff" }}
                        cursor={{ fill: "rgba(255,255,255,0.05)" }}
                      />
                      <Bar
                        dataKey="prs"
                        fill={CHART_COLORS.prs}
                        radius={[4, 4, 0, 0]}
                        maxBarSize={20}
                        style={{
                          filter: `drop-shadow(0 2px 4px ${CHART_COLORS.prs}40)`,
                        }}
                      />
                      <Bar
                        dataKey="issues"
                        fill={CHART_COLORS.issues}
                        radius={[4, 4, 0, 0]}
                        maxBarSize={20}
                        style={{
                          filter: `drop-shadow(0 2px 4px ${CHART_COLORS.issues}40)`,
                        }}
                      />
                    </BarChart>
                  ) : (
                    <AreaChart
                      data={stats.activityByMonth}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="prGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor={CHART_COLORS.prsGradientStart}
                            stopOpacity={0.6}
                          />
                          <stop
                            offset="50%"
                            stopColor={CHART_COLORS.prs}
                            stopOpacity={0.4}
                          />
                          <stop
                            offset="100%"
                            stopColor={CHART_COLORS.prsGradientEnd}
                            stopOpacity={0}
                          />
                        </linearGradient>
                        <linearGradient
                          id="issueGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor={CHART_COLORS.issuesGradientStart}
                            stopOpacity={0.6}
                          />
                          <stop
                            offset="50%"
                            stopColor={CHART_COLORS.issues}
                            stopOpacity={0.4}
                          />
                          <stop
                            offset="100%"
                            stopColor={CHART_COLORS.issuesGradientEnd}
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#ffffff"
                        opacity={0.05}
                        vertical={false}
                      />
                      <XAxis
                        dataKey="month"
                        stroke="#ffffff"
                        opacity={0.2}
                        tick={{ fill: "#ffffff", opacity: 0.4, fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                        dy={10}
                      />
                      <YAxis
                        stroke="#ffffff"
                        opacity={0.2}
                        tick={{ fill: "#ffffff", opacity: 0.4, fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1A1528",
                          border: "1px solid rgba(255,255,255,0.1)",
                          borderRadius: "12px",
                          boxShadow: "0 4px 20px rgba(0,0,0,0.5)",
                          color: "#fff",
                        }}
                        itemStyle={{ color: "#fff" }}
                        cursor={{ fill: "rgba(255,255,255,0.05)" }}
                      />
                      <Area
                        type="monotone"
                        dataKey="prs"
                        stroke={CHART_COLORS.prs}
                        strokeWidth={3}
                        fill="url(#prGradient)"
                        fillOpacity={1}
                        style={{
                          filter: `drop-shadow(0 0 8px ${CHART_COLORS.prs}80)`,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="issues"
                        stroke={CHART_COLORS.issues}
                        strokeWidth={3}
                        fill="url(#issueGradient)"
                        fillOpacity={1}
                        style={{
                          filter: `drop-shadow(0 0 8px ${CHART_COLORS.issues}80)`,
                        }}
                      />
                    </AreaChart>
                  )}
                </ResponsiveContainer>
              )}
            </div>
            </div>
          </div>
        </div>
<<<<<<< HEAD
      </div>
=======
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d

      {/* Main Tabs */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/10 pb-1">
          <div className="flex gap-6">
            <button
              onClick={() => setActiveMainTab("prs")}
              className={`pb-3 font-medium text-sm transition-all relative ${
                activeMainTab === "prs"
<<<<<<< HEAD
                  ? "text-white"
                  : "text-white/40 hover:text-white/70"
              }`}
=======
                ? "text-white"
                : "text-white/40 hover:text-white/70"
                }`}
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
            >
              Pull Requests ({stats.totalPRs})
              {activeMainTab === "prs" && (
                <div className="absolute bottom-[-1px] left-0 w-full h-[2px] bg-gradient-to-r from-[#b026ff] to-[#26efff] shadow-[0_0_10px_rgba(176,38,255,0.5)]" />
              )}
            </button>
            <button
              onClick={() => setActiveMainTab("issues")}
              className={`pb-3 font-medium text-sm transition-all relative ${
                activeMainTab === "issues"
<<<<<<< HEAD
                  ? "text-white"
                  : "text-white/40 hover:text-white/70"
              }`}
=======
                ? "text-white"
                : "text-white/40 hover:text-white/70"
                }`}
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
            >
              Issues ({stats.uniqueTotalIssues})
              {activeMainTab === "issues" && (
                <div className="absolute bottom-[-1px] left-0 w-full h-[2px] bg-gradient-to-r from-[#b026ff] to-[#26efff] shadow-[0_0_10px_rgba(176,38,255,0.5)]" />
              )}
            </button>
          </div>

          {/* Date Filter and Search Bar */}
          <div className="flex items-center gap-3 w-full sm:w-auto">
            {/* Date Filter */}
            <div className="relative z-20">
              <div
                className={`absolute right-0 top-0 transition-all duration-300 ease-in-out origin-top-right ${
                  isDateFilterOpen
                    ? "scale-100 opacity-100"
                    : "scale-95 opacity-0 pointer-events-none"
<<<<<<< HEAD
                }`}
=======
                  }`}
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
              >
                <div className="absolute right-0 top-12 w-72 bg-[#1A1528] border border-white/10 rounded-xl shadow-2xl p-4 backdrop-blur-xl z-50">
                  <h4 className="text-white/90 font-medium mb-3 text-sm">
                    Filter by Date
                  </h4>
                  <div className="space-y-3">
                    <select
                      value={dateFilter}
                      onChange={(e) => {
                        const newFilter = e.target.value as
                          | "all"
                          | "year"
                          | "month"
                          | "date"
                        setDateFilter(newFilter)
                        if (newFilter === "all") {
                          setSelectedYear("")
                          setSelectedMonth("")
                          setSelectedDate("")
                        }
                      }}
                      className="w-full bg-white/5 text-sm text-white border border-white/10 rounded-lg px-3 py-2 focus:outline-none focus:border-[#b026ff]/50 focus:ring-1 focus:ring-[#b026ff]/50 transition-all"
                    >
                      <option value="all" className="bg-[#1A1528]">
                        All Time
                      </option>
                      <option value="year" className="bg-[#1A1528]">
                        By Year
                      </option>
                      <option value="month" className="bg-[#1A1528]">
                        By Month
                      </option>
                      <option value="date" className="bg-[#1A1528]">
                        By Date
                      </option>
                    </select>

                    {dateFilter === "year" && (
                      <input
                        type="number"
                        placeholder="YYYY"
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(e.target.value)}
                        min="2000"
                        max={new Date().getFullYear()}
                        className="w-full bg-white/5 text-sm text-white border border-white/10 rounded-lg px-3 py-2 focus:outline-none focus:border-[#b026ff]/50 focus:ring-1 focus:ring-[#b026ff]/50 transition-all"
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
                          className="w-20 bg-white/5 text-sm text-white border border-white/10 rounded-lg px-3 py-2 focus:outline-none focus:border-[#b026ff]/50 focus:ring-1 focus:ring-[#b026ff]/50 transition-all"
                        />
                        <select
                          value={selectedMonth}
                          onChange={(e) => setSelectedMonth(e.target.value)}
                          className="flex-1 bg-white/5 text-sm text-white border border-white/10 rounded-lg px-3 py-2 focus:outline-none focus:border-[#b026ff]/50 focus:ring-1 focus:ring-[#b026ff]/50 transition-all"
                        >
                          <option value="" className="bg-[#1A1528]">
                            Month
<<<<<<< HEAD
                          </option>
=======
                            </option>
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
                          {Array.from({ length: 12 }, (_, i) => i + 1).map(
                            (month) => (
                              <option
                                key={month}
                                value={month.toString().padStart(2, "0")}
                                className="bg-[#1A1528]"
                              >
                                {new Date(2000, month - 1).toLocaleString(
                                  "default",
                                  { month: "long" }
                                )}
                              </option>
                            )
                          )}
                        </select>
                      </div>
                    )}

                    {dateFilter === "date" && (
                      <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="w-full bg-white/5 text-sm text-white border border-white/10 rounded-lg px-3 py-2 focus:outline-none focus:border-[#b026ff]/50 focus:ring-1 focus:ring-[#b026ff]/50 transition-all"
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
                        className="w-full py-2 text-xs font-medium text-white/50 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-all"
                      >
                        Clear Filters
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <button
                onClick={() => setIsDateFilterOpen(!isDateFilterOpen)}
                className={`p-2.5 rounded-xl transition-all border ${
                  isDateFilterOpen || dateFilter !== "all"
<<<<<<< HEAD
                    ? "bg-[#b026ff]/20 text-white border-[#b026ff]/30"
                    : "bg-white/5 text-white/60 hover:text-white border-white/5 hover:border-white/10"
                }`}
=======
                  ? "bg-[#b026ff]/20 text-white border-[#b026ff]/30"
                  : "bg-white/5 text-white/60 hover:text-white border-white/5 hover:border-white/10"
                  }`}
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
                title="Filter by Date"
              >
                <Calendar className="w-4 h-4" />
              </button>
            </div>

            {/* Search Bar */}
            <div
              className={`relative transition-all duration-300 ${isSearchOpen ? "w-full sm:w-64" : "w-10"}`}
            >
              <div
                className={`absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none ${!isSearchOpen && "hidden"}`}
              >
                <Search className="w-4 h-4 text-white/40" />
              </div>
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full bg-white/5 border border-white/5 rounded-xl py-2.5 pl-10 pr-10 text-sm text-white placeholder-white/40 focus:outline-none focus:border-[#b026ff]/30 focus:bg-white/10 transition-all ${
                  isSearchOpen
                    ? "opacity-100 px-10"
                    : "opacity-0 px-0 w-0 pointer-events-none"
<<<<<<< HEAD
                }`}
=======
                  }`}
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
              />
              <button
                onClick={() => {
                  if (isSearchOpen && searchQuery) {
                    setSearchQuery("")
                  } else {
                    setIsSearchOpen(!isSearchOpen)
                  }
                }}
                className={`absolute right-0 top-0 bottom-0 p-2.5 rounded-xl transition-all flex items-center justify-center ${
                  !isSearchOpen
<<<<<<< HEAD
                    ? "bg-white/5 text-white/60 hover:text-white border border-white/5 hover:border-white/10 w-10"
                    : "text-white/40 hover:text-white w-10"
                }`}
=======
                  ? "bg-white/5 text-white/60 hover:text-white border border-white/5 hover:border-white/10 w-10"
                  : "text-white/40 hover:text-white w-10"
                  }`}
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
              >
                {isSearchOpen ? (
                  <X className="w-4 h-4" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="bg-[#1A1528]/40 backdrop-blur-xl border border-white/5 rounded-2xl p-6 shadow-lg min-h-[200px] mb-8">
        {programAnalytics ? (
<<<<<<< HEAD
          <>
            {activeMainTab === "prs" && (
              <>
                {/* PR Sub Tabs */}
                <div className="mb-6">
                  <div className="flex gap-2 p-1 bg-white/5 rounded-xl inline-flex">
                    <button
                      onClick={() => setActivePRTab("open")}
=======
            <>
              {activeMainTab === "prs" && (
                <>
                  {/* PR Sub Tabs */}
                  <div className="mb-6">
                    <div className="flex gap-2 p-1 bg-white/5 rounded-xl inline-flex">
                      <button
                        onClick={() => setActivePRTab("open")}
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
                      className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${
                        activePRTab === "open"
                          ? "bg-[#b026ff] text-white shadow-lg"
                          : "text-white/60 hover:text-white hover:bg-white/5"
<<<<<<< HEAD
                      }`}
                    >
                      Open ({filteredCounts.openPRs})
                    </button>
                    <button
                      onClick={() => setActivePRTab("merged")}
=======
                          }`}
                      >
                        Open ({filteredCounts.openPRs})
                      </button>
                      <button
                        onClick={() => setActivePRTab("merged")}
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
                      className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${
                        activePRTab === "merged"
                          ? "bg-[#b026ff] text-white shadow-lg"
                          : "text-white/60 hover:text-white hover:bg-white/5"
<<<<<<< HEAD
                      }`}
                    >
                      Merged ({filteredCounts.mergedPRs})
                    </button>
                    <button
                      onClick={() => setActivePRTab("closed")}
=======
                          }`}
                      >
                        Merged ({filteredCounts.mergedPRs})
                      </button>
                      <button
                        onClick={() => setActivePRTab("closed")}
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
                      className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${
                        activePRTab === "closed"
                          ? "bg-[#b026ff] text-white shadow-lg"
                          : "text-white/60 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      Closed ({filteredCounts.closedPRs})
                    </button>
                  </div>
                </div>

<<<<<<< HEAD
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
                  <div className="flex gap-2 p-1 bg-white/5 rounded-xl inline-flex">
                    <button
                      onClick={() => setActiveIssueTab("open")}
                      className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${
                        activeIssueTab === "open"
                          ? "bg-[#b026ff] text-white shadow-lg"
                          : "text-white/60 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      Open ({filteredCounts.openIssues})
                    </button>
                    <button
                      onClick={() => setActiveIssueTab("assigned")}
                      className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${
                        activeIssueTab === "assigned"
                          ? "bg-[#b026ff] text-white shadow-lg"
                          : "text-white/60 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      Assigned ({filteredCounts.assignedIssues})
                    </button>
                    <button
                      onClick={() => setActiveIssueTab("closed")}
                      className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${
                        activeIssueTab === "closed"
                          ? "bg-[#b026ff] text-white shadow-lg"
                          : "text-white/60 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      Closed ({filteredCounts.closedIssues})
                    </button>
                  </div>
                </div>

                {/* Issue Content */}
                {activeIssueTab === "open" && (
                  <div>
                    {renderProgramIssues(programAnalytics.issues.open, "open")}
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
                      programAnalytics.issues.assignedOpen,
                      "assignedOpen"
                    )}
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            {loading ? (
              <>
                <div className="w-12 h-12 border-2 border-[#b026ff] border-t-transparent rounded-full animate-spin mb-4" />
                <p className="text-white/60">Loading analytics data...</p>
              </>
            ) : error ? (
              <>
                <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-4">
                  <AlertCircle className="w-8 h-8 text-red-400" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  Failed to load data
                </h3>
                <p className="text-white/50 max-w-md mx-auto mb-6">{error}</p>
                <button
                  onClick={() => loadData(true)}
                  className="px-6 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white transition-all"
                >
                  Try Again
                </button>
              </>
            ) : (
              <>
                <div className="w-20 h-20 bg-gradient-to-br from-[#b026ff]/20 to-[#26efff]/20 rounded-2xl flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(176,38,255,0.15)]">
                  <BarChart3 className="w-10 h-10 text-white/80" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">
                  Ready to Analyze
                </h3>
                <p className="text-white/50 max-w-md mx-auto">
                  Select a program above to view detailed analytics and track
                  your open source contributions.
                </p>
              </>
            )}
          </div>
        )}
=======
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
                      <div className="flex gap-2 p-1 bg-white/5 rounded-xl inline-flex">
                        <button
                          onClick={() => setActiveIssueTab("open")}
                      className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${
                        activeIssueTab === "open"
                            ? "bg-[#b026ff] text-white shadow-lg"
                            : "text-white/60 hover:text-white hover:bg-white/5"
                            }`}
                        >
                          Open ({filteredCounts.openIssues})
                        </button>
                        <button
                          onClick={() => setActiveIssueTab("assigned")}
                      className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${
                        activeIssueTab === "assigned"
                            ? "bg-[#b026ff] text-white shadow-lg"
                            : "text-white/60 hover:text-white hover:bg-white/5"
                            }`}
                        >
                          Assigned ({filteredCounts.assignedIssues})
                        </button>
                        <button
                          onClick={() => setActiveIssueTab("closed")}
                      className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${
                        activeIssueTab === "closed"
                            ? "bg-[#b026ff] text-white shadow-lg"
                            : "text-white/60 hover:text-white hover:bg-white/5"
                            }`}
                        >
                          Closed ({filteredCounts.closedIssues})
                        </button>
                      </div>
                    </div>

                    {/* Issue Content */}
                    {activeIssueTab === "open" && (
                      <div>
                    {renderProgramIssues(programAnalytics.issues.open, "open")}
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
                          programAnalytics.issues.assignedOpen,
                          "assignedOpen"
                        )}
                      </div>
                    )}
                  </>
            )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              {loading ? (
                <>
                  <div className="w-12 h-12 border-2 border-[#b026ff] border-t-transparent rounded-full animate-spin mb-4" />
                  <p className="text-white/60">Loading analytics data...</p>
                </>
              ) : error ? (
                <>
                  <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-4">
                    <AlertCircle className="w-8 h-8 text-red-400" />
                  </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  Failed to load data
                </h3>
                  <p className="text-white/50 max-w-md mx-auto mb-6">{error}</p>
                  <button
                    onClick={() => loadData(true)}
                    className="px-6 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white transition-all"
                  >
                    Try Again
                  </button>
                </>
              ) : (
                <>
                  <div className="w-20 h-20 bg-gradient-to-br from-[#b026ff]/20 to-[#26efff]/20 rounded-2xl flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(176,38,255,0.15)]">
                    <BarChart3 className="w-10 h-10 text-white/80" />
                  </div>
                <h3 className="text-2xl font-bold text-white mb-2">
                  Ready to Analyze
                </h3>
                  <p className="text-white/50 max-w-md mx-auto">
                  Select a program above to view detailed analytics and track
                  your open source contributions.
                  </p>
                </>
              )}
            </div>
          )}
>>>>>>> bc144bb82b9b18b755e02f9119fe9c09c82cc24d
      </div>

      {/* Recent Activities */}
      <div className="rounded-2xl bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 p-6 md:p-8 shadow-lg mb-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-1">
              Recent Activities
            </h3>
            <p className="text-sm text-white/50">
              Your recent actions and updates
            </p>
          </div>
        </div>
        <div
          className="max-h-[600px] overflow-y-auto pr-2 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-white/20"
          style={{
            scrollbarWidth: "thin",
            scrollbarColor: "rgba(255,255,255,0.1) transparent",
          }}
        >
          {loadingActivities ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="w-12 h-12 border-2 border-white/20 border-t-[#8b5cf6] rounded-full animate-spin mb-4 shadow-lg shadow-[#8b5cf6]/20" />
              <p className="text-white/60 text-sm font-medium">
                Loading activities...
              </p>
            </div>
          ) : recentActivities.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-white/50">
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4 border border-white/10">
                <Activity className="w-8 h-8 opacity-50" />
              </div>
              <p className="text-sm font-medium">No recent activities</p>
              <p className="text-xs text-white/40 mt-1">
                Your activities will appear here
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentActivities.map((activity) => {
                const { Icon, color } = getActivityIcon(activity.action)
                return (
                  <div
                    key={activity._id}
                    className="flex items-start gap-4 p-4 rounded-xl bg-[#1A1528]/40 backdrop-blur-sm border border-white/5 hover:border-white/10 hover:bg-[#1A1528]/60 transition-all duration-200 group"
                  >
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 border border-white/10 shadow-sm"
                      style={{
                        backgroundColor: `${color}15`,
                        borderColor: `${color}30`,
                      }}
                    >
                      <Icon className="w-5 h-5" style={{ color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white mb-2 leading-relaxed">
                        {formatActivityMessage(activity)}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-white/50">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{getTimeAgo(activity.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
