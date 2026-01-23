"use client"

import { useRouter, usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { LogOut } from "lucide-react"
import { useState, useEffect, memo } from "react"

interface AdminUser {
  username: string
  email: string
}

import { useAdminNotifications } from "@/hooks/useAdminNotifications"

export const AdminSidebar = memo(function AdminSidebar() {
  const { counts } = useAdminNotifications()
  const {
    suggestions: pendingCount,
    showcase: pendingShowcaseCount,
    mentors: pendingMentorCount,
    bugReports: pendingBugReportCount,
    paymentRequests: pendingPaymentRequestCount,
    supportTickets: pendingSupportTicketCount,
  } = counts
  const router = useRouter()
  const pathname = usePathname()

  // Initialize admin user from localStorage (client-side only to avoid hydration mismatch)
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null)

  useEffect(() => {
    // Only run on client side - defer state update to avoid setState-in-effect warning
    const userStr = localStorage.getItem("admin_user")
    if (userStr) {
      try {
        const parsed = JSON.parse(userStr)
        // Use requestAnimationFrame to defer state update
        requestAnimationFrame(() => {
          setAdminUser(parsed)
        })
      } catch (e) {
        console.error("Error parsing admin user:", e)
      }
    }
  }, [])

  const isActive = (path: string) => pathname === path

  return (
    <div className="fixed left-0 top-0 h-screen w-64 bg-[#1A1528]/60 backdrop-blur-xl border-r border-white/10 flex flex-col z-50">
      {/* Logo/Brand */}
      <div className="p-6 border-b border-white/10">
        <h2 className="text-xl font-bold bg-gradient-to-r from-[#b026ff] to-[#26efff] bg-clip-text text-transparent">
          OS Atlas Admin
        </h2>
        <p className="text-xs text-white/40 mt-1">Management Panel</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        <button
          onClick={() => router.push("/pgpnsn")}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
            isActive("/pgpnsn")
              ? "bg-[#b026ff]/10 text-[#b026ff] border border-[#b026ff]/20"
              : "text-white/60 hover:bg-white/5 hover:text-white"
          }`}
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
            />
          </svg>
          <span className="text-sm font-medium">Dashboard</span>
        </button>

        <button
          onClick={() => router.push("/pgpnsn/users")}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
            isActive("/pgpnsn/users")
              ? "bg-[#b026ff]/10 text-[#b026ff] border border-[#b026ff]/20"
              : "text-white/60 hover:bg-white/5 hover:text-white"
          }`}
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
            />
          </svg>
          <span className="text-sm font-medium">Users</span>
        </button>

        <div className="relative">
          <button
            onClick={() => router.push("/pgpnsn/suggestions")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
              isActive("/pgpnsn/suggestions")
                ? "bg-[#b026ff]/10 text-[#b026ff] border border-[#b026ff]/20"
                : "text-white/60 hover:bg-white/5 hover:text-white"
            }`}
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              />
            </svg>
            <span className="text-sm font-medium">Suggestions</span>
          </button>
          {pendingCount > 0 && (
            <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-red-600 text-[10px] font-semibold text-white shadow-lg shadow-red-500/50">
              {pendingCount}
            </span>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => router.push("/pgpnsn/showcase")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
              isActive("/pgpnsn/showcase")
                ? "bg-[#b026ff]/10 text-[#b026ff] border border-[#b026ff]/20"
                : "text-white/60 hover:bg-white/5 hover:text-white"
            }`}
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
              />
            </svg>
            <span className="text-sm font-medium">Showcase</span>
          </button>
          {pendingShowcaseCount > 0 && (
            <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-red-600 text-[10px] font-semibold text-white shadow-lg shadow-red-500/50">
              {pendingShowcaseCount}
            </span>
          )}
        </div>

        <button
          onClick={() => router.push("/pgpnsn/sessions")}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
            isActive("/pgpnsn/sessions")
              ? "bg-[#b026ff]/10 text-[#b026ff] border border-[#b026ff]/20"
              : "text-white/60 hover:bg-white/5 hover:text-white"
          }`}
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span className="text-sm font-medium">Sessions</span>
        </button>

        <div className="relative">
          <button
            onClick={() => router.push("/pgpnsn/mentors")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
              isActive("/pgpnsn/mentors")
                ? "bg-[#b026ff]/10 text-[#b026ff] border border-[#b026ff]/20"
                : "text-white/60 hover:bg-white/5 hover:text-white"
            }`}
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
              />
            </svg>
            <span className="text-sm font-medium">Mentors</span>
          </button>
          {pendingMentorCount > 0 && (
            <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-red-600 text-[10px] font-semibold text-white shadow-lg shadow-red-500/50">
              {pendingMentorCount}
            </span>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => router.push("/pgpnsn/bug-reports")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
              isActive("/pgpnsn/bug-reports")
                ? "bg-[#b026ff]/10 text-[#b026ff] border border-[#b026ff]/20"
                : "text-white/60 hover:bg-white/5 hover:text-white"
            }`}
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span className="text-sm font-medium">Bug Reports</span>
          </button>
          {pendingBugReportCount > 0 && (
            <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-red-600 text-[10px] font-semibold text-white shadow-lg shadow-red-500/50">
              {pendingBugReportCount}
            </span>
          )}
        </div>

        <button
          onClick={() => router.push("/pgpnsn/subscriptions")}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
            isActive("/pgpnsn/subscriptions")
              ? "bg-[#b026ff]/10 text-[#b026ff] border border-[#b026ff]/20"
              : "text-white/60 hover:bg-white/5 hover:text-white"
          }`}
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"
            />
          </svg>
          <span className="text-sm font-medium">Subscriptions</span>
        </button>

        <div className="relative">
          <button
            onClick={() => router.push("/pgpnsn/payment-requests")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
              isActive("/pgpnsn/payment-requests")
                ? "bg-[#b026ff]/10 text-[#b026ff] border border-[#b026ff]/20"
                : "text-white/60 hover:bg-white/5 hover:text-white"
            }`}
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            <span className="text-sm font-medium">Payment Requests</span>
          </button>
          {pendingPaymentRequestCount > 0 && (
            <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-red-600 text-[10px] font-semibold text-white shadow-lg shadow-red-500/50">
              {pendingPaymentRequestCount}
            </span>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => router.push("/pgpnsn/support")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
              isActive("/pgpnsn/support")
                ? "bg-[#b026ff]/10 text-[#b026ff] border border-[#b026ff]/20"
                : "text-white/60 hover:bg-white/5 hover:text-white"
            }`}
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z"
              />
            </svg>
            <span className="text-sm font-medium">Support</span>
          </button>
          {pendingSupportTicketCount > 0 && (
            <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-red-600 text-[10px] font-semibold text-white shadow-lg shadow-red-500/50">
              {pendingSupportTicketCount}
            </span>
          )}
        </div>
      </nav>

      {/* User Section - Only render when adminUser is set (after useEffect runs) */}
      {adminUser && (
        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-white/5">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#b026ff] to-[#26efff] flex items-center justify-center text-white font-semibold">
              {adminUser.username.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-white font-medium truncate">
                {adminUser.username}
              </p>
              <p className="text-xs text-white/40 truncate">
                {adminUser.email}
              </p>
            </div>
            <Button
              onClick={() => {
                localStorage.removeItem("admin_token")
                localStorage.removeItem("admin_user")
                router.push("/pgpnsn/login")
              }}
              variant="ghost"
              size="icon"
              className="text-white/60 hover:text-white hover:bg-white/10 rounded-lg h-8 w-8 flex-shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
})
