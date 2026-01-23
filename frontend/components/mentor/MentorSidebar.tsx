"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import {
  LayoutDashboard,
  Calendar,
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
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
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
        const pendingCount =
          projects?.filter((p) => p.status === "pending").length || 0
        setReviewCount(pendingCount)
      } catch (err) {
        console.error("Failed to fetch review count", err)
      }
    }

    fetchCount()
    const interval = setInterval(fetchCount, 30000)
    return () => clearInterval(interval)
  }, [user])

  const navMain = [
    {
      title: "Dashboard",
      url: "/mentor-portal",
      icon: LayoutDashboard,
      matchExact: true,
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
        avatar: user.avatar || "/Logo_Light.png",
      }
    : {
        name: "Guest",
        email: "",
        avatar: "/Logo_Light.png",
      }

  return (
    <Sidebar
      collapsible="icon"
      {...props}
      className="border-r border-white/5 bg-black/60 backdrop-blur-2xl"
    >
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-3 hover:bg-white/5 active:bg-cyan-500/10 group/logo h-14 group-data-[collapsible=icon]:!p-2 group-data-[collapsible=icon]:justify-center"
            >
              <Link href="/mentor-portal">
                <div className="flex items-center gap-4 group-data-[collapsible=icon]:gap-0">
                  <div className="relative w-10 h-10 flex items-center justify-center bg-white/10 rounded-xl border border-white/20 group-hover/logo:border-white/50 group-hover/logo:bg-white/20 transition-all duration-300 shadow-[0_0_15px_rgba(255,255,255,0.1)] group-hover/logo:shadow-[0_0_20px_rgba(255,255,255,0.2)]">
                    <Image
                      src="/Logo_Light.png"
                      alt="OS Atlas Logo"
                      width={32}
                      height={32}
                      className="w-8 h-8 object-contain drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]"
                      unoptimized
                    />
                  </div>
                  <div className="flex flex-col gap-0.5 group-data-[collapsible=icon]:hidden">
                    <span className="text-xl font-bold bg-gradient-to-r from-white via-cyan-100 to-cyan-400 bg-clip-text text-transparent tracking-tight group-hover/logo:from-white group-hover/logo:via-white group-hover/logo:to-cyan-200 transition-all duration-300">
                      OS Atlas
                    </span>
                    <span className="text-[10px] font-medium text-cyan-500/70 tracking-widest uppercase">
                      Mentor Portal
                    </span>
                  </div>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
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
