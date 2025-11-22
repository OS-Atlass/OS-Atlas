"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { fetchAdminStats, fetchAdminSuggestions } from "@/lib/api"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import { Button } from "@/components/ui/button"
import { StatsCard } from "@/components/dashboard/StatsCard"
import { UserGrowthChart } from "@/components/dashboard/UserGrowthChart"
import { EmployeeDistributionChart } from "@/components/dashboard/EmployeeDistributionChart"
import { RecentActivityTable } from "@/components/dashboard/RecentActivityTable"
import { Settings, LogOut } from "lucide-react"

interface Activity {
  type: string
  user: {
    name: string
    avatar?: string
    initials: string
  }
  action: string
  amount: string
  date: string
}

interface AdminStats {
  overview?: {
    totalUsers?: number
    recentUsers?: number
    totalSessions?: number
    recentSessions?: number
    totalOrganizations?: number
  }
  charts?: {
    userGrowth?: Array<{ value: number }>
    sessionActivity?: Array<{ value: number }>
  }
  sessions?: {
    active?: number
    completed?: number
    cancelled?: number
  }
  users?: {
    byProvider?: Record<string, number>
  }
  recentActivity?: Activity[]
}

interface AdminUser {
  username: string
  email: string
}

export default function AdminDashboard() {
  const router = useRouter()
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null)
  const [pendingCount, setPendingCount] = useState(0)

  // Monitor inactivity - logout after 10 seconds of no activity
  useAdminInactivity()

  useEffect(() => {
    // Check for admin token
    const adminToken = localStorage.getItem("admin_token")
    const storedAdmin = localStorage.getItem("admin_user")

    if (!adminToken) {
      router.push("/pgpnsn/login")
      return
    }

    if (storedAdmin) {
      try {
        setAdminUser(JSON.parse(storedAdmin))
      } catch (e) {
        console.error("Error parsing admin user:", e)
      }
    }

    const loadStats = async () => {
      try {
        setLoading(true)
        const [statsData, suggestionsData] = await Promise.all([
          fetchAdminStats(adminToken),
          fetchAdminSuggestions(adminToken, "pending"),
        ])
        console.log("Suggestions Data:", suggestionsData)
        console.log("Pending Count:", suggestionsData.suggestions.length)
        setStats(statsData)
        setPendingCount(suggestionsData.suggestions.length)
      } catch (err: unknown) {
        console.error("Error loading admin stats:", err)
        const errorMessage =
          err instanceof Error ? err.message : "Failed to load admin dashboard"
        setError(errorMessage)
        if (
          errorMessage.includes("Access denied") ||
          errorMessage.includes("403") ||
          errorMessage.includes("401")
        ) {
          // Clear invalid token and redirect to login
          localStorage.removeItem("admin_token")
          localStorage.removeItem("admin_user")
          router.push("/pgpnsn/login")
        }
      } finally {
        setLoading(false)
      }
    }

    loadStats()
  }, [router])

  // Mock data for sparklines (since we don't have historical data in the API yet)
  const mockTrendData = [
    { value: 10 },
    { value: 15 },
    { value: 12 },
    { value: 18 },
    { value: 20 },
    { value: 25 },
  ]

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#b026ff] mx-auto mb-4"></div>
          <p className="text-white/60">Loading admin dashboard...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="backdrop-blur-xl bg-[#1A1528]/60 border border-white/10 p-8 rounded-2xl max-w-md text-center">
          <h2 className="text-2xl font-bold text-white mb-2">Access Denied</h2>
          <p className="text-white/60 mb-6">{error}</p>
          <Button
            onClick={() => router.push("/")}
            className="bg-[#8A6FA0] hover:bg-[#8A6FA0]/90 text-white"
          >
            Go to Home
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-[1600px] mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">
            Admin Dashboard
          </h1>
          <p className="text-white/40">
            Manage users, sessions, and system data
          </p>
        </div>

        <div className="flex items-center gap-4">
          {adminUser && (
            <div className="flex items-center gap-3 px-4 py-2 rounded-full bg-[#1A1528]/60 border border-white/10 backdrop-blur-md">
              <div className="text-right hidden sm:block">
                <p className="text-sm text-white font-medium">
                  {adminUser.username}
                </p>
                <p className="text-xs text-white/40">{adminUser.email}</p>
              </div>
              <Button
                onClick={() => {
                  localStorage.removeItem("admin_token")
                  localStorage.removeItem("admin_user")
                  router.push("/pgpnsn/login")
                }}
                variant="ghost"
                size="icon"
                className="text-white/60 hover:text-white hover:bg-white/5 rounded-full h-8 w-8"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          )}
          <div className="relative">
            <Button
              onClick={() => router.push("/pgpnsn/suggestions")}
              className="bg-[#b026ff]/10 text-[#b026ff] hover:bg-[#b026ff]/20 border border-[#b026ff]/20"
            >
              Review Suggestions
            </Button>
            {pendingCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] text-white pointer-events-none">
                {pendingCount}
              </span>
            )}
          </div>
          <button className="p-2 rounded-full bg-[#1A1528] border border-white/10 text-white/60 hover:text-white transition-colors">
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
        <StatsCard
          title="Total Users"
          value={stats?.overview?.totalUsers?.toLocaleString() || "0"}
          change={stats?.overview?.recentUsers || 0}
          data={stats?.charts?.userGrowth || mockTrendData}
          color="#b026ff"
          action={
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs text-white/40 hover:text-white hover:bg-white/10"
              onClick={() => router.push("/pgpnsn/users")}
            >
              See All
            </Button>
          }
        />
        <StatsCard
          title="Total Sessions"
          value={stats?.overview?.totalSessions?.toLocaleString() || "0"}
          change={stats?.overview?.recentSessions || 0}
          data={stats?.charts?.sessionActivity || mockTrendData}
          color="#26efff"
        />
        <StatsCard
          title="Organizations"
          value={stats?.overview?.totalOrganizations?.toLocaleString() || "0"}
          change={0}
          data={mockTrendData}
          color="#ff26b9"
        />
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <UserGrowthChart data={stats?.charts?.userGrowth || []} />

        <div className="space-y-6">
          {/* Session Stats */}
          <div className="rounded-3xl bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 p-6 h-full">
            <h3 className="text-lg font-semibold text-white mb-4">
              Session Overview
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5">
                <div>
                  <p className="text-sm text-white/40">Active</p>
                  <p className="text-xl font-bold text-white">
                    {stats?.sessions?.active || 0}
                  </p>
                </div>
                <div className="h-10 w-1 bg-[#b026ff] rounded-full" />
              </div>
              <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5">
                <div>
                  <p className="text-sm text-white/40">Completed</p>
                  <p className="text-xl font-bold text-white">
                    {stats?.sessions?.completed || 0}
                  </p>
                </div>
                <div className="h-10 w-1 bg-[#26ff8c] rounded-full" />
              </div>
              <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5">
                <div>
                  <p className="text-sm text-white/40">Cancelled</p>
                  <p className="text-xl font-bold text-white">
                    {stats?.sessions?.cancelled || 0}
                  </p>
                </div>
                <div className="h-10 w-1 bg-[#ff26b9] rounded-full" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <EmployeeDistributionChart data={stats?.users?.byProvider} />
        <div className="lg:col-span-2">
          <RecentActivityTable data={stats?.recentActivity} />
        </div>
      </div>
    </div>
  )
}
