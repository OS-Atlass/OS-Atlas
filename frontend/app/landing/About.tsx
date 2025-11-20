"use client"

import { motion } from "framer-motion"
import { Target, Users, Zap } from "lucide-react"
import { useEffect, useState } from "react"
import { fetchOrganizations, fetchUserCount } from "@/lib/api"

export default function About() {
  const [organizationsCount, setOrganizationsCount] = useState<number | null>(
    null
  )
  const [usersCount, setUsersCount] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      try {
        // Fetch organizations data to get total count
        const orgsResponse = await fetchOrganizations({
          limit: 1, // Only need total count, not actual data
        })

        if (orgsResponse?.pagination?.total !== undefined) {
          setOrganizationsCount(orgsResponse.pagination.total)
        } else {
          // Fallback if response structure is unexpected
          setOrganizationsCount(null)
        }

        // Fetch user count from Supabase
        try {
          const userCountResponse = await fetchUserCount()
          if (userCountResponse?.count !== undefined) {
            setUsersCount(userCountResponse.count)
          }
        } catch (userError) {
          // Log error in development mode for debugging
          if (process.env.NODE_ENV === "development") {
            console.warn("Failed to load user count:", userError)
          }
          // Keep usersCount as null to show fallback value
        }
      } catch (error) {
        // Log error in development mode for debugging
        if (process.env.NODE_ENV === "development") {
          console.warn("Failed to load organizations count:", error)
        }
        // Set to null to show fallback value
        setOrganizationsCount(null)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  const formatNumber = (num: number) => {
    // Show exact number with comma formatting for readability
    return num.toLocaleString()
  }

  return (
    <section className="relative py-24">
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#271E37]/60 backdrop-blur-md rounded-full border border-[#8A6FA0]/40 mb-6"
            >
              <div className="w-2 h-2 bg-[#B899D6] rounded-full animate-pulse" />
              <span className="text-sm font-medium text-white/90">
                Empowering Developers Worldwide
              </span>
            </motion.div>

            {/* Main Heading */}
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="text-5xl sm:text-6xl lg:text-7xl font-extrabold mb-6 leading-tight"
            >
              <span className="block bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent bg-[length:200%_auto] animate-shimmer">
                Your Gateway to
              </span>
              <span
                className="block mt-2 bg-gradient-to-r from-[#8A6FA0] via-[#B899D6] to-[#8A6FA0] bg-clip-text text-transparent bg-[length:200%_auto] animate-shimmer"
                style={{ animationDelay: "0.2s" }}
              >
                Open Source
              </span>
              <span
                className="block mt-2 bg-gradient-to-r from-[#B899D6] via-white to-[#B899D6] bg-clip-text text-transparent bg-[length:200%_auto] animate-shimmer"
                style={{ animationDelay: "0.4s" }}
              >
                Success
              </span>
            </motion.h2>
            <p className="text-lg text-white/90 mb-6 leading-relaxed">
              OS Atlas (Open Source Atlas) is designed to help developers like
              you navigate the world of open-source mentorship programs. We
              aggregate data from major programs including Google Summer of
              Code, LFX Mentorship, Summer of Bitcoin, ESoC, and more.
            </p>
            <p className="text-lg text-white/90 mb-8 leading-relaxed">
              By connecting your GitHub account, we provide personalized
              recommendations based on your coding activity, preferred
              technologies, and project interests. Our platform brings you the
              most comprehensive organization database available.
            </p>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-6">
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="p-4 bg-[#271E37]/40 backdrop-blur-md rounded-xl border border-[#8A6FA0]/30"
              >
                <div className="text-4xl font-extrabold bg-gradient-to-r from-[#8A6FA0] to-[#B899D6] bg-clip-text text-transparent mb-2">
                  {loading ? (
                    <span className="inline-block w-16 h-8 bg-[#8A6FA0]/20 rounded animate-pulse" />
                  ) : organizationsCount !== null ? (
                    formatNumber(organizationsCount)
                  ) : (
                    "1,000"
                  )}
                </div>
                <div className="text-sm font-medium text-white/70">
                  Organizations
                </div>
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="p-4 bg-[#271E37]/40 backdrop-blur-md rounded-xl border border-[#8A6FA0]/30"
              >
                <div className="text-4xl font-extrabold bg-gradient-to-r from-[#8A6FA0] to-[#B899D6] bg-clip-text text-transparent mb-2">
                  4
                </div>
                <div className="text-sm font-medium text-white/70">
                  Programs
                </div>
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="p-4 bg-[#271E37]/40 backdrop-blur-md rounded-xl border border-[#8A6FA0]/30"
              >
                <div className="text-4xl font-extrabold bg-gradient-to-r from-[#8A6FA0] to-[#B899D6] bg-clip-text text-transparent mb-2">
                  {loading ? (
                    <span className="inline-block w-16 h-8 bg-[#8A6FA0]/20 rounded animate-pulse" />
                  ) : usersCount !== null ? (
                    formatNumber(usersCount)
                  ) : (
                    "1,000"
                  )}
                </div>
                <div className="text-sm font-medium text-white/70">
                  Developers
                </div>
              </motion.div>
            </div>
          </motion.div>

          {/* Right Icons */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="grid grid-cols-2 gap-6"
          >
            <motion.div
              whileHover={{ scale: 1.03, y: -5 }}
              className="p-6 bg-[#271E37]/40 backdrop-blur-md rounded-2xl border-2 border-[#8A6FA0]/30 hover:border-[#B899D6] transition-all shadow-md hover:shadow-xl"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-[#533F67] to-[#8A6FA0] rounded-xl flex items-center justify-center mb-4 shadow-lg border border-[#8A6FA0]/50">
                <Target className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-bold text-white mb-2">Clear Mission</h3>
              <p className="text-sm text-white/70">
                Help developers find their perfect open-source opportunity
              </p>
            </motion.div>
            <motion.div
              whileHover={{ scale: 1.03, y: -5 }}
              className="p-6 bg-[#271E37]/40 backdrop-blur-md rounded-2xl border-2 border-[#8A6FA0]/30 hover:border-[#B899D6] transition-all shadow-md hover:shadow-xl"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-[#533F67] to-[#8A6FA0] rounded-xl flex items-center justify-center mb-4 shadow-lg border border-[#8A6FA0]/50">
                <Users className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-bold text-white mb-2">Community Driven</h3>
              <p className="text-sm text-white/70">
                Built by developers, for developers
              </p>
            </motion.div>
            <motion.div
              whileHover={{ scale: 1.03, y: -5 }}
              className="p-6 bg-[#271E37]/40 backdrop-blur-md rounded-2xl border-2 border-[#8A6FA0]/30 hover:border-[#B899D6] transition-all shadow-md hover:shadow-xl col-span-2"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-[#533F67] to-[#8A6FA0] rounded-xl flex items-center justify-center mb-4 shadow-lg border border-[#8A6FA0]/50">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-bold text-white mb-2">
                Smart Personalization
              </h3>
              <p className="text-sm text-white/70">
                AI-powered recommendations based on your GitHub activity and
                preferences
              </p>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
