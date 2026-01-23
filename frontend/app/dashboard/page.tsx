"use client"

import { useState, useEffect, useRef } from "react"
import { useAuth } from "@/contexts/AuthContext"
import Link from "next/link"
import { backgroundPrefetchStatistics } from "@/lib/statisticsPrefetch"
import { backgroundPrefetchOrganizations } from "@/lib/organizationsPrefetch"
import {
  getCachedDashboardStats,
  fetchDashboardStats,
  loadDashboardStatsCache,
} from "@/lib/dashboardPrefetch"
import { loadWishlistCache } from "@/lib/wishlistPrefetch"
import {
  Building2,
  Calendar,
  GitCompare,
  TrendingUp,
  Heart,
  Award,
  Users,
  ArrowRight,
  Zap,
  Target,
  BookOpen,
} from "lucide-react"
import { logger } from "@/lib/logger"
import { TrialPopup } from "@/components/TrialPopup"
import { getEffectivePlan, isTrialActive } from "@/lib/featureAccess"

interface DashboardStats {
  wishlistCount: number
  alertsCount: number
  contributingOrgsCount: number
  upcomingSessionsCount: number
  recentActivity?: unknown[]
}

export default function DashboardPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const [showTrialPopup, setShowTrialPopup] = useState(false)
  // Unused state removed
  const [stats, setStats] = useState<DashboardStats>(() => {
    const cached = getCachedDashboardStats()
    if (cached) {
      return cached
    }
    return {
      wishlistCount: 0,
      alertsCount: 0,
      contributingOrgsCount: 0,
      upcomingSessionsCount: 0,
    }
  })

  const [daysLeft, setDaysLeft] = useState(0)

  useEffect(() => {
    if (user && isTrialActive(user) && user.trialEndDate) {
      setTimeout(() => {
        setDaysLeft(
          Math.ceil(
            (new Date(user.trialEndDate!).getTime() - Date.now()) /
              (1000 * 60 * 60 * 24)
          )
        )
      }, 0)
    }
  }, [user])

  // Loading state removed as it was unused

  // Use ref to avoid callback recreation on stats changes
  const statsRef = useRef(stats)

  useEffect(() => {
    statsRef.current = stats
  }, [stats])

  useEffect(() => {
    if (authLoading || !isAuthenticated) {
      return
    }

    // Check if user should see trial popup
    // Show to all users except those with premium plan, and only if trial hasn't been used
    // Since we removed subscriptionPlan, all non-trial users are considered as free tier
    // Show popup every time if trial hasn't been used (don't rely on localStorage)
    if (user && !user.trialUsed) {
      // Show popup after a short delay for better UX
      const timer = setTimeout(() => {
        setShowTrialPopup(true)
      }, 1000)
      return () => clearTimeout(timer)
    }

    const loadStats = async () => {
      const token = localStorage.getItem("auth_token")
      if (!token) return

      try {
        // Check if we already have cached data loaded
        const cachedStats = getCachedDashboardStats()
        if (
          cachedStats &&
          (statsRef.current.wishlistCount > 0 ||
            statsRef.current.contributingOrgsCount > 0)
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

        // State is already initialized from cache, so we can skip any synchronous update here.

        // If no cache, don't show loading - fetch in background
        const freshStats = await fetchDashboardStats(token)

        // Override/Sync with wishlist cache if available to ensure consistency
        const wishlistCache = loadWishlistCache()
        if (wishlistCache) {
          freshStats.wishlistCount = wishlistCache.wishlist.length
        }

        setStats(freshStats)
      } catch (error) {
        logger.error("Error loading dashboard stats", error)
      }
    }

    // Load dashboard stats in background (non-blocking)
    loadStats()

    // Minimal prefetching
    const token = localStorage.getItem("auth_token")
    if (token) {
      if ("requestIdleCallback" in window) {
        requestIdleCallback(
          () => {
            backgroundPrefetchStatistics()
            backgroundPrefetchOrganizations()
          },
          { timeout: 5000 }
        )
      }
    }
  }, [isAuthenticated, authLoading, user])

  const quickLinks = [
    // ... kept same ...
    {
      name: "Organizations",
      href: "/dashboard/organizations",
      icon: Building2,
      description: "Explore and discover organizations",
      color: "blue",
    },
    {
      name: "Programs",
      href: "/dashboard/programs",
      icon: GitCompare,
      description: "Compare different programs",
      color: "purple",
    },
    {
      name: "Timeline",
      href: "/dashboard/timeline",
      icon: Calendar,
      description: "View program timelines",
      color: "green",
    },
    {
      name: "Analytics",
      href: "/dashboard/analytics",
      icon: TrendingUp,
      description: "View your analytics",
      color: "orange",
    },
    {
      name: "Wishlist",
      href: "/dashboard/wishlist",
      icon: Heart,
      description: "Manage your saved organizations",
      color: "pink",
    },
    {
      name: "Showcase",
      href: "/dashboard/showcase",
      icon: Award,
      description: "Browse showcase projects",
      color: "yellow",
    },
    {
      name: "Mentors",
      href: "/dashboard/mentors",
      icon: Users,
      description: "Find and book mentoring sessions",
      color: "indigo",
    },
  ]

  const handleCloseTrialPopup = () => {
    setShowTrialPopup(false)
    // Don't set dismissal flag since we want to show again if trialUsed is still false
    // Only the activate-trial action should prevent showing again
  }

  return (
    <div className="min-h-screen bg-black relative overflow-hidden font-sans text-white">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-500/10 blur-[120px] rounded-full opacity-30" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-purple-500/10 blur-[120px] rounded-full opacity-30" />
      </div>

      <div className="relative z-[50] w-full px-6 lg:px-12 py-10">
        {!authLoading && !isAuthenticated ? (
          // ... login/signup block ...
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center max-w-md w-full bg-neutral-900/50 backdrop-blur-xl border border-white/10 p-8 rounded-3xl">
              <div className="text-6xl mb-6">🔒</div>
              <h2 className="text-3xl font-bold text-white mb-4">
                Access Restricted
              </h2>
              <p className="text-zinc-400 mb-8 text-base">
                Please sign in to view your dashboard and track your progress.
              </p>
              <div className="flex items-center justify-center gap-4">
                <Link
                  href="/login?redirect=/dashboard"
                  className="px-6 py-2.5 bg-white text-black hover:bg-zinc-200 rounded-full font-medium transition-all"
                >
                  Log In
                </Link>
                <Link
                  href="/signup?redirect=/dashboard"
                  className="px-6 py-2.5 bg-transparent border border-white/20 hover:bg-white/5 text-white rounded-full font-medium transition-all"
                >
                  Sign Up
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Trial Popup */}
            <TrialPopup open={showTrialPopup} onClose={handleCloseTrialPopup} />

            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div>
                <p className="text-sm font-medium text-cyan-400 mb-2 uppercase tracking-wider">
                  Overview
                </p>
                <h1 className="text-4xl md:text-5xl font-bold text-white mb-2">
                  Welcome back,{" "}
                  <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                    {user?.username}!
                  </span>
                </h1>
                <p className="text-zinc-400 max-w-xl">
                  Track your open source journey, manage alerts, and explore new
                  opportunities.
                </p>
              </div>

              {user && getEffectivePlan(user) !== "free" && (
                <div className="flex items-center gap-3 px-4 py-2 bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border border-blue-500/20 rounded-full backdrop-blur-md">
                  <Zap className="w-4 h-4 text-cyan-400" />
                  <div className="flex flex-col items-end">
                    <span className="text-sm font-bold text-cyan-300 uppercase tracking-wide leading-none">
                      {getEffectivePlan(user)}{" "}
                      {isTrialActive(user) ? "(Trial)" : ""} Plan
                    </span>
                    {(user.subscriptionExpiry || isTrialActive(user)) && (
                      <span className="text-[10px] text-zinc-400 font-medium">
                        {isTrialActive(user)
                          ? `${daysLeft} days left`
                          : user.subscriptionExpiry
                            ? `Expires ${new Date(user.subscriptionExpiry).toLocaleDateString()}`
                            : ""}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
              {/* Card 1: Saved Organizations */}
              <Link
                href="/dashboard/wishlist"
                className="group relative overflow-hidden bg-neutral-900/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 transition-all duration-300 hover:border-pink-500/30 hover:bg-neutral-900/80"
              >
                <div className="absolute top-0 right-0 p-20 bg-pink-500/5 blur-[60px] rounded-full group-hover:bg-pink-500/10 transition-colors" />
                <div className="relative z-10 flex flex-col h-full">
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-3 rounded-xl bg-pink-500/10 border border-pink-500/20 text-pink-400">
                      <Heart className="w-6 h-6" />
                    </div>
                    <ArrowRight className="w-5 h-5 text-zinc-600 group-hover:text-pink-400 group-hover:translate-x-1 transition-all" />
                  </div>
                  <div className="mt-auto">
                    <p className="text-4xl font-bold text-white mb-1">
                      {stats.wishlistCount}
                    </p>
                    <p className="text-sm text-zinc-400 font-medium">
                      Saved Organizations
                    </p>
                  </div>
                </div>
              </Link>

              {/* Card 2: Active Contributing Orgs */}
              <Link
                href="/dashboard/analytics"
                className="group relative overflow-hidden bg-neutral-900/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 transition-all duration-300 hover:border-cyan-500/30 hover:bg-neutral-900/80"
              >
                <div className="absolute top-0 right-0 p-20 bg-cyan-500/5 blur-[60px] rounded-full group-hover:bg-cyan-500/10 transition-colors" />
                <div className="relative z-10 flex flex-col h-full">
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                      <Target className="w-6 h-6" />
                    </div>
                    <ArrowRight className="w-5 h-5 text-zinc-600 group-hover:text-cyan-400 group-hover:translate-x-1 transition-all" />
                  </div>
                  <div className="mt-auto">
                    <p className="text-4xl font-bold text-white mb-1">
                      {stats.contributingOrgsCount}
                    </p>
                    <p className="text-sm text-zinc-400 font-medium">
                      Active Contributing Orgs
                    </p>
                  </div>
                </div>
              </Link>

              {/* Card 3: Upcoming Sessions */}
              <Link
                href="/dashboard/mentors"
                className="group relative overflow-hidden bg-neutral-900/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 transition-all duration-300 hover:border-fuchsia-500/30 hover:bg-neutral-900/80"
              >
                <div className="absolute top-0 right-0 p-20 bg-fuchsia-500/5 blur-[60px] rounded-full group-hover:bg-fuchsia-500/10 transition-colors" />
                <div className="relative z-10 flex flex-col h-full">
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-3 rounded-xl bg-fuchsia-500/10 border border-fuchsia-500/20 text-fuchsia-400">
                      <Calendar className="w-6 h-6" />
                    </div>
                    <ArrowRight className="w-5 h-5 text-zinc-600 group-hover:text-fuchsia-400 group-hover:translate-x-1 transition-all" />
                  </div>
                  <div className="mt-auto">
                    <p className="text-4xl font-bold text-white mb-1">
                      {stats.upcomingSessionsCount}
                    </p>
                    <p className="text-sm text-zinc-400 font-medium">
                      Upcoming Sessions
                    </p>
                  </div>
                </div>
              </Link>
            </div>

            {/* Quick Access */}
            <div className="mb-12">
              <h2 className="text-xl font-bold text-white mb-6">
                Quick Actions
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {quickLinks.map((link) => {
                  const Icon = link.icon
                  // Map colors to tailwind classes dynamically
                  const colorMap: Record<
                    string,
                    {
                      bg: string
                      text: string
                      border: string
                      hoverBorder: string
                    }
                  > = {
                    blue: {
                      bg: "bg-blue-500/10",
                      text: "text-blue-400",
                      border: "border-blue-500/20",
                      hoverBorder: "hover:border-blue-500/40",
                    },
                    purple: {
                      bg: "bg-purple-500/10",
                      text: "text-purple-400",
                      border: "border-purple-500/20",
                      hoverBorder: "hover:border-purple-500/40",
                    },
                    green: {
                      bg: "bg-green-500/10",
                      text: "text-green-400",
                      border: "border-green-500/20",
                      hoverBorder: "hover:border-green-500/40",
                    },
                    orange: {
                      bg: "bg-orange-500/10",
                      text: "text-orange-400",
                      border: "border-orange-500/20",
                      hoverBorder: "hover:border-orange-500/40",
                    },
                    pink: {
                      bg: "bg-pink-500/10",
                      text: "text-pink-400",
                      border: "border-pink-500/20",
                      hoverBorder: "hover:border-pink-500/40",
                    },
                    yellow: {
                      bg: "bg-yellow-500/10",
                      text: "text-yellow-400",
                      border: "border-yellow-500/20",
                      hoverBorder: "hover:border-yellow-500/40",
                    },
                    indigo: {
                      bg: "bg-indigo-500/10",
                      text: "text-indigo-400",
                      border: "border-indigo-500/20",
                      hoverBorder: "hover:border-indigo-500/40",
                    },
                  }
                  const colors = colorMap[link.color] || colorMap.blue

                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`group bg-neutral-900/30 border border-white/5 rounded-xl p-4 transition-all duration-300 hover:bg-neutral-900/60 ${colors.hoverBorder} hover:shadow-lg`}
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className={`p-2.5 rounded-lg ${colors.bg} ${colors.text} border ${colors.border}`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-base font-semibold text-zinc-200 group-hover:text-white transition-colors">
                            {link.name}
                          </h3>
                          <p className="text-xs text-zinc-500 group-hover:text-zinc-400 line-clamp-1">
                            {link.description}
                          </p>
                        </div>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </div>

            {/* Getting Started / Footer Area */}
            <div className="relative overflow-hidden bg-gradient-to-r from-teal-900/20 to-emerald-900/20 border border-teal-500/20 rounded-3xl p-8 md:p-12">
              <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-teal-500/10 blur-[80px] rounded-full" />

              <div className="relative z-10 max-w-2xl">
                <div className="flex items-center gap-2 mb-4">
                  <BookOpen className="w-5 h-5 text-teal-400" />
                  <span className="text-sm font-bold text-teal-400 uppercase tracking-widest">
                    Getting Started
                  </span>
                </div>
                <h3 className="text-2xl md:text-3xl font-bold text-white mb-4">
                  Ready to start your journey?
                </h3>
                <p className="text-zinc-400 mb-8 leading-relaxed">
                  Explore organizations, save your favorites, and begin
                  contributing to open source projects that match your skills.
                </p>

                <div className="flex flex-wrap gap-3">
                  {[
                    "Explore Organizations",
                    "Add to Wishlist",
                    "Compare Programs",
                    "Track Progress",
                  ].map((step, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 px-4 py-2 bg-black/40 border border-white/5 rounded-full text-sm text-zinc-300"
                    >
                      <span className="flex items-center justify-center w-5 h-5 rounded-full bg-teal-500/20 text-teal-400 text-xs font-bold">
                        {i + 1}
                      </span>
                      {step}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
