"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import {
  Building2,
  Calendar,
  GitCompare,
  BarChart3,
  Award,
  TrendingUp,
  Heart,
  Users,
  type LucideIcon,
} from "lucide-react"

import { NavMain } from "@/components/nav-main"
import { NavSecondary } from "@/components/nav-secondary"
import { NavUser } from "@/components/nav-user"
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

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user, isAuthenticated } = useAuth()

  const navMain = [
    {
      title: "Organizations",
      url: "/dashboard/organizations",
      icon: Building2,
    },
    {
      title: "Timeline",
      url: "/dashboard/timeline",
      icon: Calendar,
    },
    {
      title: "Programs",
      url: "/dashboard/programs/compare",
      icon: GitCompare,
    },
    {
      title: "Statistics",
      url: "/dashboard/statistics",
      icon: BarChart3,
    },
    {
      title: "Analytics",
      url: "/dashboard/analytics",
      icon: TrendingUp,
    },
    {
      title: "Wishlist",
      url: "/dashboard/wishlist",
      icon: Heart,
    },
    {
      title: "Showcase",
      url: "/dashboard/showcase",
      icon: Award,
    },
    {
      title: "Mentors",
      url: "/dashboard/mentors",
      icon: Users,
    },
  ]

  const navSecondary: { title: string; url: string; icon: LucideIcon }[] = []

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
    <Sidebar
      collapsible="offcanvas"
      className="border-r border-white/10 bg-black/40 backdrop-blur-xl"
      {...props}
    >
      <SidebarHeader className="border-b border-white/5 pb-4 pt-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-2 hover:bg-white/5 active:bg-cyan-500/10 transition-all duration-300 group"
            >
              <Link href="/">
                <div className="flex items-center gap-3">
                  <div className="relative w-8 h-8 flex items-center justify-center bg-cyan-500/10 rounded-lg border border-cyan-500/20 group-hover:border-cyan-500/50 group-hover:bg-cyan-500/20 transition-all duration-300 shadow-[0_0_15px_rgba(6,182,212,0.1)] group-hover:shadow-[0_0_20px_rgba(6,182,212,0.3)]">
                    <Image
                      src="/logo.png"
                      alt="OS Atlas Logo"
                      width={20}
                      height={20}
                      className="w-5 h-5 object-contain drop-shadow-[0_0_8px_rgba(6,182,212,0.5)]"
                      unoptimized
                    />
                  </div>
                  <span className="text-lg font-bold bg-gradient-to-r from-white via-cyan-200 to-cyan-500 bg-clip-text text-transparent tracking-tight group-hover:from-white group-hover:via-cyan-100 group-hover:to-cyan-400 transition-all duration-300">
                    OS Atlas
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="px-2 py-4 gap-4">
        <NavMain items={navMain} />
        <NavSecondary items={navSecondary} className="mt-auto" />
      </SidebarContent>
      {isAuthenticated && (
        <SidebarFooter className="border-t border-white/5 pt-4 pb-4">
          <NavUser user={userData} />
        </SidebarFooter>
      )}
    </Sidebar>
  )
}
