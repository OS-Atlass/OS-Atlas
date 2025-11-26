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
import { Badge } from "@/components/ui/badge"
import { SubscriptionBadge } from "@/components/SubscriptionBadge"
import { useSubscription } from "@/hooks/useSubscription"
import { Star } from "lucide-react"

export function NavMain({
  items,
}: {
  items: {
    title: string
    url: string
    icon?: LucideIcon
    feature?: "free" | "pro" | "premium"
  }[]
}) {
  const pathname = usePathname()
  const subscription = useSubscription()

  return (
    <SidebarGroup>
      <SidebarGroupContent className="flex flex-col gap-2">
        <SidebarMenu>
          {items.map((item) => {
            const Icon = item.icon
            const isActive =
              pathname === item.url || pathname.startsWith(item.url + "/")

            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  tooltip={item.title}
                  asChild
                  isActive={isActive}
                >
                  <Link href={item.url}>
                    {Icon && <Icon />}
                    <span>{item.title}</span>
                    {item.feature &&
                      item.feature !== "free" &&
                      (() => {
                        // Show badge based on user's subscription status
                        const userPlan = subscription.plan

                        // Free users: Show both Pro and Premium badges
                        if (!userPlan) {
                          return (
                            <SubscriptionBadge
                              feature={item.feature}
                              className="ml-auto"
                            />
                          )
                        }

                        // Pro users: Show only Premium badge on Premium features, and "NEW" tag on Pro features if within 7 days
                        if (userPlan === "pro") {
                          if (item.feature === "premium") {
                            // Show Premium badge for upgrade option
                            return (
                              <SubscriptionBadge
                                feature="premium"
                                className="ml-auto"
                              />
                            )
                          }
                          if (item.feature === "pro") {
                            // Show "NEW" tag on Pro features if subscription is new (within 7 days)
                            if (subscription.isNewSubscription) {
                              return (
                                <Badge
                                  variant="default"
                                  className="bg-green-500 hover:bg-green-600 text-white text-xs px-1.5 py-0 ml-auto"
                                >
                                  <Star className="h-2.5 w-2.5 mr-0.5" />
                                  NEW
                                </Badge>
                              )
                            }
                            // Don't show any badge on Pro features for Pro users (after 7 days)
                            return null
                          }
                          return null
                        }

                        // Premium users: Show NO tags at all, except "NEW" tag on Premium features if within 7 days
                        if (userPlan === "premium") {
                          if (
                            item.feature === "premium" &&
                            subscription.isNewSubscription
                          ) {
                            // Show only "NEW" tag (no plan badge) on Premium features if subscription is new
                            return (
                              <Badge
                                variant="default"
                                className="bg-green-500 hover:bg-green-600 text-white text-xs px-1.5 py-0 ml-auto"
                              >
                                <Star className="h-2.5 w-2.5 mr-0.5" />
                                NEW
                              </Badge>
                            )
                          }
                          // Don't show any badges for Premium users
                          return null
                        }

                        return null
                      })()}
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
