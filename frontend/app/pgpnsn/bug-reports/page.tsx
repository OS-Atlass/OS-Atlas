"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import { AdminSidebar } from "@/components/admin/AdminSidebar"
import { BugReportManager } from "@/components/BugReportManager"

export default function AdminBugReportsPage() {
  const router = useRouter()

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
  }, [router])

  return (
    <div className="flex min-h-screen bg-[#0A0416]">
      <AdminSidebar />
      <div className="flex-1 overflow-auto ml-64">
        <div className="max-w-[1600px] mx-auto px-6 py-8">
          <BugReportManager />
        </div>
      </div>
    </div>
  )
}
