"use client"

import { useSubscription } from "@/hooks/useSubscription"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Lock, Sparkles } from "lucide-react"
import Link from "next/link"

interface SubscriptionLockProps {
  feature: "pro" | "premium"
  featureName: string
  description?: string
  children?: React.ReactNode
}

export function SubscriptionLock({
  feature,
  featureName,
  description,
  children,
}: SubscriptionLockProps) {
  const subscription = useSubscription()

  // Check if user has access
  if (subscription.canAccess(feature)) {
    return <>{children}</>
  }

  // Show lock screen
  return (
    <Card className="border-dashed">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 w-16 h-16 bg-muted rounded-full flex items-center justify-center">
          {feature === "premium" ? (
            <Sparkles className="h-8 w-8 text-yellow-500" />
          ) : (
            <Lock className="h-8 w-8 text-muted-foreground" />
          )}
        </div>
        <CardTitle>
          {feature === "premium" ? "Premium Feature" : "Subscription Required"}
        </CardTitle>
        <CardDescription>
          {description ||
            (feature === "premium"
              ? `${featureName} is available for Premium subscribers only.`
              : `${featureName} requires an active subscription.`)}
        </CardDescription>
      </CardHeader>
      <CardContent className="text-center space-y-4">
        {!subscription.hasSubscription ? (
          <>
            <p className="text-sm text-muted-foreground">
              Subscribe to unlock {featureName} and more features.
            </p>
            <div className="flex gap-2 justify-center">
              <Button asChild>
                <Link href="/dashboard/subscription">View Plans</Link>
              </Button>
            </div>
          </>
        ) : !subscription.isActive ? (
          <>
            <p className="text-sm text-muted-foreground">
              Your subscription has expired. Renew to continue accessing{" "}
              {featureName}.
            </p>
            <Button asChild>
              <Link href="/dashboard/subscription">Renew Subscription</Link>
            </Button>
          </>
        ) : feature === "premium" && subscription.isPro ? (
          <>
            <p className="text-sm text-muted-foreground">
              Upgrade to Premium to access {featureName} and other advanced
              features.
            </p>
            <Button asChild>
              <Link href="/dashboard/subscription">Upgrade to Premium</Link>
            </Button>
          </>
        ) : null}
      </CardContent>
    </Card>
  )
}
