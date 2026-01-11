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
