"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { Calendar, Clock, Settings, GraduationCap } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"

export function MentorSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user, isAuthenticated } = useAuth()

  const navMain = [
    {
      title: "Dashboard",
      url: "/mentor-portal",
      icon: GraduationCap,
    },
    {
      title: "My Slots",
      url: "/mentor-portal/slots",
      icon: Calendar,
    },
    {
      title: "Sessions",
      url: "/mentor-portal/sessions",
      icon: Clock,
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
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <Link href="/mentor-portal">
                <div className="flex items-center gap-2">
                  <Image
                    src="/logo.png"
                    alt="OS Atlas Logo"
                    width={20}
                    height={20}
                    className="w-5 h-5"
                    unoptimized
                  />
                  <span className="text-base font-semibold bg-gradient-to-r from-[#B899D6] to-[#8A6FA0] bg-clip-text text-transparent">
                    Mentor Portal
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navMain} />
      </SidebarContent>
      {isAuthenticated && (
        <SidebarFooter>
          <NavUser user={userData} />
        </SidebarFooter>
      )}
    </Sidebar>
  )
}

