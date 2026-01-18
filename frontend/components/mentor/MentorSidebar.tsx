"use client"

import * as React from "react"
import Link from "next/link"
import {
  LayoutDashboard,
  Calendar,
  Clock,
  Settings,
  Users,
  FileText,
} from "lucide-react"

import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import { useAuth } from "@/contexts/AuthContext"
import { useEffect, useState } from "react"
import { getToken } from "@/lib/auth"
import { fetchAssignedShowcaseProjects } from "@/lib/api"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar"

export function MentorSidebar({
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const { user } = useAuth()
  const [reviewCount, setReviewCount] = useState(0)

  useEffect(() => {
    const fetchCount = async () => {
      if (!user?.isMentor) return
      const token = getToken()
      if (!token) return

      try {
        const { projects } = await fetchAssignedShowcaseProjects(token)
        // Count all projects that are assigned (pending or changes_requested)
        // Actually the API returns only active assignments, but let's double check if we want all of them
        // Usually review count implies things WAITING for review.
        // Assuming fetchAssignedShowcaseProjects returns what needs review.
        // If it returns approved ones too, we might want to filter.
        // But for now let's just use the length.
        const pendingCount =
          projects?.filter((p) => p.status === "pending").length || 0
        setReviewCount(pendingCount)
      } catch (err) {
        console.error("Failed to fetch review count", err)
      }
    }

    fetchCount()
    // Poll every 30s
    const interval = setInterval(fetchCount, 30000)
    return () => clearInterval(interval)
  }, [user])

  const navMain = [
    {
      title: "Dashboard",
      url: "/mentor-portal",
      icon: LayoutDashboard,
    },
    {
      title: "Sessions",
      url: "/mentor-portal/sessions",
      icon: Users,
    },
    {
      title: "Slots",
      url: "/mentor-portal/slots",
      icon: Calendar,
    },
    {
      title: "Settings",
      url: "/mentor-portal/settings",
      icon: Settings,
    },
    {
      title: "Reviews",
      url: "/mentor-portal/reviews",
      icon: FileText,
      badge: reviewCount > 0 ? reviewCount : undefined,
    },
  ]

  const userData = user
    ? {
        name: user.username,
        email: user.email || "",
        avatar: user.avatar || "/logo.png",
      }
    : {
        name: "Guest",
        email: "",
        avatar: "/logo.png",
      }

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <Link
          href="/mentor-portal"
          className="flex items-center gap-2 px-2 py-4"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Clock className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold">Mentor Portal</span>
            <span className="text-xs text-muted-foreground">
              Manage your sessions
            </span>
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navMain} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={userData} />
      </SidebarFooter>
    </Sidebar>
  )
}
