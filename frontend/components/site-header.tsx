"use client"

import { SidebarTrigger } from "@/components/ui/sidebar"
import { NotificationBell } from "@/components/NotificationBell"

import { usePathname } from "next/navigation"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Fragment } from "react"

export function SiteHeader() {
  const pathname = usePathname()
  const segments = pathname.split("/").filter((segment) => segment !== "")

  // Capitalize first letter of each segment
  const formatSegment = (segment: string) => {
    return segment
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ")
  }

  return (
    <header className="flex shrink-0 items-center gap-2 text-white h-16 sticky top-0 z-50 bg-black/40 backdrop-blur-xl border-b border-white/10 bg-noise">
      <div className="flex w-full items-center justify-between gap-4 px-4 lg:gap-6 lg:px-8">
        <div className="flex items-center gap-4">
          <SidebarTrigger className="text-white" />
          <div className="h-6 w-px bg-white/10" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink
                  href="/"
                  className="text-white hover:text-white/80"
                >
                  OS Atlas
                </BreadcrumbLink>
              </BreadcrumbItem>
              {segments.length > 0 && (
                <BreadcrumbSeparator className="text-white/50" />
              )}
              {segments.map((segment, index) => {
                const isLast = index === segments.length - 1
                const href = `/${segments.slice(0, index + 1).join("/")}`

                return (
                  <Fragment key={href}>
                    <BreadcrumbItem>
                      {isLast ? (
                        <BreadcrumbPage className="text-white font-semibold">
                          {formatSegment(segment)}
                        </BreadcrumbPage>
                      ) : (
                        <BreadcrumbLink
                          href={href}
                          className="text-white/70 hover:text-white"
                        >
                          {formatSegment(segment)}
                        </BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                    {!isLast && (
                      <BreadcrumbSeparator className="text-white/50" />
                    )}
                  </Fragment>
                )
              })}
            </BreadcrumbList>
          </Breadcrumb>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell />
        </div>
      </div>
    </header>
  )
}
