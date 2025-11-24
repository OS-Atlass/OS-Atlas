"use client"

import { ReactNode, CSSProperties, useEffect } from "react"
import { useRouter } from "next/navigation"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { useAuth } from "@/contexts/AuthContext"

interface DashboardLayoutProps {
  children: ReactNode
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const { user, isAuthenticated, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    // Redirect mentors to mentor portal if they somehow land on student dashboard
    if (!loading && isAuthenticated && user) {
      let isMentor = user.isMentor || false
      if (!isMentor) {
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
      
      if (isMentor) {
        console.log("✅ Dashboard Layout: User is mentor, redirecting to /mentor-portal")
        router.replace("/mentor-portal")
      }
    }
  }, [user, isAuthenticated, loading, router])

  // Show loading while checking
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#8A6FA0] mb-4"></div>
          <p className="text-white/70">Loading...</p>
        </div>
      </div>
    )
  }

  // Don't render student dashboard if user is a mentor
  if (isAuthenticated && user) {
    let isMentor = user.isMentor || false
    if (!isMentor) {
      const storedUser = localStorage.getItem("user")
      if (storedUser) {
        try {
          const parsedUser = JSON.parse(storedUser)
          isMentor = parsedUser.isMentor || false
        } catch (e) {
          // Ignore
        }
      }
    }
    if (isMentor) {
      return null // Will redirect
    }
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
        <AppSidebar variant="inset" />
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
