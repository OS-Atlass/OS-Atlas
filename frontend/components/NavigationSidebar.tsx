"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Home,
  Building2,
  Calendar,
  GitCompare,
  BarChart3,
  Award,
  TrendingUp,
  Heart,
  Bell,
  Users,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"

interface NavItem {
  name: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  requiresAuth?: boolean
}

const navItems: NavItem[] = [
  { name: "Home", href: "/", icon: Home },
  { name: "Organizations", href: "/dashboard/organizations", icon: Building2 },
  { name: "Timeline", href: "/dashboard/timeline", icon: Calendar },
  { name: "Programs", href: "/dashboard/programs/compare", icon: GitCompare },
  { name: "Statistics", href: "/dashboard/statistics", icon: BarChart3 },
  { name: "Showcase", href: "/dashboard/showcase", icon: Award },
  { name: "Mentors", href: "/dashboard/mentors", icon: Users },
  {
    name: "Analytics",
    href: "/dashboard/analytics",
    icon: TrendingUp,
    requiresAuth: true,
  },
  {
    name: "Wishlist",
    href: "/dashboard/wishlist",
    icon: Heart,
    requiresAuth: true,
  },
  {
    name: "Alerts",
    href: "/dashboard/settings/alerts",
    icon: Bell,
    requiresAuth: true,
  },
]

interface NavigationSidebarProps {
  onCollapseChange?: (collapsed: boolean) => void
}

export default function NavigationSidebar({
  onCollapseChange,
}: NavigationSidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const pathname = usePathname()

  const handleToggle = () => {
    const newCollapsed = !isCollapsed
    setIsCollapsed(newCollapsed)
    onCollapseChange?.(newCollapsed)
  }

  return (
    <div
      className={`hidden lg:flex fixed left-0 top-16 h-[calc(100vh-4rem)] bg-gradient-to-b from-[#271E37] to-[#533F67] border-r border-[#8A6FA0]/30 shadow-lg transition-all duration-300 z-40 flex-col ${
        isCollapsed ? "w-16" : "w-54"
      }`}
    >
      {/* Header with Title and Toggle */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#8A6FA0]/30">
        {!isCollapsed && (
          <span className="text-base font-semibold bg-gradient-to-r from-[#B899D6] to-[#8A6FA0] bg-clip-text text-transparent">
            Open Source Atlas
          </span>
        )}
        <button
          onClick={handleToggle}
          className="p-2 rounded-lg hover:bg-[#8A6FA0]/20 text-white/80 hover:text-white transition-colors ml-auto"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? (
            <ChevronRight className="w-5 h-5" />
          ) : (
            <ChevronLeft className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* Navigation Items */}
      <nav className="p-4 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/")

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center transition-all duration-200 group ${
                isCollapsed
                  ? `justify-center px-2 py-2.5 rounded-lg ${isActive ? "bg-[#8A6FA0]/30 text-white shadow-md" : "text-white/70 hover:bg-[#8A6FA0]/20 hover:text-white"}`
                  : `gap-3 px-3 py-2.5 rounded-lg ${isActive ? "bg-[#8A6FA0]/30 text-white shadow-md" : "text-white/70 hover:bg-[#8A6FA0]/20 hover:text-white"}`
              }`}
              title={isCollapsed ? item.name : undefined}
            >
              <Icon
                className={`flex-shrink-0 ${isCollapsed ? "w-5 h-5" : "w-5 h-5"}`}
              />
              {!isCollapsed && (
                <span className="font-medium text-sm whitespace-nowrap">
                  {item.name}
                </span>
              )}
              {isActive && !isCollapsed && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white"></div>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Collapsed Tooltip */}
      {isCollapsed && (
        <div className="absolute left-full top-0 ml-2 p-2 bg-[#271E37] border border-[#8A6FA0]/30 rounded-lg shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity">
          <div className="text-white text-xs font-medium whitespace-nowrap">
            Navigation Menu
          </div>
        </div>
      )}
    </div>
  )
}
