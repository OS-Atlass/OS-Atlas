"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import Link from "next/link"
import { backgroundPrefetchStatistics } from "@/lib/statisticsPrefetch"
import { backgroundPrefetchWishlist } from "@/lib/wishlistPrefetch"
import { backgroundPrefetchShowcase } from "@/lib/showcasePrefetch"
import { backgroundPrefetchOrganizations } from "@/lib/organizationsPrefetch"
import { backgroundPrefetchAnalytics } from "@/lib/analyticsPrefetch"
import { backgroundPrefetchAlerts } from "@/lib/alertsPrefetch"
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
} from "lucide-react"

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

  useEffect(() => {
    // Load cached dashboard stats immediately for instant display
    const cachedStats = getCachedDashboardStats()
    if (cachedStats) {
      console.log("📊 Loading dashboard stats from cache")
      setStats(cachedStats)
      setLoading(false)
    }

    if (authLoading) {
      return
    }

    if (isAuthenticated) {
      loadDashboardStats()

      // Start prefetching all dashboard data in background immediately (no delay)
      const token = localStorage.getItem("auth_token")
      if (token) {
        // Use requestIdleCallback for non-blocking prefetch
        if ("requestIdleCallback" in window) {
          requestIdleCallback(
            () => {
              backgroundPrefetchStatistics()
              backgroundPrefetchWishlist(token)
              backgroundPrefetchShowcase(token)
              backgroundPrefetchOrganizations()
              backgroundPrefetchAnalytics(token)
              backgroundPrefetchAlerts(token)
            },
            { timeout: 2000 }
          )
        } else {
          setTimeout(() => {
            backgroundPrefetchStatistics()
            backgroundPrefetchWishlist(token)
            backgroundPrefetchShowcase(token)
            backgroundPrefetchOrganizations()
            backgroundPrefetchAnalytics(token)
            backgroundPrefetchAlerts(token)
          }, 500)
        }
      }
    } else {
      setLoading(false)
    }
  }, [isAuthenticated, authLoading])

  const loadDashboardStats = async () => {
    const token = localStorage.getItem("auth_token")
    if (!token) return

    try {
      // Check if we already have cached data loaded
      const cachedStats = getCachedDashboardStats()
      if (cachedStats && (stats.wishlistCount > 0 || stats.alertsCount > 0)) {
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
        console.log("📊 Loading dashboard stats from cache")
        setStats(cachedStats)
        setLoading(false)
        return
      }

      // If no cache, show loading and fetch data
      if (!cachedStats) {
        setLoading(true)
      }

      const freshStats = await fetchDashboardStats(token)
      setStats(freshStats)
    } catch (error) {
      console.error("Error loading dashboard stats:", error)
    } finally {
      setLoading(false)
    }
  }

  const quickLinks = [
    {
      name: "Organizations",
      href: "/dashboard/organizations",
      icon: Building2,
      description: "Explore and discover organizations",
      color: "from-blue-500/20 to-blue-600/20",
      borderColor: "border-blue-500/30",
      hoverColor: "hover:border-blue-500/50",
    },
    {
      name: "Programs",
      href: "/dashboard/programs",
      icon: GitCompare,
      description: "Compare different programs",
      color: "from-purple-500/20 to-purple-600/20",
      borderColor: "border-purple-500/30",
      hoverColor: "hover:border-purple-500/50",
    },
    {
      name: "Timeline",
      href: "/dashboard/timeline",
      icon: Calendar,
      description: "View program timelines",
      color: "from-green-500/20 to-green-600/20",
      borderColor: "border-green-500/30",
      hoverColor: "hover:border-green-500/50",
    },
    {
      name: "Analytics",
      href: "/dashboard/analytics",
      icon: TrendingUp,
      description: "View your analytics",
      color: "from-orange-500/20 to-orange-600/20",
      borderColor: "border-orange-500/30",
      hoverColor: "hover:border-orange-500/50",
    },
    {
      name: "Wishlist",
      href: "/dashboard/wishlist",
      icon: Heart,
      description: "Manage your saved organizations",
      color: "from-pink-500/20 to-pink-600/20",
      borderColor: "border-pink-500/30",
      hoverColor: "hover:border-pink-500/50",
    },
    {
      name: "Showcase",
      href: "/dashboard/showcase",
      icon: Award,
      description: "Browse showcase projects",
      color: "from-yellow-500/20 to-yellow-600/20",
      borderColor: "border-yellow-500/30",
      hoverColor: "hover:border-yellow-500/50",
    },
    {
      name: "Mentors",
      href: "/dashboard/mentors",
      icon: Users,
      description: "Find and book mentoring sessions",
      color: "from-indigo-500/20 to-indigo-600/20",
      borderColor: "border-indigo-500/30",
      hoverColor: "hover:border-indigo-500/50",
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
            <h1 className="text-4xl font-bold mb-3">
              <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
                Welcome back{user ? `, ${user.username}` : ""}!
              </span>
            </h1>
            <p className="text-lg text-white/70">
              Manage your open source journey and track your progress
            </p>
          </div>

          {/* Stats Cards */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-6 animate-pulse"
                >
                  <div className="h-4 bg-white/10 rounded w-1/2 mb-4"></div>
                  <div className="h-8 bg-white/10 rounded w-1/3"></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <Link
                href="/dashboard/wishlist"
                className="bg-gradient-to-br from-[#271E37]/60 to-[#533F67]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-6 hover:border-[#8A6FA0]/50 transition-all group"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-pink-500/20 rounded-lg">
                    <Heart className="w-6 h-6 text-pink-400" />
                  </div>
                  <ArrowRight className="w-5 h-5 text-white/50 group-hover:text-white/80 group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="text-white/70 text-sm font-medium mb-2">
                  Wishlist
                </h3>
                <p className="text-3xl font-bold text-white">
                  {stats.wishlistCount}
                </p>
                <p className="text-white/50 text-xs mt-1">
                  Saved organizations
                </p>
              </Link>

              <Link
                href="/dashboard/settings/alerts"
                className="bg-gradient-to-br from-[#271E37]/60 to-[#533F67]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-6 hover:border-[#8A6FA0]/50 transition-all group"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-blue-500/20 rounded-lg">
                    <Bell className="w-6 h-6 text-blue-400" />
                  </div>
                  <ArrowRight className="w-5 h-5 text-white/50 group-hover:text-white/80 group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="text-white/70 text-sm font-medium mb-2">
                  Email Alerts
                </h3>
                <p className="text-3xl font-bold text-white">
                  {stats.alertsCount}
                </p>
                <p className="text-white/50 text-xs mt-1">Active alerts</p>
              </Link>

              <div className="bg-gradient-to-br from-[#271E37]/60 to-[#533F67]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-green-500/20 rounded-lg">
                    <Target className="w-6 h-6 text-green-400" />
                  </div>
                </div>
                <h3 className="text-white/70 text-sm font-medium mb-2">
                  Your Progress
                </h3>
                <p className="text-3xl font-bold text-white">Active</p>
                <p className="text-white/50 text-xs mt-1">Keep exploring!</p>
              </div>
            </div>
          )}

          {/* Quick Links */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-6">Quick Access</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {quickLinks.map((link) => {
                const Icon = link.icon
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`group bg-gradient-to-br ${link.color} backdrop-blur-md border ${link.borderColor} ${link.hoverColor} rounded-xl p-6 transition-all hover:shadow-lg hover:shadow-[#8A6FA0]/20`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div
                        className={`p-3 bg-gradient-to-br ${link.color} rounded-lg`}
                      >
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <ArrowRight className="w-5 h-5 text-white/50 group-hover:text-white/80 group-hover:translate-x-1 transition-all" />
                    </div>
                    <h3 className="text-white font-semibold text-lg mb-2">
                      {link.name}
                    </h3>
                    <p className="text-white/60 text-sm">{link.description}</p>
                  </Link>
                )
              })}
            </div>
          </div>

          {/* Getting Started Section */}
          <div className="bg-gradient-to-br from-[#271E37]/60 to-[#533F67]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-8">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-[#8A6FA0]/20 rounded-lg flex-shrink-0">
                <BookOpen className="w-6 h-6 text-[#B899D6]" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-white mb-2">
                  Getting Started
                </h3>
                <p className="text-white/70 mb-4">
                  New to OS Atlas? Here are some steps to get you started:
                </p>
                <ul className="space-y-2 text-white/70">
                  <li className="flex items-start gap-2">
                    <span className="text-[#B899D6] mt-1">•</span>
                    <span>
                      Explore organizations by program (GSoC, LFX, SoB, ESoC)
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#B899D6] mt-1">•</span>
                    <span>
                      Add organizations to your wishlist for easy access
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#B899D6] mt-1">•</span>
                    <span>
                      Set up email alerts to stay updated on deadlines
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#B899D6] mt-1">•</span>
                    <span>
                      Compare programs and organizations to find the best fit
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
