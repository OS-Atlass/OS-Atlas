"use client"

import { MoreVertical, LogOut, User, Bell, Bug, LifeBuoy } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { usePathname } from "next/navigation"
import Link from "next/link"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"

export function NavUser({
  user,
}: {
  user: {
    name: string
    email: string
    avatar: string
  }
}) {
  const { isMobile } = useSidebar()
  const { logout } = useAuth()
  const pathname = usePathname()

  // Determine base path for account, notifications, and bug report links
  const isMentorPortal = pathname?.startsWith("/mentor-portal")
  const accountPath = isMentorPortal
    ? "/mentor-portal/account"
    : "/dashboard/settings/account"
  const notificationsPath = isMentorPortal
    ? "/mentor-portal/notifications"
    : "/dashboard/settings/alerts"
  const bugReportPath = "/dashboard/settings/report_bug"

  const handleLogout = () => {
    // Call logout without awaiting for instant UI response
    logout()
  }

  const getInitials = (name: string) => {
    if (!name || !name.trim()) {
      return ""
    }
    return name
      .trim()
      .split(" ")
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground border border-white/5 bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/10 transition-all duration-300 rounded-xl p-2 group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:border-none"
            >
              <Avatar className="h-9 w-9 rounded-lg border border-white/10 shadow-sm">
                <AvatarImage src={user.avatar} alt={user.name} />
                <AvatarFallback className="rounded-lg bg-zinc-800 text-zinc-400 font-medium">
                  {getInitials(user.name)}
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight ml-1">
                <span className="truncate font-semibold text-zinc-200">
                  {user.name}
                </span>
                {user.email && (
                  <span className="text-zinc-500 truncate text-xs">
                    {user.email}
                  </span>
                )}
              </div>
              <MoreVertical className="ml-auto size-4 text-zinc-500" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-xl bg-black/90 backdrop-blur-xl border border-white/10 text-white shadow-[0_0_20px_rgba(0,0,0,0.5)]"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="h-8 w-8 rounded-lg border border-white/10">
                  <AvatarImage src={user.avatar} alt={user.name} />
                  <AvatarFallback className="rounded-lg bg-zinc-900 text-zinc-400">
                    {getInitials(user.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold text-white">
                    {user.name}
                  </span>
                  {user.email && (
                    <span className="truncate text-xs text-zinc-400">
                      {user.email}
                    </span>
                  )}
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-white/10" />
            <DropdownMenuGroup>
              <DropdownMenuItem
                asChild
                className="focus:bg-cyan-500/10 focus:text-cyan-400 cursor-pointer"
              >
                <Link href={accountPath}>
                  <User className="mr-2 h-4 w-4" />
                  Account
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                asChild
                className="focus:bg-cyan-500/10 focus:text-cyan-400 cursor-pointer"
              >
                <Link href={notificationsPath}>
                  <Bell className="mr-2 h-4 w-4" />
                  Alerts
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                asChild
                className="focus:bg-cyan-500/10 focus:text-cyan-400 cursor-pointer"
              >
                <Link href={bugReportPath}>
                  <Bug className="mr-2 h-4 w-4" />
                  Report a Bug
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                asChild
                className="focus:bg-cyan-500/10 focus:text-cyan-400 cursor-pointer"
              >
                <Link href="/dashboard/settings/support">
                  <LifeBuoy className="mr-2 h-4 w-4" />
                  Help & Support
                </Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator className="bg-white/10" />
            <DropdownMenuItem
              onClick={handleLogout}
              className="focus:bg-red-500/10 focus:text-red-400 text-red-400 cursor-pointer"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
