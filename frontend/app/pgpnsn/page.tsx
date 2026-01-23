"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  fetchAdminStats,
  fetchAdminSuggestions,
  fetchAdminShowcaseProjects,
  fetchMentorApplications,
  AuthError,
} from "@/lib/api"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import { Button } from "@/components/ui/button"
import { StatsCard } from "@/components/dashboard/StatsCard"
import { UserGrowthChart } from "@/components/dashboard/UserGrowthChart"
import { EmployeeDistributionChart } from "@/components/dashboard/EmployeeDistributionChart"
import { RecentActivityTable } from "@/components/dashboard/RecentActivityTable"
import { Settings } from "lucide-react"
import { AdminSidebar } from "@/components/admin/AdminSidebar"
import { CompassLoader } from "@/components/ui/compass-loader"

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
    userGrowth?: Array<{ date: string; users: number; activeTime: number }>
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

export default function AdminDashboard() {
  const router = useRouter()
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pendingCount, setPendingCount] = useState(0)
  const [pendingShowcaseCount, setPendingShowcaseCount] = useState(0)
  const [pendingMentorCount, setPendingMentorCount] = useState(0)
  const [pendingBugReportCount, setPendingBugReportCount] = useState(0)
  const [pendingPaymentRequestCount, setPendingPaymentRequestCount] = useState(0)

  // Monitor inactivity - logout after 10 seconds of no activity
  useAdminInactivity()

  useEffect(() => {
    // Check for admin token
    const adminToken = localStorage.getItem("admin_token")

    if (!adminToken) {
      router.push("/pgpnsn/login")
      return
    }

    // Admin user is handled by AdminSidebar component

    const loadStats = async () => {
      try {
        setLoading(true)
        const [
          statsData,
          suggestionsData,
          showcaseData,
          mentorApplicationsData,
          bugReportsData,
          paymentRequestsData,
        ] = await Promise.all([
          fetchAdminStats(adminToken),
          fetchAdminSuggestions(adminToken, "pending"),
          fetchAdminShowcaseProjects(adminToken).catch((error) => {
            console.error("Error fetching admin showcase projects:", error)
            return { projects: [] }
          }),
          fetchMentorApplications(adminToken, "PENDING").catch((error) => {
            console.error("Error fetching mentor applications:", error)
            return { applications: [] }
          }),
          fetch(
            `https://os-atlas-backend-689708011722.us-central1.run.app/api/bug-reports/admin?status=pending`,
            {
              headers: { Authorization: `Bearer ${adminToken}` },
              credentials: "include",
            }
          )
            .then((res) => res.json())
            .catch((error) => {
              console.error("Error fetching bug reports:", error)
              return { success: false, data: { bugReports: [] } }
            }),
          fetch(
            `https://os-atlas-backend-689708011722.us-central1.run.app/api/payment-requests/admin?status=pending`,
            {
              headers: { Authorization: `Bearer ${adminToken}` },
              credentials: "include",
            }
          )
            .then((res) => res.json())
            .catch((error) => {
              console.error("Error fetching payment requests:", error)
              return { success: false, requests: [] }
            }),
        ])
        setStats(statsData)
        setPendingCount(suggestionsData.suggestions.length)
        // Count only pending projects (new submissions + updated submissions)
        const pendingProjects = showcaseData.projects.filter(
          (p) => p.status === "pending"
        )
        setPendingShowcaseCount(pendingProjects.length)
        setPendingMentorCount(mentorApplicationsData.applications.length)
        setPendingBugReportCount(
          bugReportsData.success ? bugReportsData.data.bugReports.length : 0
        )
        setPendingPaymentRequestCount(
          paymentRequestsData.success ? paymentRequestsData.requests?.length || 0 : 0
        )
      } catch (err: unknown) {
        console.error("Error loading admin stats:", err)
        const errorMessage =
          err instanceof Error ? err.message : "Failed to load admin dashboard"
        setError(errorMessage)

        // Check for authentication/authorization errors using structured error handling
        interface ErrorWithStatus extends Error {
          status?: number
          statusCode?: number
        }
        const errorWithStatus = err as ErrorWithStatus
        const isAuthError =
          err instanceof AuthError ||
          (err instanceof Error &&
            typeof errorWithStatus.status === "number" &&
            (errorWithStatus.status === 401 ||
              errorWithStatus.status === 403)) ||
          (err instanceof Error &&
            typeof errorWithStatus.statusCode === "number" &&
            (errorWithStatus.statusCode === 401 ||
              errorWithStatus.statusCode === 403))

        if (isAuthError) {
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

  return (
    <div className="flex min-h-screen bg-[#0A0416]">
      <AdminSidebar
        pendingCount={pendingCount}
        pendingShowcaseCount={pendingShowcaseCount}
        pendingMentorCount={pendingMentorCount}
        pendingBugReportCount={pendingBugReportCount}
        pendingPaymentRequestCount={pendingPaymentRequestCount}
      />

      <div className="flex-1 overflow-auto ml-64">
        {loading ? (
          <div className="min-h-screen flex items-center justify-center">
            <div className="text-center">
              <CompassLoader size={48} className="mb-4" />
              <p className="text-white/60">Loading admin dashboard...</p>
            </div>
          </div>
        ) : error ? (
          <div className="min-h-screen flex items-center justify-center">
            <div className="backdrop-blur-xl bg-[#1A1528]/60 border border-white/10 p-8 rounded-2xl max-w-md text-center">
              <h2 className="text-2xl font-bold text-white mb-2">
                Access Denied
              </h2>
              <p className="text-white/60 mb-6">{error}</p>
              <Button
                onClick={() => router.push("/")}
                className="bg-[#8A6FA0] hover:bg-[#8A6FA0]/90 text-white"
              >
                Go to Home
              </Button>
            </div>
          </div>
        ) : (
          <div className="max-w-[1600px] mx-auto px-6 py-8">
            {/* Header */}
            <div className="mb-8 pb-6 border-b border-white/5">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent mb-2">
                    Admin Dashboard
                  </h1>
                  <p className="text-white/50 text-sm">
                    Manage users, sessions, and system data
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => router.push("/pgpnsn/settings")}
                  aria-label="Open settings"
                  className="p-2.5 rounded-xl bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 text-white/60 hover:text-white hover:bg-white/10 transition-all"
                >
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
                data={
                  stats?.charts?.userGrowth?.map((item) => ({
                    value: item.users || 0,
                  })) || mockTrendData
                }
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
                value={
                  stats?.overview?.totalOrganizations?.toLocaleString() || "0"
                }
                change={0}
                data={mockTrendData}
                color="#ff26b9"
              />
              <StatsCard
                title="Mentors"
                value="0"
                change={0}
                data={mockTrendData}
                color="#ffa726"
              />
            </div>

            {/* Main Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              <UserGrowthChart
                data={
                  stats?.charts?.userGrowth?.map((item) => {
                    // Backend already provides date, users, and activeTime
                    return {
                      date: item.date || "",
                      users: item.users || 0,
                      activeTime: item.activeTime || 0,
                    }
                  }) || []
                }
              />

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
        )}
      </div>
    </div>
  )
}
