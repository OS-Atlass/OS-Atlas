"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Calendar,
  Clock,
  Settings,
  Users,
} from "lucide-react"

import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import { useAuth } from "@/contexts/AuthContext"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar"

export function MentorSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user } = useAuth()
  const pathname = usePathname()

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
        <Link href="/mentor-portal" className="flex items-center gap-2 px-2 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Clock className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold">Mentor Portal</span>
            <span className="text-xs text-muted-foreground">Manage your sessions</span>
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

