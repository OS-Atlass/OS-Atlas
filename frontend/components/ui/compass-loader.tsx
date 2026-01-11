"use client"

import Image from "next/image"
import { cn } from "@/lib/utils"

interface CompassLoaderProps {
  className?: string
  size?: number
}

export function CompassLoader({ className, size = 64 }: CompassLoaderProps) {
  return (
    <div className={cn("relative flex items-center justify-center", className)}>
      <div className="animate-spin duration-[3000ms] ease-in-out">
        <Image
          src="/compass_needle.png"
          alt="Loading..."
          width={size}
          height={size}
          className="object-contain"
          priority
        />
      </div>
    </div>
  )
}
