"use client"

import { CompassLoader } from "@/components/ui/compass-loader"

export default function LoadingPage() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-background">
      <div className="flex flex-col items-center space-y-4">
        <CompassLoader size={120} />
        <h1 className="text-2xl font-bold tracking-tighter text-muted-foreground animate-pulse">
          INITIALIZING...
        </h1>
      </div>
    </div>
  )
}
