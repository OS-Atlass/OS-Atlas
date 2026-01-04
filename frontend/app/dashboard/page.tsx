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
  Users,
  ArrowRight,
} from "lucide-react"
import { logger } from "@/lib/logger"
import { DashboardStatsGrid } from "@/components/dashboard/DashboardStatsGrid"
import { ActivityChart } from "@/components/dashboard/ActivityChart"
import { RecentActivityFeed } from "@/components/dashboard/RecentActivityFeed"
import { RecommendedOrganizations } from "@/components/dashboard/RecommendedOrganizations"
import { fetchUserActivities, UserActivity } from "@/lib/api"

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
  const [activities, setActivities] = useState<UserActivity[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingActivities, setLoadingActivities] = useState(true)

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
      const freshStats = await fetchDashboardStats(token)
      setStats(freshStats)
    } catch (error) {
      logger.error("Error loading dashboard stats", error)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadActivities = useCallback(async () => {
    const token = localStorage.getItem("auth_token")
    if (!token) return

    try {
      setLoadingActivities(true)
      const data = await fetchUserActivities(token, 50)
      setActivities(data.activities || [])
    } catch (error) {
      console.error("Failed to load activities", error)
    } finally {
      setLoadingActivities(false)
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
      loadActivities()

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
      setLoadingActivities(false)
    }
  }, [isAuthenticated, authLoading, loadDashboardStats, loadActivities])

  const quickLinks = [
    {
      name: "Organizations",
      href: "/dashboard/organizations",
      icon: Building2,
      description: "Explore and discover organizations",
    },
    {
      name: "Programs",
      href: "/dashboard/programs",
      icon: GitCompare,
      description: "Compare different programs",
    },
    {
      name: "Timeline",
      href: "/dashboard/timeline",
      icon: Calendar,
      description: "View program timelines",
    },
    {
      name: "Analytics",
      href: "/dashboard/analytics",
      icon: TrendingUp,
      description: "View your analytics",
    },
    {
      name: "Showcase",
      href: "/dashboard/showcase",
      icon: Award,
      description: "Browse showcase projects",
    },
    {
      name: "Mentors",
      href: "/dashboard/mentors",
      icon: Users,
      description: "Find and book mentoring sessions",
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Welcome Section */}
          <div className="mb-8">
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight mb-3 text-white">
              Welcome back{user ? `, ${user.username}` : ""}!
            </h1>
            <p className="text-lg text-zinc-400 font-medium">
              Here's what's happening with your open source journey
            </p>
          </div>

          {/* Stats Grid */}
          <DashboardStatsGrid
            stats={stats}
            activityCount={activities.length}
            loading={loading || loadingActivities}
          />

          {/* Main Dashboard Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            {/* Left Column: Chart */}
            <div className="lg:col-span-2">
              <ActivityChart
                activities={activities}
                loading={loadingActivities}
              />
            </div>

            {/* Right Column: Recent Activity */}
            <div className="lg:col-span-1">
              <RecentActivityFeed
                activities={activities.slice(0, 10)}
                loading={loadingActivities}
              />
            </div>
          </div>

          {/* Recommended Organizations & Quick Links */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            {/* Recommended Organizations */}
            <div className="lg:col-span-2">
              <RecommendedOrganizations />
            </div>

            {/* Quick Access */}
            <div className="lg:col-span-1">
              <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-3xl p-6 h-full flex flex-col">
                <h3 className="text-xl font-bold text-white mb-6">
                  Quick Access
                </h3>
                <div className="grid grid-cols-1 gap-4 flex-1">
                  {quickLinks.slice(0, 4).map((link) => {
                    const Icon = link.icon
                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        className="group flex items-center gap-4 p-3 rounded-xl hover:bg-zinc-800/50 transition-all border border-transparent hover:border-zinc-700/50"
                      >
                        <div className="p-2 bg-zinc-800/50 rounded-lg group-hover:bg-purple-500/10 group-hover:text-purple-400 transition-colors">
                          <Icon className="w-5 h-5 text-zinc-400 group-hover:text-purple-400" />
                        </div>
                        <div className="flex-1">
                          <h4 className="text-white font-medium text-sm">
                            {link.name}
                          </h4>
                          <p className="text-zinc-500 text-xs">
                            {link.description}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-white group-hover:translate-x-1 transition-all" />
                      </Link>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
