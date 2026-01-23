/**
 * Feature Access Utility
 * 
 * This utility helps determine which features are available based on the user's subscription plan.
 * 
 * Plan Tiers:
 * - Free: Organizations, Timeline, Programs, Wishlist
 * - Pro: All Free features + Statistics, Analytics
 * - Premium: All Pro features + Proposal Showcase, Mentors
 */

export type SubscriptionPlan = "free" | "pro" | "premium"

export type Feature =
  | "organizations"
  | "timeline"
  | "programs"
  | "wishlist"
  | "statistics"
  | "analytics"
  | "showcase"
  | "mentors"

export interface User {
  trialEndDate?: string | Date
  trialUsed?: boolean
  subscriptionPlan?: SubscriptionPlan
  subscriptionStatus?: "active" | "pending" | "cancelled" | "expired"
  subscriptionExpiry?: string | Date
}

/**
 * Check if a user's trial is still active
 */
export function isTrialActive(user: User | null): boolean {
  if (!user?.trialEndDate || !user?.trialUsed) return false
  const now = new Date()
  const endDate = new Date(user.trialEndDate)
  return endDate > now
}

/**
 * Get the effective subscription plan, considering trial status and active subscription
 */
export function getEffectivePlan(user: User | null): SubscriptionPlan {
  if (!user) return "free"

  // Check for active paid subscription
  if (
    user.subscriptionStatus === "active" &&
    user.subscriptionPlan &&
    user.subscriptionPlan !== "free"
  ) {
    // Check if expired
    if (user.subscriptionExpiry) {
      const now = new Date()
      const expiry = new Date(user.subscriptionExpiry)
      if (expiry > now) {
        return user.subscriptionPlan
      }
    } else {
      // If no expiry set but active, assume active (lifetime or manual management)
      return user.subscriptionPlan
    }
  }

  // If trial is active, user has Pro access
  if (isTrialActive(user)) {
    return "pro"
  }

  // Default to free for all users without active trial or subscription
  return "free"
}

/**
 * Feature access mapping
 */
const FEATURE_ACCESS: Record<Feature, SubscriptionPlan[]> = {
  // Free tier features
  organizations: ["free", "pro", "premium"],
  timeline: ["free", "pro", "premium"],
  programs: ["free", "pro", "premium"],
  wishlist: ["free", "pro", "premium"],

  // Pro tier features
  statistics: ["pro", "premium"],
  analytics: ["pro", "premium"],

  // Premium tier features
  showcase: ["premium"],
  mentors: ["premium"],
}

/**
 * Check if a user has access to a specific feature
 */
export function hasFeatureAccess(user: User | null, feature: Feature): boolean {
  const effectivePlan = getEffectivePlan(user)
  return FEATURE_ACCESS[feature].includes(effectivePlan)
}

/**
 * Get all features available for a plan
 */
export function getPlanFeatures(plan: SubscriptionPlan): Feature[] {
  return (Object.keys(FEATURE_ACCESS) as Feature[]).filter((feature) =>
    FEATURE_ACCESS[feature].includes(plan)
  )
}

/**
 * Calculate remaining days for trial
 */
export function calculateTrialDaysRemaining(user: User | null): number {
  if (!user?.trialEndDate) return 0
  const now = new Date()
  const endDate = new Date(user.trialEndDate)
  const diffTime = endDate.getTime() - now.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  return Math.max(0, diffDays)
}

/**
 * Get feature display name
 */
export function getFeatureDisplayName(feature: Feature): string {
  const names: Record<Feature, string> = {
    organizations: "Organizations",
    timeline: "Timeline",
    programs: "Programs",
    wishlist: "Wishlist",
    statistics: "Statistics",
    analytics: "Analytics",
    showcase: "Proposal Showcase",
    mentors: "Mentors",
  }
  return names[feature]
}

/**
 * Get plan display name
 */
export function getPlanDisplayName(plan: SubscriptionPlan): string {
  const names: Record<SubscriptionPlan, string> = {
    free: "Free",
    pro: "Pro",
    premium: "Premium",
  }
  return names[plan]
}
