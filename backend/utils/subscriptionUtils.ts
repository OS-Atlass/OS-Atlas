import User from "../models/User.js";

/**
 * Check if user has active subscription
 */
export async function hasActiveSubscription(userId: string): Promise<boolean> {
  const user = await User.findById(userId);
  if (!user || !user.subscriptionExpiresAt) return false;
  return new Date(user.subscriptionExpiresAt) > new Date();
}

/**
 * Check if user has specific subscription plan
 */
export async function hasSubscriptionPlan(
  userId: string,
  plan: "pro" | "premium"
): Promise<boolean> {
  const user = await User.findById(userId);
  if (!user) return false;
  
  if (!user.subscriptionExpiresAt || new Date(user.subscriptionExpiresAt) <= new Date()) {
    return false; // Subscription expired
  }

  if (plan === "pro") {
    return user.subscriptionPlan === "pro" || user.subscriptionPlan === "premium";
  }

  if (plan === "premium") {
    return user.subscriptionPlan === "premium";
  }

  return false;
}

/**
 * Check if user can access feature based on subscription tier
 */
export async function canAccessFeature(
  userId: string,
  feature: "free" | "pro" | "premium"
): Promise<boolean> {
  if (feature === "free") return true;

  const user = await User.findById(userId);
  if (!user) return false;

  if (!user.subscriptionExpiresAt || new Date(user.subscriptionExpiresAt) <= new Date()) {
    return false; // Subscription expired
  }

  if (feature === "pro") {
    return user.subscriptionPlan === "pro" || user.subscriptionPlan === "premium";
  }

  if (feature === "premium") {
    return user.subscriptionPlan === "premium";
  }

  return false;
}

