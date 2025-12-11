"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import { AdminSidebar } from "@/components/admin/AdminSidebar"
import { BugReportManager } from "@/components/BugReportManager"

export default function AdminBugReportsPage() {
  const router = useRouter()
  const [pendingBugReportCount, setPendingBugReportCount] = useState(0)

  // Monitor inactivity - logout after 10 seconds of no activity
  useAdminInactivity()

  useEffect(() => {
    // Check for admin token
    const adminToken = localStorage.getItem("admin_token")

    if (!adminToken) {
      router.push("/pgpnsn/login")
      return
    }

    // Fetch pending bug reports count
    const fetchPendingCount = async () => {
      try {
        const API_BASE_URL =
          process.env.NEXT_PUBLIC_API_BASE_URL ||
          process.env.NEXT_PUBLIC_API_URL ||
          "https://os-atlas-backend-689708011722.us-central1.run.app"

        const response = await fetch(
          `${API_BASE_URL}/api/bug-reports/admin?status=pending`,
          {
            headers: { Authorization: `Bearer ${adminToken}` },
            credentials: "include",
          }
        )
        const result = await response.json()
        if (result.success) {
          setPendingBugReportCount(result.data.bugReports.length)
        }
      } catch (error) {
        console.error("Error fetching pending bug reports:", error)
      }
    }

    fetchPendingCount()
  }, [router])

  return (
    <div className="flex min-h-screen bg-[#0A0416]">
      <AdminSidebar pendingBugReportCount={pendingBugReportCount} />

      <div className="flex-1 overflow-auto ml-64">
        <div className="max-w-[1600px] mx-auto px-6 py-8">
          <BugReportManager />
        </div>
      </div>
    </div>
  )
}
