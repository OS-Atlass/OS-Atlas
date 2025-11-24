"use client"

import { ReactNode, CSSProperties } from "react"
import { MentorSidebar } from "@/components/mentor/MentorSidebar"
import { SiteHeader } from "@/components/site-header"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { useAuth } from "@/contexts/AuthContext"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

interface MentorPortalLayoutProps {
  children: ReactNode
}

export default function MentorPortalLayout({ children }: MentorPortalLayoutProps) {
  const { user, isAuthenticated, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading) {
      if (!isAuthenticated) {
        router.push("/login")
        return
      }
      // Check if user is a mentor - check both user object and localStorage
      if (user) {
        const storedUser = localStorage.getItem("user")
        let isMentor = user.isMentor
        if (!isMentor && storedUser) {
          try {
            const parsedUser = JSON.parse(storedUser)
            isMentor = parsedUser.isMentor || false
          } catch (e) {
            console.error("Failed to parse stored user:", e)
          }
        }
        if (!isMentor) {
          // Redirect non-mentors to regular dashboard
          console.log("❌ User is not a mentor, redirecting to /dashboard")
          router.push("/dashboard")
        } else {
          console.log("✅ User is a mentor, allowing access to mentor portal")
        }
      }
    }
  }, [user, isAuthenticated, loading, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#8A6FA0]"></div>
          <p className="mt-4 text-white/70">Loading...</p>
        </div>
      </div>
    )
  }

  // Check if user is a mentor - check both user object and localStorage
  let isMentor = user?.isMentor || false
  if (!isMentor && user) {
    const storedUser = localStorage.getItem("user")
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser)
        isMentor = parsedUser.isMentor || false
      } catch (e) {
        console.error("Failed to parse stored user:", e)
      }
    }
  }

  if (!isAuthenticated || !isMentor) {
    return null // Will redirect
  }

  return (
    <ProtectedRoute>
      <SidebarProvider
        style={
          {
            "--sidebar-width": "calc(var(--spacing) * 72)",
            "--header-height": "calc(var(--spacing) * 12)",
          } as CSSProperties
        }
      >
        <MentorSidebar variant="inset" />
        <SidebarInset>
          <SiteHeader />
          <div className="relative min-h-screen">
            {/* Background matching landing page */}
            <div className="fixed inset-0 bg-gradient-to-b from-[#0F0B18] via-[#1A1528] to-[#271E37] -z-10" />

            {/* Flowing Organic Shapes - Purple */}
            <div className="fixed top-0 left-0 w-full h-1/2 bg-gradient-to-br from-[#533F67]/20 via-[#8A6FA0]/15 to-transparent rounded-b-[50%] blur-3xl -z-10" />
            <div className="fixed bottom-0 right-0 w-full h-1/2 bg-gradient-to-tl from-[#8A6FA0]/20 via-[#533F67]/15 to-transparent rounded-t-[50%] blur-3xl -z-10" />

            {/* Radial Gradients for Depth */}
            <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_20%_30%,rgba(138,111,160,0.15),transparent_60%)] -z-10" />
            <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_80%_70%,rgba(83,63,103,0.15),transparent_60%)] -z-10" />

            <div className="relative z-0">{children}</div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </ProtectedRoute>
  )
}

