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
  Bell,
  Users,
  CreditCard,
} from "lucide-react"

import { NavMain } from "@/components/nav-main"
import { NavSecondary } from "@/components/nav-secondary"
import { NavUser } from "@/components/nav-user"
import { useAuth } from "@/contexts/AuthContext"
import { useSubscription } from "@/hooks/useSubscription"
import { FeatureBadge } from "@/components/FeatureBadge"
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
  const subscription = useSubscription()

  const navMain = [
    {
      title: "Organizations",
      url: "/dashboard/organizations",
      icon: Building2,
      feature: "free" as const,
    },
    {
      title: "Timeline",
      url: "/dashboard/timeline",
      icon: Calendar,
      feature: "free" as const,
    },
    {
      title: "Programs",
      url: "/dashboard/programs/compare",
      icon: GitCompare,
      feature: "free" as const,
    },
    {
      title: "Statistics",
      url: "/dashboard/statistics",
      icon: BarChart3,
      feature: "pro" as const,
    },
    {
      title: "Analytics",
      url: "/dashboard/analytics",
      icon: TrendingUp,
      feature: "pro" as const,
    },
    {
      title: "Wishlist",
      url: "/dashboard/wishlist",
      icon: Heart,
      feature: "pro" as const,
    },
    {
      title: "Showcase",
      url: "/dashboard/showcase",
      icon: Award,
      feature: "premium" as const,
    },
    {
      title: "Mentors",
      url: "/dashboard/mentors",
      icon: Users,
    },
  ]

  const navSecondary = [
    {
      title: "Alerts",
      url: "/dashboard/settings/alerts",
      icon: Bell,
    },
    {
      title: "Payments",
      url: "/dashboard/payments",
      icon: CreditCard,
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
              <Link href="/">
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
                    OS Atlas
                  </span>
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
