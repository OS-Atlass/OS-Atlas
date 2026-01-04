"use client"

import { usePathname } from "next/navigation"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { NotificationBell } from "@/components/NotificationBell"

const getPageTitle = (pathname: string): string => {
  if (pathname === "/dashboard") return "Dashboard"
  if (pathname.startsWith("/dashboard/organizations")) return "Explore Organizations"
  if (pathname.startsWith("/dashboard/analytics")) return "Analytics"
  if (pathname.startsWith("/dashboard/timeline")) return "Timeline"
  if (pathname.startsWith("/dashboard/settings")) return "Settings"
  if (pathname.startsWith("/dashboard/wishlist")) return "My Wishlist"
  if (pathname.startsWith("/dashboard/compare")) return "Compare Organizations"
  return "Dashboard"
}

export function SiteHeader() {
  const pathname = usePathname()
  const title = getPageTitle(pathname || "")

  return (
    <header className="flex shrink-0 items-center gap-2 border-b border-zinc-800 bg-black/50 backdrop-blur-xl sticky top-0 z-50 text-white py-3 h-16">
      <div className="flex w-full items-center justify-between gap-4 px-4 lg:gap-6 lg:px-8">
        <div className="flex items-center gap-4">
          <SidebarTrigger className="text-zinc-400 hover:text-white transition-colors" />
          <div className="h-6 w-px bg-zinc-800 hidden sm:block" />
          <h1 className="text-lg font-semibold text-white tracking-tight hidden sm:block">
            {title}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell />
        </div>
      </div>
    </header>
  )
}
