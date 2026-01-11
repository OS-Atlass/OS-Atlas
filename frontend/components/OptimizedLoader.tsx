"use client"

import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import { CompassLoader } from "@/components/ui/compass-loader"

interface OptimizedLoaderProps {
  isLoading: boolean
  hasData: boolean
  children: React.ReactNode
  fallback?: React.ReactNode
  delay?: number // Delay before showing loader (prevents flash)
  minDuration?: number // Minimum time to show loader (prevents flicker)
}

export default function OptimizedLoader({
  isLoading,
  hasData,
  children,
  fallback,
  delay = 200,
  minDuration = 500,
}: OptimizedLoaderProps) {
  const [showLoader, setShowLoader] = useState(false)
  const [startTime, setStartTime] = useState<number | null>(null)

  useEffect(() => {
    let delayTimer: NodeJS.Timeout
    let minTimer: NodeJS.Timeout

    if (isLoading && !hasData) {
      // Start delay timer
      delayTimer = setTimeout(() => {
        setShowLoader(true)
        setStartTime(Date.now())
      }, delay)
    } else if (!isLoading && showLoader && startTime) {
      // Calculate remaining time to meet minimum duration
      const elapsed = Date.now() - startTime
      const remaining = Math.max(0, minDuration - elapsed)

      minTimer = setTimeout(() => {
        setShowLoader(false)
        setStartTime(null)
      }, remaining)
    } else if (!isLoading && showLoader) {
      // Use setTimeout to avoid synchronous setState in effect
      minTimer = setTimeout(() => {
        setShowLoader(false)
        setStartTime(null)
      }, 0)
    }

    return () => {
      clearTimeout(delayTimer)
      clearTimeout(minTimer)
    }
  }, [isLoading, hasData, showLoader, startTime, delay, minDuration])

  // If we have data, always show it (even while loading new data)
  if (hasData) {
    return (
      <div className="relative">
        {children}
        {isLoading && (
          <div className="absolute top-4 right-4 z-10">
            <div className="bg-background/80 backdrop-blur-sm rounded-lg p-2 border shadow-sm">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
          </div>
        )}
      </div>
    )
  }

  // If no data and should show loader
  if (showLoader) {
    return (
      fallback || (
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex flex-col items-center space-y-4">
            <CompassLoader size={80} />
            <p className="text-sm text-muted-foreground">Loading...</p>
          </div>
        </div>
      )
    )
  }

  // Show children immediately if no loading needed
  return <>{children}</>
}
