"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import {
  Home,
  Building2,
  Calendar,
  GitCompare,
  BarChart3,
  Award,
  Heart,
  Bell,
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
  { name: "Organizations", href: "/organizations", icon: Building2 },
  { name: "Timeline", href: "/timeline", icon: Calendar },
  { name: "Programs", href: "/programs/compare", icon: GitCompare },
  { name: "Statistics", href: "/statistics", icon: BarChart3 },
  { name: "Showcase", href: "/showcase", icon: Award },
  { name: "Wishlist", href: "/wishlist", icon: Heart, requiresAuth: true },
  { name: "Alerts", href: "/settings/alerts", icon: Bell, requiresAuth: true },
]

interface NavigationSidebarProps {
  onCollapseChange?: (collapsed: boolean) => void
}

export default function NavigationSidebar({ onCollapseChange }: NavigationSidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const pathname = usePathname()
  const { isAuthenticated } = useAuth()

  const handleToggle = () => {
    const newCollapsed = !isCollapsed
    setIsCollapsed(newCollapsed)
    onCollapseChange?.(newCollapsed)
  }

  const filteredNavItems = navItems.filter(
    (item) => !item.requiresAuth || isAuthenticated
  )

  return (
    <div
      className={`hidden lg:flex fixed left-0 top-16 h-[calc(100vh-4rem)] bg-gradient-to-b from-[#271E37] to-[#533F67] border-r border-[#8A6FA0]/30 shadow-lg transition-all duration-300 z-40 flex-col ${
        isCollapsed ? "w-16" : "w-64"
      }`}
    >
      {/* Toggle Button */}
      <div className="flex justify-end p-2 border-b border-[#8A6FA0]/30">
        <button
          onClick={handleToggle}
          className="p-2 rounded-lg hover:bg-[#8A6FA0]/20 text-white/80 hover:text-white transition-colors"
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
        {filteredNavItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/")

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                isActive
                  ? "bg-[#8A6FA0]/30 text-white shadow-md"
                  : "text-white/70 hover:bg-[#8A6FA0]/20 hover:text-white"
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

