"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import { AdminSidebar } from "@/components/admin/AdminSidebar"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"

export default function AdminSettingsPage() {
  const router = useRouter()
  const [adminToken] = useState<string | null>(() => {
    if (typeof window === "undefined") return null
    const token = localStorage.getItem("admin_token")
    if (!token) {
      router.push("/pgpnsn/login")
      return null
    }
    return token
  })
  const [pendingCount] = useState(0)
  const [pendingShowcaseCount] = useState(0)
  const warningState = useAdminInactivity()

  // Show inactivity warning if needed
  useEffect(() => {
    if (warningState.showWarning) {
      const confirmed = window.confirm(
        `You will be logged out due to inactivity in ${warningState.countdown} seconds. Click OK to stay logged in.`
      )
      if (confirmed) {
        // User activity will reset the timer automatically
        window.location.reload()
      }
    }
  }, [warningState])

  if (!adminToken) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <AdminSidebar
        pendingCount={pendingCount}
        pendingShowcaseCount={pendingShowcaseCount}
      />
      <div className="ml-64">
        <div className="max-w-[1600px] mx-auto px-6 py-8">
          {/* Header */}
          <div className="mb-8 pb-6 border-b border-white/5">
            <div className="flex items-center gap-4 mb-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push("/pgpnsn")}
                className="text-white/60 hover:text-white"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent mb-2">
                Admin Settings
              </h1>
              <p className="text-white/50 text-sm">
                Configure admin panel preferences and system settings
              </p>
            </div>
          </div>

          {/* Settings Content */}
          <div className="space-y-6">
            <div className="p-6 rounded-xl bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10">
              <h2 className="text-xl font-semibold text-white mb-4">
                Settings
              </h2>
              <p className="text-white/60">
                Settings functionality will be implemented here.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
