"use client"

import { motion } from "framer-motion"
import { Target, Users, Zap, Search, BarChart3, GitBranch } from "lucide-react"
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
          // Set count if it's a valid number (including 0, which means no users)
          if (
            userCountResponse?.count !== undefined &&
            typeof userCountResponse.count === "number"
          ) {
            setUsersCount(userCountResponse.count)
          } else {
            // If count is invalid, keep it as null to show fallback
            setUsersCount(null)
          }
        } catch (userError) {
          // Log error in development mode for debugging
          if (process.env.NODE_ENV === "development") {
            console.warn("Failed to load user count:", userError)
          }
          // Keep usersCount as null to show fallback value
          setUsersCount(null)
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
    <section className="relative py-20">
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-2 gap-12 items-stretch">
          {/* Left Content */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="space-y-8 h-full flex flex-col"
          >
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.1 }}
              className="inline-flex items-center space-x-2 px-5 py-2.5 bg-muted/50 dark:bg-[#271E37]/40 backdrop-blur-md border border-border dark:border-[#8A6FA0]/30 text-foreground dark:text-white rounded-full text-sm font-semibold w-fit shadow-lg"
            >
              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
              <span>Discover Your Perfect Open Source Opportunity</span>
            </motion.div>

            {/* Main Heading - Redesigned */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="space-y-3"
            >
              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight">
                <span className="block text-foreground dark:text-white">
                  Your Gateway to
                </span>
                <span className="block bg-gradient-to-r from-[#8A6FA0] via-[#B899D6] to-[#8A6FA0] bg-clip-text text-transparent">
                  Open Source
                </span>
                <span className="block bg-gradient-to-r from-[#8A6FA0] via-foreground to-[#8A6FA0] dark:from-[#B899D6] dark:via-white dark:to-[#B899D6] bg-clip-text text-transparent">
                  Success
                </span>
              </h2>
            </motion.div>

            {/* Description */}
            <div className="space-y-4">
              <p className="text-base text-foreground/80 dark:text-white/80 leading-relaxed">
                OS Atlas (Open Source Atlas) is designed to help developers like
                you navigate the world of open-source mentorship programs. We
                aggregate data from major programs including Google Summer of
                Code, LFX Mentorship, Summer of Bitcoin, ESoC, and more.
              </p>
              <p className="text-base text-foreground/80 dark:text-white/80 leading-relaxed">
                By connecting your GitHub account, we provide personalized
                recommendations based on your coding activity, preferred
                technologies, and project interests. Our platform brings you the
                most comprehensive organization database available.
              </p>
            </div>

            {/* Stats - Redesigned */}
            <div className="grid grid-cols-3 gap-4 pt-4">
              <motion.div
                whileHover={{ scale: 1.05, y: -2 }}
                className="p-5 bg-card/50 dark:bg-gradient-to-br dark:from-[#271E37]/60 dark:to-[#1A1528]/60 backdrop-blur-md rounded-xl border border-border dark:border-[#8A6FA0]/30 shadow-lg hover:border-[#8A6FA0]/50 transition-all"
              >
                <div className="text-3xl font-extrabold bg-gradient-to-r from-[#8A6FA0] to-[#B899D6] bg-clip-text text-transparent mb-2">
                  {loading ? (
                    <span className="inline-block w-14 h-7 bg-[#8A6FA0]/20 rounded animate-pulse" />
                  ) : organizationsCount !== null ? (
                    formatNumber(organizationsCount)
                  ) : (
                    "1,000"
                  )}
                </div>
                <div className="text-xs font-medium text-muted-foreground dark:text-white/60">
                  Organizations
                </div>
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.05, y: -2 }}
                className="p-5 bg-card/50 dark:bg-gradient-to-br dark:from-[#271E37]/60 dark:to-[#1A1528]/60 backdrop-blur-md rounded-xl border border-border dark:border-[#8A6FA0]/30 shadow-lg hover:border-[#8A6FA0]/50 transition-all"
              >
                <div className="text-3xl font-extrabold bg-gradient-to-r from-[#8A6FA0] to-[#B899D6] bg-clip-text text-transparent mb-2">
                  4
                </div>
                <div className="text-xs font-medium text-muted-foreground dark:text-white/60">
                  Programs
                </div>
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.05, y: -2 }}
                className="p-5 bg-card/50 dark:bg-gradient-to-br dark:from-[#271E37]/60 dark:to-[#1A1528]/60 backdrop-blur-md rounded-xl border border-border dark:border-[#8A6FA0]/30 shadow-lg hover:border-[#8A6FA0]/50 transition-all"
              >
                <div className="text-3xl font-extrabold bg-gradient-to-r from-[#8A6FA0] to-[#B899D6] bg-clip-text text-transparent mb-2">
                  {loading ? (
                    <span className="inline-block w-14 h-7 bg-[#8A6FA0]/20 rounded animate-pulse" />
                  ) : usersCount !== null ? (
                    formatNumber(usersCount)
                  ) : (
                    "1,000"
                  )}
                </div>
                <div className="text-xs font-medium text-muted-foreground dark:text-white/60">
                  Developers
                </div>
              </motion.div>
            </div>
          </motion.div>

          {/* Right Bento Grid - Feature Cards */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="grid grid-cols-2 gap-4 h-full"
          >
            {/* Card 1: Clear Mission */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1 }}
              whileHover={{ scale: 1.02, y: -3 }}
              className="p-6 bg-card/50 dark:bg-gradient-to-br dark:from-[#271E37]/60 dark:to-[#1A1528]/60 backdrop-blur-md rounded-2xl border border-border dark:border-[#8A6FA0]/30 hover:border-[#8A6FA0]/50 dark:hover:border-[#B899D6]/50 transition-all shadow-lg hover:shadow-xl"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-[#533F67] to-[#8A6FA0] rounded-xl flex items-center justify-center mb-4 shadow-lg border border-[#8A6FA0]/50">
                <Target className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-bold text-foreground dark:text-white text-base mb-2">
                Clear Mission
              </h3>
              <p className="text-sm text-muted-foreground dark:text-white/70 leading-relaxed">
                Help developers find their perfect open-source opportunity
              </p>
            </motion.div>

            {/* Card 2: Community Driven */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
              whileHover={{ scale: 1.02, y: -3 }}
              className="p-6 bg-card/50 dark:bg-gradient-to-br dark:from-[#271E37]/60 dark:to-[#1A1528]/60 backdrop-blur-md rounded-2xl border border-border dark:border-[#8A6FA0]/30 hover:border-[#8A6FA0]/50 dark:hover:border-[#B899D6]/50 transition-all shadow-lg hover:shadow-xl"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-[#533F67] to-[#8A6FA0] rounded-xl flex items-center justify-center mb-4 shadow-lg border border-[#8A6FA0]/50">
                <Users className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-bold text-foreground dark:text-white text-base mb-2">
                Community Driven
              </h3>
              <p className="text-sm text-muted-foreground dark:text-white/70 leading-relaxed">
                Built by developers, for developers
              </p>
            </motion.div>

            {/* Card 3: Smart Personalization - Spans 2 columns */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.3 }}
              whileHover={{ scale: 1.01, y: -3 }}
              className="col-span-2 p-6 bg-muted/50 dark:bg-gradient-to-br dark:from-[#271E37]/60 dark:to-[#1A1528]/60 backdrop-blur-md rounded-2xl border border-border dark:border-[#8A6FA0]/30 hover:border-[#8A6FA0]/50 dark:hover:border-[#B899D6]/50 transition-all shadow-lg hover:shadow-xl"
            >
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 bg-gradient-to-br from-[#533F67] to-[#8A6FA0] rounded-xl flex items-center justify-center shadow-lg border border-[#8A6FA0]/50 flex-shrink-0">
                  <Zap className="w-7 h-7 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-foreground dark:text-white text-lg mb-2">
                    Smart Personalization
                  </h3>
                  <p className="text-sm text-muted-foreground dark:text-white/70 leading-relaxed">
                    AI-powered recommendations based on your GitHub activity and
                    preferences
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Card 4: Advanced Search */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.4 }}
              whileHover={{ scale: 1.02, y: -3 }}
              className="p-6 bg-card/50 dark:bg-gradient-to-br dark:from-[#271E37]/60 dark:to-[#1A1528]/60 backdrop-blur-md rounded-2xl border border-border dark:border-[#8A6FA0]/30 hover:border-[#8A6FA0]/50 dark:hover:border-[#B899D6]/50 transition-all shadow-lg hover:shadow-xl"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-[#533F67] to-[#8A6FA0] rounded-xl flex items-center justify-center mb-4 shadow-lg border border-[#8A6FA0]/50">
                <Search className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-bold text-foreground dark:text-white text-base mb-2">
                Advanced Search
              </h3>
              <p className="text-sm text-muted-foreground dark:text-white/70 leading-relaxed">
                Filter organizations by technologies, categories, and more
              </p>
            </motion.div>

            {/* Card 5: Real-time Analytics */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.5 }}
              whileHover={{ scale: 1.02, y: -3 }}
              className="p-6 bg-card/50 dark:bg-gradient-to-br dark:from-[#271E37]/60 dark:to-[#1A1528]/60 backdrop-blur-md rounded-2xl border border-border dark:border-[#8A6FA0]/30 hover:border-[#8A6FA0]/50 dark:hover:border-[#B899D6]/50 transition-all shadow-lg hover:shadow-xl"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-[#533F67] to-[#8A6FA0] rounded-xl flex items-center justify-center mb-4 shadow-lg border border-[#8A6FA0]/50">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-bold text-foreground dark:text-white text-base mb-2">
                Real-time Analytics
              </h3>
              <p className="text-sm text-muted-foreground dark:text-white/70 leading-relaxed">
                Track program trends and organization insights
              </p>
            </motion.div>

            {/* Card 6: GitHub Integration - Spans 2 columns */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.6 }}
              whileHover={{ scale: 1.01, y: -3 }}
              className="col-span-2 p-6 bg-muted/50 dark:bg-gradient-to-br dark:from-[#271E37]/60 dark:to-[#1A1528]/60 backdrop-blur-md rounded-2xl border border-border dark:border-[#8A6FA0]/30 hover:border-[#8A6FA0]/50 dark:hover:border-[#B899D6]/50 transition-all shadow-lg hover:shadow-xl"
            >
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 bg-gradient-to-br from-[#533F67] to-[#8A6FA0] rounded-xl flex items-center justify-center shadow-lg border border-[#8A6FA0]/50 flex-shrink-0">
                  <GitBranch className="w-7 h-7 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-foreground dark:text-white text-lg mb-2">
                    GitHub Integration
                  </h3>
                  <p className="text-sm text-muted-foreground dark:text-white/70 leading-relaxed">
                    Connect your GitHub account for personalized project
                    recommendations based on your coding history
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
