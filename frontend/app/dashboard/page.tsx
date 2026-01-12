"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { useAuth } from "@/contexts/AuthContext"
import Link from "next/link"
import { backgroundPrefetchStatistics } from "@/lib/statisticsPrefetch"
import { backgroundPrefetchOrganizations } from "@/lib/organizationsPrefetch"
import {
  getCachedDashboardStats,
  fetchDashboardStats,
  loadDashboardStatsCache,
} from "@/lib/dashboardPrefetch"
import {
  Building2,
  Calendar,
  GitCompare,
  Award,
  TrendingUp,
  Heart,
  Bell,
  ArrowRight,
  BookOpen,
  Target,
  Users,
  Zap,
} from "lucide-react"
import { logger } from "@/lib/logger"

interface DashboardStats {
  wishlistCount: number
  alertsCount: number
  recentActivity?: unknown[]
}

export default function DashboardPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const [stats, setStats] = useState<DashboardStats>({
    wishlistCount: 0,
    alertsCount: 0,
  })
  const [loading, setLoading] = useState(true)

  // Use ref to avoid callback recreation on stats changes
  const statsRef = useRef(stats)
  statsRef.current = stats

  const loadDashboardStats = useCallback(async () => {
    const token = localStorage.getItem("auth_token")
    if (!token) return

    try {
      // Check if we already have cached data loaded
      const cachedStats = getCachedDashboardStats()
      if (
        cachedStats &&
        (statsRef.current.wishlistCount > 0 || statsRef.current.alertsCount > 0)
      ) {
        // We already have cache loaded, just check if we need background refresh
        const cacheAge =
          Date.now() - (loadDashboardStatsCache()?.timestamp || 0)
        if (cacheAge > 2.5 * 60 * 1000) {
          // 2.5 minutes
          console.log("🔄 Background refreshing dashboard stats")
          fetchDashboardStats(token)
            .then((freshStats) => {
              setStats(freshStats)
            })
            .catch((err) =>
              console.warn("Background dashboard stats refresh failed:", err)
            )
        }
        return
      }

      // If we have cache but no stats loaded yet, load from cache
      if (cachedStats) {
        logger.debug("Loading dashboard stats from cache")
        setStats(cachedStats)
        setLoading(false)
        return
      }

      // If no cache, don't show loading - fetch in background
      // This prevents the loading spinner and shows UI immediately

      const freshStats = await fetchDashboardStats(token)
      setStats(freshStats)
    } catch (error) {
      logger.error("Error loading dashboard stats", error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Load cached dashboard stats immediately for instant display
    const cachedStats = getCachedDashboardStats()
    if (cachedStats) {
      logger.debug("Loading dashboard stats from cache")
      setStats(cachedStats)
      setLoading(false)
    } else {
      // If no cache, show loading but don't block UI
      setLoading(false) // Show UI immediately, load data in background
    }

    if (authLoading) {
      return
    }

    if (isAuthenticated) {
      // Load dashboard stats in background (non-blocking)
      loadDashboardStats()

      // Minimal prefetching - let AuthContext handle the rest
      const token = localStorage.getItem("auth_token")
      if (token && !cachedStats) {
        // Only prefetch if we don't have cached data
        // Use requestIdleCallback for truly non-blocking prefetch
        if ("requestIdleCallback" in window) {
          requestIdleCallback(
            () => {
              // Only prefetch the most critical data
              backgroundPrefetchStatistics()
              backgroundPrefetchOrganizations()
            },
            { timeout: 5000 } // Longer timeout to avoid blocking
          )
        }
      }
    } else {
      setLoading(false)
    }
  }, [isAuthenticated, authLoading, loadDashboardStats])

  const quickLinks = [
    {
      name: "Organizations",
      href: "/dashboard/organizations",
      icon: Building2,
      description: "Explore and discover organizations",
      gradientClass:
        "bg-gradient-to-br from-blue-500/[0.15] via-black to-black",
      borderClass: "hover:border-blue-500/30",
      shadowClass: "hover:shadow-blue-500/10",
      iconBgClass: "bg-blue-500/5 group-hover:bg-blue-500/10",
      iconBorderClass: "border-white/5 group-hover:border-blue-500/20",
      iconColorClass: "text-zinc-400 group-hover:text-blue-400",
      arrowColorClass: "text-zinc-700 group-hover:text-blue-400/50",
      glowClass: "from-blue-500/[0.1]",
    },
    {
      name: "Programs",
      href: "/dashboard/programs",
      icon: GitCompare,
      description: "Compare different programs",
      gradientClass:
        "bg-gradient-to-br from-purple-500/[0.15] via-black to-black",
      borderClass: "hover:border-purple-500/30",
      shadowClass: "hover:shadow-purple-500/10",
      iconBgClass: "bg-purple-500/5 group-hover:bg-purple-500/10",
      iconBorderClass: "border-white/5 group-hover:border-purple-500/20",
      iconColorClass: "text-zinc-400 group-hover:text-purple-400",
      arrowColorClass: "text-zinc-700 group-hover:text-purple-400/50",
      glowClass: "from-purple-500/[0.1]",
    },
    {
      name: "Timeline",
      href: "/dashboard/timeline",
      icon: Calendar,
      description: "View program timelines",
      gradientClass:
        "bg-gradient-to-br from-green-500/[0.15] via-black to-black",
      borderClass: "hover:border-green-500/30",
      shadowClass: "hover:shadow-green-500/10",
      iconBgClass: "bg-green-500/5 group-hover:bg-green-500/10",
      iconBorderClass: "border-white/5 group-hover:border-green-500/20",
      iconColorClass: "text-zinc-400 group-hover:text-green-400",
      arrowColorClass: "text-zinc-700 group-hover:text-green-400/50",
      glowClass: "from-green-500/[0.1]",
    },
    {
      name: "Analytics",
      href: "/dashboard/analytics",
      icon: TrendingUp,
      description: "View your analytics",
      gradientClass:
        "bg-gradient-to-br from-orange-500/[0.15] via-black to-black",
      borderClass: "hover:border-orange-500/30",
      shadowClass: "hover:shadow-orange-500/10",
      iconBgClass: "bg-orange-500/5 group-hover:bg-orange-500/10",
      iconBorderClass: "border-white/5 group-hover:border-orange-500/20",
      iconColorClass: "text-zinc-400 group-hover:text-orange-400",
      arrowColorClass: "text-zinc-700 group-hover:text-orange-400/50",
      glowClass: "from-orange-500/[0.1]",
    },
    {
      name: "Wishlist",
      href: "/dashboard/wishlist",
      icon: Heart,
      description: "Manage your saved organizations",
      gradientClass:
        "bg-gradient-to-br from-pink-500/[0.15] via-black to-black",
      borderClass: "hover:border-pink-500/30",
      shadowClass: "hover:shadow-pink-500/10",
      iconBgClass: "bg-pink-500/5 group-hover:bg-pink-500/10",
      iconBorderClass: "border-white/5 group-hover:border-pink-500/20",
      iconColorClass: "text-zinc-400 group-hover:text-pink-400",
      arrowColorClass: "text-zinc-700 group-hover:text-pink-400/50",
      glowClass: "from-pink-500/[0.1]",
    },
    {
      name: "Showcase",
      href: "/dashboard/showcase",
      icon: Award,
      description: "Browse showcase projects",
      gradientClass:
        "bg-gradient-to-br from-yellow-500/[0.15] via-black to-black",
      borderClass: "hover:border-yellow-500/30",
      shadowClass: "hover:shadow-yellow-500/10",
      iconBgClass: "bg-yellow-500/5 group-hover:bg-yellow-500/10",
      iconBorderClass: "border-white/5 group-hover:border-yellow-500/20",
      iconColorClass: "text-zinc-400 group-hover:text-yellow-400",
      arrowColorClass: "text-zinc-700 group-hover:text-yellow-400/50",
      glowClass: "from-yellow-500/[0.1]",
    },
    {
      name: "Mentors",
      href: "/dashboard/mentors",
      icon: Users,
      description: "Find and book mentoring sessions",
      gradientClass:
        "bg-gradient-to-br from-indigo-500/[0.15] via-black to-black",
      borderClass: "hover:border-indigo-500/30",
      shadowClass: "hover:shadow-indigo-500/10",
      iconBgClass: "bg-indigo-500/5 group-hover:bg-indigo-500/10",
      iconBorderClass: "border-white/5 group-hover:border-indigo-500/20",
      iconColorClass: "text-zinc-400 group-hover:text-indigo-400",
      arrowColorClass: "text-zinc-700 group-hover:text-indigo-400/50",
      glowClass: "from-indigo-500/[0.1]",
    },
  ]

  return (
    <>
      {/* Main Content */}
      {!authLoading && !isAuthenticated ? (
        <div className="flex items-center justify-center min-h-[calc(100vh-120px)]">
          <div className="text-center max-w-md w-full">
            <div className="text-6xl mb-6">🔒</div>
            <h2 className="text-3xl font-bold text-white mb-4">
              Please log in to access your dashboard
            </h2>
            <p className="text-white/70 mb-8 text-base">
              Sign in to view your personalized dashboard and manage your open
              source journey
            </p>
            <div className="flex items-center justify-center gap-4">
              <Link
                href="/login?redirect=/dashboard"
                className="px-6 py-2.5 bg-[#8A6FA0] hover:bg-[#8A6FA0]/90 text-white rounded-lg font-medium transition-all"
              >
                Log In
              </Link>
              <Link
                href="/signup?redirect=/dashboard"
                className="px-6 py-2.5 bg-white hover:bg-white/90 text-[#533F67] rounded-lg font-medium transition-all"
              >
                Sign Up
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="w-full px-6 lg:px-12 py-8">
          {/* Welcome Section */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <div>
              <h1 className="flex flex-col md:flex-row md:items-end gap-3 md:gap-4 mb-3">
                <span className="font-[family-name:var(--font-montserrat)] text-xl md:text-2xl text-zinc-500 font-bold tracking-[0.3em] uppercase mb-1 md:mb-2">
                  {user &&
                    (new Date().getTime() - new Date(user.createdAt).getTime()) /
                    1000 <
                    300
                    ? "Welcome"
                    : "Welcome back"}
                </span>
                <span className="hidden md:inline-block h-[2px] w-8 md:w-16 bg-cyan-500 mb-2.5 animate-pulse shadow-[0_0_10px_rgba(6,182,212,0.5)]"></span>
                <span className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-white via-cyan-100 to-cyan-400 bg-clip-text text-transparent tracking-tight">
                  {user ? user.username : ""}!
                </span>
              </h1>
              <p className="text-lg text-zinc-400">
                Manage your open source journey and track your progress
              </p>
            </div>

            {user?.subscriptionPlan && user.subscriptionPlan !== "free" && (
              <div className="flex items-center gap-3 px-4 py-2 bg-cyan-500/10 border border-cyan-500/20 rounded-xl backdrop-blur-md animate-in fade-in slide-in-from-right-4 duration-500">
                <div className="p-1.5 bg-cyan-500/20 rounded-lg">
                  <Zap className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-cyan-400 uppercase tracking-widest">
                    {user.subscriptionPlan} Plan
                  </span>
                  <span className="text-[10px] text-zinc-500">
                    {user.subscriptionExpiry ? (
                      <>
                        Expires:{" "}
                        {new Date(user.subscriptionExpiry).toLocaleDateString()}
                      </>
                    ) : (
                      "Active"
                    )}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Stats Cards */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-gradient-to-b from-zinc-800/10 to-zinc-950/50 backdrop-blur-md border border-white/5 rounded-xl p-6 animate-pulse"
                >
                  <div className="h-4 bg-white/5 rounded w-1/2 mb-4"></div>
                  <div className="h-8 bg-white/5 rounded w-1/3"></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <Link
                href="/dashboard/wishlist"
                className="relative overflow-hidden bg-gradient-to-br from-pink-500/[0.15] via-black to-black backdrop-blur-xl border border-white/5 rounded-2xl p-6 hover:border-pink-500/20 hover:shadow-lg hover:shadow-pink-500/5 transition-all duration-300 group"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-pink-500/[0.1] via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 bg-pink-500/5 rounded-lg group-hover:bg-pink-500/10 transition-colors border border-white/5 group-hover:border-pink-500/10">
                      <Heart className="w-5 h-5 text-zinc-400 group-hover:text-pink-400 transition-colors" />
                    </div>
                    <ArrowRight className="w-4 h-4 text-zinc-700 group-hover:text-pink-400/50 group-hover:translate-x-1 transition-all" />
                  </div>
                  <h3 className="text-zinc-500 text-xs font-semibold mb-1 uppercase tracking-wider">
                    Wishlist
                  </h3>
                  <p className="text-3xl font-bold text-zinc-200 group-hover:text-white transition-colors">
                    {stats.wishlistCount}
                  </p>
                  <p className="text-zinc-600 text-[10px] mt-1 uppercase tracking-wide">
                    Saved organizations
                  </p>
                </div>
              </Link>

              <Link
                href="/dashboard/settings/alerts"
                className="relative overflow-hidden bg-gradient-to-br from-cyan-500/[0.15] via-black to-black backdrop-blur-xl border border-white/5 rounded-2xl p-6 hover:border-cyan-500/20 hover:shadow-lg hover:shadow-cyan-500/5 transition-all duration-300 group"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/[0.1] via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 bg-cyan-500/5 rounded-lg group-hover:bg-cyan-500/10 transition-colors border border-white/5 group-hover:border-cyan-500/10">
                      <Bell className="w-5 h-5 text-zinc-400 group-hover:text-cyan-400 transition-colors" />
                    </div>
                    <ArrowRight className="w-4 h-4 text-zinc-700 group-hover:text-cyan-400/50 group-hover:translate-x-1 transition-all" />
                  </div>
                  <h3 className="text-zinc-500 text-xs font-semibold mb-1 uppercase tracking-wider">
                    Email Alerts
                  </h3>
                  <p className="text-3xl font-bold text-zinc-200 group-hover:text-white transition-colors">
                    {stats.alertsCount}
                  </p>
                  <p className="text-zinc-600 text-[10px] mt-1 uppercase tracking-wide">
                    Active alerts
                  </p>
                </div>
              </Link>

              <div className="relative overflow-hidden bg-gradient-to-br from-fuchsia-500/[0.15] via-black to-black backdrop-blur-xl border border-white/5 rounded-2xl p-6 hover:border-fuchsia-500/20 hover:shadow-lg hover:shadow-fuchsia-500/5 transition-all duration-300">
                <div className="absolute inset-0 bg-gradient-to-br from-fuchsia-500/[0.1] via-transparent to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300" />
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 bg-fuchsia-500/5 rounded-lg border border-white/5 group-hover:bg-fuchsia-500/10 group-hover:border-fuchsia-500/10 transition-colors">
                      <Target className="w-5 h-5 text-zinc-400 group-hover:text-fuchsia-400 transition-colors" />
                    </div>
                  </div>
                  <h3 className="text-zinc-500 text-xs font-semibold mb-1 uppercase tracking-wider">
                    Your Progress
                  </h3>
                  <p className="text-3xl font-bold text-zinc-200">Active</p>
                  <p className="text-zinc-600 text-[10px] mt-1 uppercase tracking-wide">
                    Keep exploring!
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Quick Links */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-zinc-100 mb-6 flex items-center gap-2">
              <span className="w-1 h-6 bg-cyan-500/50 rounded-full"></span>
              Quick Access
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {quickLinks.map((link) => {
                const Icon = link.icon
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`group relative overflow-hidden ${link.gradientClass} backdrop-blur-xl border border-white/5 rounded-2xl p-5 transition-all duration-300 hover:shadow-lg ${link.shadowClass} ${link.borderClass} hover:-translate-y-1`}
                  >
                    <div
                      className={`absolute inset-0 bg-gradient-to-br ${link.glowClass} via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300`}
                    />
                    <div className="relative z-10">
                      <div className="flex items-start justify-between mb-3">
                        <div
                          className={`p-2.5 rounded-lg ${link.iconBgClass} border ${link.iconBorderClass} transition-colors`}
                        >
                          <Icon
                            className={`w-5 h-5 ${link.iconColorClass} transition-colors`}
                          />
                        </div>
                        <ArrowRight
                          className={`w-4 h-4 ${link.arrowColorClass} transition-all group-hover:translate-x-1`}
                        />
                      </div>
                      <h3 className="text-zinc-200 font-medium text-base mb-1 group-hover:text-white transition-colors">
                        {link.name}
                      </h3>
                      <p className="text-zinc-500 text-xs group-hover:text-zinc-400 transition-colors">
                        {link.description}
                      </p>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>

          {/* Getting Started Section */}
          <div className="relative overflow-hidden bg-gradient-to-br from-teal-500/[0.15] via-black to-black backdrop-blur-xl border border-white/5 rounded-2xl p-8 group transition-all duration-300 hover:border-teal-500/20">
            <div className="absolute inset-0 bg-gradient-to-br from-teal-500/[0.05] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
            <div className="flex items-start gap-5 relative z-10">
              <div className="p-3 bg-teal-500/10 rounded-xl flex-shrink-0 border border-white/5">
                <BookOpen className="w-6 h-6 text-teal-400/80" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-zinc-200 mb-2">
                  Getting Started
                </h3>
                <p className="text-zinc-400 text-sm mb-6 max-w-2xl">
                  New to OS Atlas? Here are some steps to get you started:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-white/5 border border-white/5">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-cyan-500/10 text-cyan-400 text-xs font-bold">
                      1
                    </span>
                    <span className="text-sm text-zinc-400">
                      Explore organizations
                    </span>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-white/5 border border-white/5">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-cyan-500/10 text-cyan-400 text-xs font-bold">
                      2
                    </span>
                    <span className="text-sm text-zinc-400">
                      Add to wishlist
                    </span>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-white/5 border border-white/5">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-cyan-500/10 text-cyan-400 text-xs font-bold">
                      3
                    </span>
                    <span className="text-sm text-zinc-400">Set up alerts</span>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-white/5 border border-white/5">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-cyan-500/10 text-cyan-400 text-xs font-bold">
                      4
                    </span>
                    <span className="text-sm text-zinc-400">
                      Compare programs
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
