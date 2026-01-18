"use client"

import { ReactNode, CSSProperties } from "react"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { MentorSidebar } from "@/components/mentor/MentorSidebar"
import { SiteHeader } from "@/components/site-header"
import { useAuth } from "@/contexts/AuthContext"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

import { CompassLoader } from "@/components/ui/compass-loader"

interface MentorPortalLayoutProps {
  children: ReactNode
}

export default function MentorPortalLayout({
  children,
}: MentorPortalLayoutProps) {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && user && !user.isMentor) {
      router.push("/dashboard")
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <CompassLoader size={64} />
      </div>
    )
  }

  if (user && !user.isMentor) {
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
            {/* Professional Mentor Background - "Obsidian Grid" */}
            <div className="fixed inset-0 z-0 pointer-events-none bg-[#050505]">
              {/* Subtle Grid */}
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:24px_24px]" />

              {/* Vignette/Spotlight effect for focus */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_800px_at_50%_-20%,#2a2a2a,transparent)]" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_800px_at_100%_100%,#1a1a1a,transparent)]" />
            </div>

            <div className="relative z-0">{children}</div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </ProtectedRoute>
  )
}
