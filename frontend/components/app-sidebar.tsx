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
      title: "Proposals",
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
              <Link href="/">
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
                      Dashboard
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
        <NavSecondary items={navSecondary} className="mt-auto" />
      </SidebarContent>
      {isAuthenticated && (
        <SidebarFooter>
          <NavUser user={userData} />
        </SidebarFooter>
      )}
    </Sidebar>
  )
}
