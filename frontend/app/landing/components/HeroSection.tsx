"use client"

import { motion } from "framer-motion"
import Link from "next/link"
import CountUp from "@/components/CountUp"

import RotatingText from "@/components/RotatingText"
import TextType from "@/components/TextType"
import { DashboardPreview } from "./DashboardPreview"
import {
  IconArrowRight,
  IconSparkles,
  IconBuildingSkyscraper,
  IconCode,
  IconUsers,
} from "@tabler/icons-react"
import LogoLoop from "@/components/LogoLoop"
import { FaGithub, FaSlack, FaGitlab, FaDiscord } from "react-icons/fa"
import {
  SiJira,
  SiNotion,
  SiGooglemeet,
  SiZulip,
  SiJitsi,
} from "react-icons/si"
import { useEffect, useState } from "react"
import { fetchSummaryStatistics } from "@/lib/api"

export const HeroSection = () => {
  const [stats, setStats] = useState({
    organizationsCount: 0,
    contributorsCount: 0,
  })

  useEffect(() => {
    const loadStats = async () => {
      try {
        const data = await fetchSummaryStatistics()
        console.log("Hero statistics loaded:", data)
        setStats(data)
      } catch (error) {
        console.error("Failed to load hero statistics:", error)
      }
    }
    loadStats()
  }, [])

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.3,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const },
    },
  }

  return (
    <section className="relative pt-[120px] pb-16 lg:pt-[100px] lg:pb-20 overflow-hidden">
      <div className="container mx-auto px-6 relative z-10">
        {/* Full Screen Intro Section */}
        <div className="min-h-[calc(100vh-120px)] flex flex-col justify-center ">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="max-w-5xl mx-auto text-center"
          >
            {/* Headline */}
            <motion.h1
              variants={itemVariants}
              className="text-5xl lg:text-[80px] font-black tracking-tight text-white mb-8 leading-[1.1] sm:leading-[0.9] flex flex-col sm:flex-row flex-wrap justify-center items-center sm:gap-x-2"
            >
              <span className="flex items-center gap-x-2">
                Build
                <RotatingText
                  texts={["Better.", "Learn.", "Faster."]}
                  mainClassName="overflow-visible inline-flex"
                  style={{ perspective: "1000px" }}
                  splitLevelClassName="overflow-visible"
                  elementLevelClassName="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-500 to-cyan-400 py-1"
                  staggerDuration={0}
                  splitBy="words"
                  rotationInterval={3000}
                  initial={{ opacity: 0, x: -20, filter: "blur(10px)" }}
                  animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, x: 20, filter: "blur(10px)" }}
                  transition={{ type: "spring", damping: 20, stiffness: 150 }}
                />
              </span>
              <span className="sm:ml-2">Contribute Smarter.</span>
            </motion.h1>

            {/* Subheadline */}
            <div className="text-gray-400 text-lg lg:text-xl max-w-2xl mx-auto mb-6 font-medium leading-relaxed min-h-[3.5rem] lg:min-h-[3rem]">
              <TextType
                text="Your all-in-one platform for open-source discovery, mentorship, analytics, and community."
                typingSpeed={30}
                loop={false}
                showCursor={true}
                cursorCharacter="_"
                cursorClassName="text-cyan-500"
                initialDelay={1500}
              />
            </div>

            {/* CTA Buttons */}
            <motion.div
              variants={itemVariants}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 py-4"
            >
              <Link href="/login">
                <button className="group relative w-full sm:w-auto overflow-hidden rounded-[20px] bg-cyan-500 p-[1px] transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_-5px_rgba(6,182,212,0.6)] active:scale-95">
                  <span className="absolute inset-[1px] rounded-[19px] bg-black/95 transition-colors duration-300 group-hover:bg-black/80" />
                  <span className="relative flex items-center gap-2 px-8 py-4 text-white font-bold text-lg">
                    <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 ease-in-out group-hover:translate-x-full" />
                    Get Started Free
                    <IconArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </span>
                </button>
              </Link>

              <Link href="/landing/organizations">
                <button className="group relative px-8 py-4 bg-white hover:bg-gray-100 border border-white rounded-[20px] transition-all duration-300 hover:scale-105 hover:shadow-[0_0_20px_rgba(255,255,255,0.3)] active:scale-95">
                  <span className="flex items-center gap-2 text-black font-bold text-lg">
                    <IconSparkles className="w-5 h-5 text-black transition-transform duration-300 group-hover:rotate-12" />
                    Explore Organizations
                  </span>
                </button>
              </Link>
            </motion.div>

            {/* Statistics Cards */}
            <motion.div
              variants={itemVariants}
              className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto mt-16"
            >
              {[
                {
                  icon: IconBuildingSkyscraper,
                  count: stats.organizationsCount,
                  suffix: stats.organizationsCount >= 1000 ? "+" : "",
                  label: "Organizations",
                  color: "text-cyan-400",
                  border: "group-hover:border-cyan-500/50",
                },
                {
                  icon: IconCode,
                  count: 4,
                  suffix: "",
                  label: "Open Programs",
                  color: "text-cyan-400",
                  border: "group-hover:border-cyan-500/50",
                },
                {
                  icon: IconUsers,
                  count: stats.contributorsCount,
                  suffix: stats.contributorsCount >= 1000 ? "+" : "",
                  label: "Contributors",
                  color: "text-cyan-400",
                  border: "group-hover:border-cyan-500/50",
                },
              ].map((stat, index) => (
                <div
                  key={index}
                  className={`group relative flex flex-col items-center justify-center p-6 rounded-[24px] border border-white/10 bg-black/40 backdrop-blur-xl transition-all duration-500 hover:-translate-y-1 hover:bg-black/50 hover:border-white/20 ${stat.border}`}
                >
                  <div className="relative mb-4">
                    <div
                      className={`absolute inset-0 blur-xl opacity-20 ${stat.color.replace("text-", "bg-")}`}
                    />
                    <stat.icon
                      className={`w-8 h-8 ${stat.color} relative z-10 transition-transform duration-500 group-hover:scale-110`}
                    />
                  </div>

                  <div className="flex items-center justify-center mb-1">
                    <span className="text-3xl lg:text-4xl font-black text-white tracking-tighter">
                      <CountUp to={stat.count} duration={3} />
                    </span>
                    <span
                      className={`text-2xl lg:text-3xl font-black ${stat.color} ml-0.5`}
                    >
                      {stat.suffix}
                    </span>
                  </div>

                  <div className="flex flex-col items-center">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-widest ${stat.color} brightness-125`}
                    >
                      {stat.label}
                    </span>
                  </div>

                  <div className="absolute top-4 right-4 w-2 h-2 rounded-full bg-white/10 group-hover:bg-cyan-500 group-hover:shadow-[0_0_12px_rgba(6,182,212,0.8)] transition-all duration-300" />
                </div>
              ))}
            </motion.div>
          </motion.div>
        </div>

        {/* Dashboard Visualization */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 1 }}
          className="relative mb-32 pt-10"
        >
          <DashboardPreview />
        </motion.div>

        {/* Tools Integration - Logo Loop */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={itemVariants}
          className="mb-12 max-w-6xl mx-auto"
        >
          <p className="text-center text-sm font-semibold text-gray-500 uppercase tracking-widest mb-8">
            Seamlessly Integrates With Your Ecosystem
          </p>
          <div className="w-full relative">
            <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-black via-black/80 to-transparent z-10" />
            <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-black via-black/80 to-transparent z-10" />
            <LogoLoop
              logos={[
                { node: <FaGithub className="text-white" />, title: "Github" },
                {
                  node: <FaSlack style={{ color: "#E01E5A" }} />,
                  title: "Slack",
                },
                {
                  node: <SiJitsi style={{ color: "#47D6FF" }} />,
                  title: "Jitsi",
                },
                {
                  node: <SiGooglemeet style={{ color: "#00897B" }} />,
                  title: "Google Meet",
                },
                {
                  node: <SiZulip style={{ color: "#6492F0" }} />,
                  title: "Zulip",
                },
                {
                  node: <SiJira style={{ color: "#2684FF" }} />,
                  title: "Jira",
                },
                {
                  node: <FaGitlab style={{ color: "#FC6D26" }} />,
                  title: "GitLab",
                },
                {
                  node: <FaDiscord style={{ color: "#5865F2" }} />,
                  title: "Discord",
                },
                { node: <SiNotion className="text-white" />, title: "Notion" },
              ]}
              speed={100}
              logoHeight={60}
              gap={80}
              pauseOnHover={true}
              scaleOnHover={true}
            />
          </div>
        </motion.div>
      </div>

      {/* Background Decorations */}
      <div className="absolute top-1/4 -left-64 w-96 h-96 bg-cyan-500/10 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-1/4 -right-64 w-96 h-96 bg-purple-500/10 blur-[120px] rounded-full pointer-events-none"></div>
    </section>
  )
}
