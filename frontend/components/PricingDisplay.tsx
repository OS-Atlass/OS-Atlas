"use client"

import { Badge } from "@/components/ui/badge"

interface PricingDisplayProps {
  originalPrice: number
  offerPrice: number
  duration: "monthly" | "quarterly" | "half-yearly"
  className?: string
}

export function PricingDisplay({
  originalPrice,
  offerPrice,
  duration,
  className = "",
}: PricingDisplayProps) {
  const durationText = {
    monthly: "per month",
    quarterly: "per 3 months",
    "half-yearly": "per 6 months",
  }

  const savings = originalPrice - offerPrice
  const savingsPercent = Math.round((savings / originalPrice) * 100)

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-baseline gap-2 flex-wrap">
        <span className="text-3xl font-bold text-foreground">
          ₹{offerPrice}
        </span>
        <span className="text-lg text-muted-foreground line-through">
          ₹{originalPrice}
        </span>
        {savings > 0 && (
          <Badge variant="destructive" className="ml-2">
            Save {savingsPercent}%
          </Badge>
        )}
      </div>
      <div className="text-sm text-muted-foreground">
        {durationText[duration]}
      </div>
      {savings > 0 && (
        <div className="text-xs text-green-500 font-medium">
          You save ₹{savings} ({savingsPercent}% off)
        </div>
      )}
    </div>
  )
}
