"use client"

import { motion } from "framer-motion"
import {
  Clock,
  Search,
  LayoutDashboard,
  AlertCircle,
  GraduationCap,
  BarChart,
} from "lucide-react"

const features = [
  {
    icon: Clock,
    title: "Program Tracker",
    description:
      "View all major open-source programs with deadlines, application periods, and important dates in one centralized dashboard.",
    color: "bg-gradient-to-br from-[#533F67] to-[#8A6FA0]",
    bgColor: "bg-[#271E37]/40 backdrop-blur-md",
    borderColor: "border-[#8A6FA0]/30 hover:border-[#B899D6]",
  },
  {
    icon: Search,
    title: "Organization Explorer",
    description:
      "Browse hundreds of organizations, filter by technologies, topics, and program participation to find your perfect match.",
    color: "bg-gradient-to-br from-[#533F67] to-[#8A6FA0]",
    bgColor: "bg-[#271E37]/40 backdrop-blur-md",
    borderColor: "border-[#8A6FA0]/30 hover:border-[#B899D6]",
  },
  {
    icon: LayoutDashboard,
    title: "Personal Dashboard",
    description:
      "Tailored recommendations using your GitHub data. Get matched with organizations that align with your skills and interests.",
    color: "bg-gradient-to-br from-[#533F67] to-[#8A6FA0]",
    bgColor: "bg-[#271E37]/40 backdrop-blur-md",
    borderColor: "border-[#8A6FA0]/30 hover:border-[#B899D6]",
  },
  {
    icon: AlertCircle,
    title: "Reminders & Notifications",
    description:
      "Stay ahead of every application deadline with smart reminders and real-time notifications for your tracked programs.",
    color: "bg-gradient-to-br from-[#533F67] to-[#8A6FA0]",
    bgColor: "bg-[#271E37]/40 backdrop-blur-md",
    borderColor: "border-[#8A6FA0]/30 hover:border-[#B899D6]",
  },
  {
    icon: GraduationCap,
    title: "Preparation Resources",
    description:
      "Learn from past contributors and mentors. Access guides, proposal templates, and success stories from previous participants.",
    color: "bg-gradient-to-br from-[#533F67] to-[#8A6FA0]",
    bgColor: "bg-[#271E37]/40 backdrop-blur-md",
    borderColor: "border-[#8A6FA0]/30 hover:border-[#B899D6]",
  },
  {
    icon: BarChart,
    title: "Progress Tracking",
    description:
      "Track your application progress, save favorite organizations, and monitor your preparation journey all in one place.",
    color: "bg-gradient-to-br from-[#533F67] to-[#8A6FA0]",
    bgColor: "bg-[#271E37]/40 backdrop-blur-md",
    borderColor: "border-[#8A6FA0]/30 hover:border-[#B899D6]",
  },
]

export default function Features() {
  return (
    <section className="relative py-12 sm:py-16 md:py-20 lg:py-24">
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8 sm:mb-12 md:mb-16"
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-3 sm:mb-4 bg-gradient-to-r from-foreground via-[#8A6FA0] to-[#8A6FA0] dark:from-white dark:via-[#B899D6] dark:to-[#8A6FA0] bg-clip-text text-transparent px-4 sm:px-0">
            Everything You Need to Succeed
          </h2>
          <p className="text-base sm:text-lg md:text-xl text-muted-foreground dark:text-white/70 max-w-2xl mx-auto px-4 sm:px-0">
            Powerful features designed to help you navigate open-source programs
            with confidence
          </p>
        </motion.div>

        {/* Features Grid */}
        <div className="grid sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 md:gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: index * 0.05 }}
                whileHover={{ scale: 1.02, y: -3 }}
                className={`group p-5 sm:p-6 md:p-8 bg-card/50 dark:${feature.bgColor} rounded-xl sm:rounded-2xl border-2 border-border dark:${feature.borderColor} hover:shadow-2xl hover:shadow-[#8A6FA0]/20 transition-all duration-300 relative overflow-hidden`}
              >
                {/* Simplified shine effect on hover */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-in-out" />

                <div
                  className={`w-12 h-12 sm:w-14 sm:h-14 ${feature.color} rounded-lg sm:rounded-xl flex items-center justify-center mb-4 sm:mb-5 shadow-lg border border-[#8A6FA0]/50 relative`}
                >
                  <Icon className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-foreground dark:text-white mb-2 sm:mb-3 group-hover:text-[#8A6FA0] dark:group-hover:text-[#B899D6] transition-colors duration-300">
                  {feature.title}
                </h3>
                <p className="text-sm sm:text-base text-muted-foreground dark:text-white/70 leading-relaxed group-hover:text-foreground/90 dark:group-hover:text-white/80 transition-colors duration-300">
                  {feature.description}
                </p>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
