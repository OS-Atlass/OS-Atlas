"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"

export default function MentorDashboardRedirect() {
  const router = useRouter()
  const { user, isAuthenticated, loading } = useAuth()

  useEffect(() => {
    if (!loading) {
      // Redirect to mentor portal
      router.replace("/mentor-portal")
    }
  }, [loading, router])

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#8A6FA0] mb-4"></div>
        <p className="text-white/70">Redirecting to Mentor Portal...</p>
      </div>
    </div>
  )
}
