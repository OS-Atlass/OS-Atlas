"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { type LucideIcon } from "lucide-react"

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

export function NavMain({
  items,
}: {
  items: {
    title: string
    url: string
    icon?: LucideIcon
    badge?: number | string
    matchExact?: boolean
  }[]
}) {
  const pathname = usePathname()

  return (
    <SidebarGroup>
      <SidebarGroupContent className="flex flex-col gap-2 group-data-[collapsible=icon]:gap-2">
        <SidebarMenu>
          {items.map((item) => {
            const Icon = item.icon
            const isActive = item.matchExact
              ? pathname === item.url
              : pathname === item.url || pathname.startsWith(item.url + "/")

            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  tooltip={item.title}
                  asChild
                  isActive={isActive}
                  className={`
                    relative
                    data-[active=true]:bg-cyan-500/5 
                    data-[active=true]:text-cyan-400
                    hover:bg-white/5 
                    hover:scale-105
                    transition-all 
                    duration-200 
                    py-
                    group-data-[collapsible=icon]:!py-3
                    ${isActive ? "before:absolute before:left-0 before:top-1 before:bottom-1 before:w-0.5 before:bg-cyan-400 before:shadow-[0_0_8px_rgba(34,211,238,0.5)] before:rounded-r-full" : ""}
                  `}
                >
                  <Link href={item.url} className="flex items-center gap-3">
                    {Icon && (
                      <Icon
                        className={`w-5 h-5 ${
                          isActive
                            ? "text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.3)]"
                            : "text-zinc-400 group-hover:text-zinc-200"
                        } transition-all group-hover:brightness-125`}
                      />
                    )}
                    <span
                      className={`${
                        isActive
                          ? "font-bold bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent"
                          : "text-zinc-400 group-hover:text-zinc-200 font-medium"
                      } transition-colors tracking-wide`}
                    >
                      {item.title}
                    </span>
                    {item.badge && (
                      <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-cyan-500/10 px-1.5 text-xs font-medium text-cyan-400">
                        {item.badge}
                      </span>
                    )}
                    {isActive && !item.badge && (
                      <div className="ml-auto w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.5)]" />
                    )}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
