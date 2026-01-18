"use client"

import { ReactNode, CSSProperties, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"

interface DashboardClientLayoutProps {
  children: ReactNode
  defaultOpen?: boolean
}

export function DashboardClientLayout({
  children,
  defaultOpen = true,
}: DashboardClientLayoutProps) {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && user?.isMentor) {
      router.replace("/mentor-portal")
    }
  }, [user, loading, router])

  if (!loading && user?.isMentor) {
    return null
  }

  return (
    <ProtectedRoute>
      <SidebarProvider
        defaultOpen={defaultOpen}
        style={
          {
            "--sidebar-width": "calc(var(--spacing) * 72)",
            "--header-height": "calc(var(--spacing) * 12)",
          } as CSSProperties
        }
      >
        <AppSidebar variant="inset" />
        <SidebarInset className="bg-transparent">
          <SiteHeader />
          <div className="relative min-h-screen">
            {/* Premium Background */}
            <div className="fixed inset-0 bg-[#0A0416] -z-20" />{" "}
            {/* Deep base color */}
            {/* Main Gradient Overlay */}
            <div className="fixed inset-0 bg-gradient-to-b from-indigo-500/[0.05] via-transparent to-cyan-500/[0.05] -z-10" />
            {/* Grid Pattern */}
            <div
              className="fixed inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] -z-10"
              style={{
                maskImage:
                  "radial-gradient(ellipse 60% 50% at 50% 0%, #000 70%, transparent 100%)",
              }}
            />
            {/* Vibrant Ambient Glows */}
            {/* Top Left - Cyan/Blue */}
            <div
              className="fixed -top-40 -left-40 w-[600px] h-[600px] bg-cyan-500/10 rounded-full blur-[128px] -z-10 animate-pulse"
              style={{ animationDuration: "10s" }}
            />
            {/* Bottom Right - Purple/Indigo */}
            <div
              className="fixed -bottom-40 -right-40 w-[600px] h-[600px] bg-indigo-500/10 rounded-full blur-[128px] -z-10 animate-pulse"
              style={{ animationDuration: "12s" }}
            />
            {/* Center Top - Subtle Highlight */}
            <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-white/[0.02] rounded-full blur-[100px] -z-10" />
            <div className="relative z-0">{children}</div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </ProtectedRoute>
  )
}
