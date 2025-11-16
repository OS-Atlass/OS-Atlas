"use client"

import { motion } from "framer-motion"
import { Target, Users, Zap } from "lucide-react"
import { useEffect, useState } from "react"
import { fetchOrganizations } from "@/lib/api"

export default function About() {
  const [organizationsCount, setOrganizationsCount] = useState<number | null>(
    null
  )
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadOrganizationsCount() {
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

    loadOrganizationsCount()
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
            <h2 className="text-4xl sm:text-5xl font-bold mb-6 bg-gradient-to-r from-white via-[#B899D6] to-[#8A6FA0] bg-clip-text text-transparent">
              Your Gateway to Open Source Success
            </h2>
            <p className="text-lg text-white/90 mb-6 leading-relaxed">
              OS Atlas (Open Source Atlas) is designed to help developers like
              you navigate the world of open-source mentorship programs. We
              aggregate data from major programs including Google Summer of
              Code, LFX Mentorship, Summer of Bitcoin, ESoC, and more.
            </p>
            <p className="text-lg text-white/90 mb-8 leading-relaxed">
              By connecting your GitHub account, we provide personalized
              recommendations based on your coding activity, preferred
              technologies, and project interests. Our platform integrates
              seamlessly with{" "}
              <span className="font-semibold text-[#B899D6]">
                GSoCOrganizations.dev
              </span>{" "}
              to bring you the most comprehensive organization database
              available.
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
                  1,000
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
