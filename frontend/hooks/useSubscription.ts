"use client"

import { useAuth } from "@/contexts/AuthContext"
import { useMemo } from "react"

export interface SubscriptionStatus {
  hasSubscription: boolean
  isActive: boolean
  plan: "pro" | "premium" | null
  expiresAt: Date | null
  subscriptionStartDate: Date | null
  daysRemaining: number
  isPro: boolean
  isPremium: boolean
  isNewSubscription: boolean // Within 7 days
  canAccess: (feature: "pro" | "premium") => boolean
}

export function useSubscription(): SubscriptionStatus {
  const { user } = useAuth()

  const subscriptionStatus = useMemo(() => {
    const now = new Date()
    const nowTime = now.getTime()

    const plan = user?.subscriptionPlan || null
    const expiresAt = user?.subscriptionExpiresAt
      ? new Date(user.subscriptionExpiresAt)
      : null

    const isActive = expiresAt !== null && expiresAt > now
    const hasSubscription = plan !== null && isActive

    // Calculate subscription start date (30 days before expiry for monthly subscriptions)
    const subscriptionStartDate =
      expiresAt && isActive
        ? new Date(expiresAt.getTime() - 30 * 24 * 60 * 60 * 1000)
        : null

    // Check if subscription is new (within 7 days)
    const isNewSubscription = subscriptionStartDate
      ? nowTime - subscriptionStartDate.getTime() <= 7 * 24 * 60 * 60 * 1000
      : false

    const daysRemaining = expiresAt
      ? Math.max(
          0,
          Math.ceil((expiresAt.getTime() - nowTime) / (1000 * 60 * 60 * 24))
        )
      : 0

    const canAccess = (feature: "pro" | "premium"): boolean => {
      if (!hasSubscription) return false
      if (feature === "pro") return plan === "pro" || plan === "premium"
      if (feature === "premium") return plan === "premium"
      return false
    }

    return {
      hasSubscription,
      isActive,
      plan,
      expiresAt,
      subscriptionStartDate,
      daysRemaining,
      isPro: plan === "pro" && isActive,
      isPremium: plan === "premium" && isActive,
      isNewSubscription,
      canAccess,
    }
  }, [user])

  return subscriptionStatus
}
