"use client"

import { SidebarTrigger } from "@/components/ui/sidebar"
import { NotificationBell } from "@/components/NotificationBell"
import { useAuth } from "@/contexts/AuthContext"

export function SiteHeader() {
  const { isAuthenticated } = useAuth()

  return (
    <header className="flex shrink-0 items-center gap-2 border-b text-white py-3">
      <div className="flex w-full items-center justify-between gap-4 px-4 lg:gap-6 lg:px-8">
        <SidebarTrigger className="text-white" />
        {isAuthenticated && (
          <div className="flex items-center gap-2">
            <NotificationBell />
          </div>
        )}
      </div>
    </header>
  )
}
