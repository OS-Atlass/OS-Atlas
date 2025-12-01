"use client"

import { motion } from "framer-motion"
import { ArrowRight, Users, Building2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { fetchUserCount } from "@/lib/api"

export default function CTA() {
  const router = useRouter()
  const [userCount, setUserCount] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Use AbortController for cleanup and better error handling
    const abortController = new AbortController()

    async function loadUserCount() {
      try {
        const response = await fetchUserCount()
        if (!abortController.signal.aborted && response?.count !== undefined) {
          setUserCount(response.count)
        } else if (!abortController.signal.aborted) {
          setUserCount(null)
        }
      } catch (error) {
        // Only update state if component is still mounted
        if (!abortController.signal.aborted) {
          if (process.env.NODE_ENV === "development") {
            console.warn("Failed to load user count:", error)
          }
          setUserCount(null)
        }
      } finally {
        if (!abortController.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadUserCount()

    return () => {
      abortController.abort()
    }
  }, [])

  const formatDeveloperCount = (count: number | null): string => {
    if (count === null) {
      return "1,000+"
    }
    // Format with locale and add "+" suffix
    return `${count.toLocaleString()}+`
  }

  const handleExploreClick = () => {
    router.push("/organizations?program=GSoC")
  }

  return (
    <section className="relative py-12 sm:py-16 md:py-20 lg:py-24">
      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="inline-flex items-center space-x-2 px-4 sm:px-5 py-2 sm:py-2.5 bg-muted/50 dark:bg-[#271E37]/40 backdrop-blur-md border border-border dark:border-[#8A6FA0]/30 text-foreground dark:text-white rounded-full text-xs sm:text-sm font-semibold mb-4 sm:mb-6 shadow-lg"
        >
          <Users className="w-3 h-3 sm:w-4 sm:h-4" />
          <span className="text-xs sm:text-sm">
            Join{" "}
            {loading ? (
              <span className="inline-block w-12 sm:w-16 h-3 sm:h-4 bg-white/20 rounded animate-pulse" />
            ) : (
              formatDeveloperCount(userCount)
            )}{" "}
            developers tracking open-source opportunities!
          </span>
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold mb-4 sm:mb-6 leading-tight px-4 sm:px-0"
        >
          <span className="bg-gradient-to-r from-foreground via-[#8A6FA0] to-foreground dark:from-white dark:via-[#B899D6] dark:to-white bg-clip-text text-transparent drop-shadow-sm">
            Ready to Start Your
          </span>
          <br />
          <span className="bg-gradient-to-r from-[#8A6FA0] via-[#B899D6] to-[#8A6FA0] bg-clip-text text-transparent animate-gradient bg-[length:200%_auto]">
            Open Source Journey?
          </span>
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-base sm:text-lg md:text-xl text-foreground/90 dark:text-white/90 mb-6 sm:mb-8 md:mb-10 max-w-2xl mx-auto leading-relaxed font-medium px-4 sm:px-0"
        >
          Discover thousands of organizations, filter by technologies and
          programs, and find the perfect open-source opportunity for your
          journey.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.6, delay: 0.3 }}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.98 }}
        >
          <button
            onClick={handleExploreClick}
            className="group relative inline-flex items-center space-x-2 sm:space-x-3 px-6 sm:px-8 md:px-10 py-3 sm:py-4 md:py-5 bg-gradient-to-r from-[#533F67] via-[#8A6FA0] to-[#533F67] bg-[length:200%_auto] text-white rounded-xl sm:rounded-2xl font-bold text-sm sm:text-base md:text-lg hover:bg-[position:100%_0] transition-all duration-500 shadow-[0_20px_60px_rgba(138,111,160,0.4)] hover:shadow-[0_25px_80px_rgba(138,111,160,0.6)] border-2 border-[#8A6FA0]/50 backdrop-blur-sm overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
            <Building2 className="w-5 h-5 sm:w-6 sm:h-6 relative z-10" />
            <span className="relative z-10">Explore Organizations</span>
            <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform relative z-10" />
          </button>
        </motion.div>
      </div>
    </section>
  )
}
