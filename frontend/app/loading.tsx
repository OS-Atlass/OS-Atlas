"use client"

import { useState, useEffect } from "react"

import { CompassLoader } from "@/components/ui/compass-loader"

export default function Loading() {
  const [text, setText] = useState("INITIALIZING ATLAS PROTOCOL...")

  useEffect(() => {
    const messages = [
      "INITIALIZING ATLAS PROTOCOL...",
      "CALIBRATING COMPASS...",
      "CHARTING THE UNKNOWN...",
      "NAVIGATING THE ATLAS...",
      "ESTABLISHING SECURE UPLINK...",
      "TRIANGULATING POSITION...",
    ]

    let currentIndex = 0
    const interval = setInterval(() => {
      currentIndex = (currentIndex + 1) % messages.length
      setText(messages[currentIndex])
    }, 800)

    return () => clearInterval(interval)
  }, [])

  return (
    <div className="flex h-screen w-full items-center justify-center bg-background/50 backdrop-blur-xl">
      <div className="flex flex-col items-center space-y-4">
        <CompassLoader size={120} />
        <h1 className="text-xl font-bold tracking-[0.2em] text-muted-foreground animate-pulse min-h-[1.75rem] text-center">
          {text}
        </h1>
      </div>
    </div>
  )
}
