"use client"

import { useEffect, useRef, useState } from "react"

interface Star {
  x: number
  y: number
  size: number
  speed: number
  opacity: number
  angle: number // Pre-calculate angle for performance
}

export default function StarryNight() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const starsRef = useRef<Star[]>([])
  const animationFrameRef = useRef<number | undefined>(undefined)
  const lastFrameTimeRef = useRef<number>(0)
  const targetFPS = 30 // Limit to 30 FPS for better performance
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // Use setTimeout to avoid calling setState synchronously in effect
    const timer = setTimeout(() => {
      setMounted(true)
    }, 0)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    // Only run on client to avoid hydration mismatch
    if (typeof window === "undefined") return

    const frameInterval = 1000 / targetFPS

    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d", {
      alpha: true,
      desynchronized: true, // Better performance
    })
    if (!ctx) return

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2) // Cap at 2x for performance
      canvas.width = window.innerWidth * dpr
      canvas.height = window.innerHeight * dpr
      ctx.scale(dpr, dpr)
      canvas.style.width = window.innerWidth + "px"
      canvas.style.height = window.innerHeight + "px"
    }

    // Create stars - reduced count for performance
    const createStars = () => {
      const stars: Star[] = []
      // Reduced density: max 150 stars for performance
      const maxStars = 150
      const starCount = Math.min(
        Math.floor((window.innerWidth * window.innerHeight) / 20000),
        maxStars
      )

      const centerX = window.innerWidth / 2
      const centerY = window.innerHeight / 2

      for (let i = 0; i < starCount; i++) {
        const angle = Math.random() * Math.PI * 2
        const distance =
          Math.random() * Math.min(window.innerWidth, window.innerHeight) * 0.3
        stars.push({
          x: centerX + Math.cos(angle) * distance,
          y: centerY + Math.sin(angle) * distance,
          size: Math.random() * 2 + 0.5, // Smaller stars
          speed: Math.random() * 0.3 + 0.1, // Slower movement
          opacity: Math.random() * 0.4 + 0.6, // Brighter (0.6 to 1.0)
          angle: angle, // Pre-calculate angle
        })
      }

      return stars
    }

    resizeCanvas()
    starsRef.current = createStars()

    const handleResize = () => {
      resizeCanvas()
      starsRef.current = createStars()
    }

    let resizeTimeout: NodeJS.Timeout
    const debouncedResize = () => {
      clearTimeout(resizeTimeout)
      resizeTimeout = setTimeout(handleResize, 250)
    }

    window.addEventListener("resize", debouncedResize)

    const animate = (currentTime: number) => {
      // Frame rate limiting
      const elapsed = currentTime - lastFrameTimeRef.current
      if (elapsed < frameInterval) {
        animationFrameRef.current = requestAnimationFrame(animate)
        return
      }
      lastFrameTimeRef.current = currentTime - (elapsed % frameInterval)

      const width = window.innerWidth
      const height = window.innerHeight
      const centerX = width / 2
      const centerY = height / 2

      // Clear canvas
      ctx.clearRect(0, 0, width, height)

      // Batch draw operations - draw all stars in one pass
      starsRef.current.forEach((star) => {
        // Move star outward from center using pre-calculated angle
        star.x += Math.cos(star.angle) * star.speed
        star.y += Math.sin(star.angle) * star.speed

        // Reset star if it goes off screen
        const dx = star.x - centerX
        const dy = star.y - centerY
        const distanceFromCenter = Math.sqrt(dx * dx + dy * dy)
        const maxDistance = Math.sqrt(width * width + height * height) / 2 + 50

        if (distanceFromCenter > maxDistance) {
          // Respawn from center with random direction
          star.angle = Math.random() * Math.PI * 2
          const spawnDistance = Math.random() * 50
          star.x = centerX + Math.cos(star.angle) * spawnDistance
          star.y = centerY + Math.sin(star.angle) * spawnDistance
        }

        // Draw star with simple glow (using semi-transparent circles - more efficient)
        const glowSize = star.size * 2
        ctx.globalAlpha = star.opacity * 0.3
        ctx.fillStyle = "white"
        ctx.beginPath()
        ctx.arc(star.x, star.y, glowSize, 0, Math.PI * 2)
        ctx.fill()

        // Draw bright core
        ctx.globalAlpha = star.opacity
        ctx.beginPath()
        ctx.arc(star.x, star.y, star.size * 0.4, 0, Math.PI * 2)
        ctx.fill()
      })

      // Reset global alpha
      ctx.globalAlpha = 1

      animationFrameRef.current = requestAnimationFrame(animate)
    }

    animationFrameRef.current = requestAnimationFrame(animate)

    return () => {
      clearTimeout(resizeTimeout)
      window.removeEventListener("resize", debouncedResize)
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [targetFPS])

  // Always return same structure to avoid hydration mismatch
  if (!mounted) {
    return <div className="w-full h-full" />
  }

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full pointer-events-none"
      style={{ opacity: 0.7 }}
    />
  )
}
