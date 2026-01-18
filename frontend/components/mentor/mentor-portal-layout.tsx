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

interface MentorPortalClientLayoutProps {
  children: ReactNode
  defaultOpen?: boolean
}

export function MentorPortalClientLayout({
  children,
  defaultOpen = true,
}: MentorPortalClientLayoutProps) {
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
        defaultOpen={defaultOpen}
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
            {/* Simple Professional Background - Clean Dark */}
            <div className="fixed inset-0 z-0 pointer-events-none bg-[#050505]" />

            <div className="relative z-0">{children}</div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </ProtectedRoute>
  )
}
