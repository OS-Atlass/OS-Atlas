"use client"

import { Badge } from "@/components/ui/badge"
import { Sparkles, Lock, Star } from "lucide-react"

interface SubscriptionBadgeProps {
  feature: "pro" | "premium"
  isNew?: boolean
  className?: string
}

export function SubscriptionBadge({
  feature,
  isNew,
  className,
}: SubscriptionBadgeProps) {
  return (
    <div className="flex items-center gap-1 ml-auto">
      {isNew && (
        <Badge
          variant="default"
          className="bg-green-500 hover:bg-green-600 text-white text-xs px-1.5 py-0"
        >
          <Star className="h-2.5 w-2.5 mr-0.5" />
          NEW
        </Badge>
      )}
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
    </div>
  )
}
