"use client"

import { Badge } from "@/components/ui/badge"
import { Sparkles, Lock } from "lucide-react"

interface FeatureBadgeProps {
  feature: "pro" | "premium" | "free"
  className?: string
}

export function FeatureBadge({ feature, className }: FeatureBadgeProps) {
  if (feature === "free") {
    return null // No badge for free features
  }

  return (
    <Badge
      variant={feature === "premium" ? "default" : "secondary"}
      className={className}
    >
      {feature === "premium" ? (
        <>
          <Sparkles className="h-3 w-3 mr-1" />
          Premium
        </>
      ) : (
        <>
          <Lock className="h-3 w-3 mr-1" />
          Pro
        </>
      )}
    </Badge>
  )
}

