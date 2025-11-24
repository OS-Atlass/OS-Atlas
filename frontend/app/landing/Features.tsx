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
    <section className="relative py-24">
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl sm:text-5xl font-bold mb-4 bg-gradient-to-r from-foreground via-[#8A6FA0] to-[#8A6FA0] dark:from-white dark:via-[#B899D6] dark:to-[#8A6FA0] bg-clip-text text-transparent">
            Everything You Need to Succeed
          </h2>
          <p className="text-xl text-muted-foreground dark:text-white/70 max-w-2xl mx-auto">
            Powerful features designed to help you navigate open-source programs
            with confidence
          </p>
        </motion.div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                whileHover={{ scale: 1.02, y: -5 }}
                className={`group p-8 bg-card/50 dark:${feature.bgColor} rounded-2xl border-2 border-border dark:${feature.borderColor} hover:shadow-2xl hover:shadow-[#8A6FA0]/20 transition-all duration-300 relative overflow-hidden`}
              >
                {/* Enhanced shine effect on hover */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-in-out" />

                {/* Glow effect on hover */}
                <div className="absolute inset-0 bg-gradient-to-br from-[#8A6FA0]/0 via-[#8A6FA0]/0 to-[#8A6FA0]/0 group-hover:from-[#8A6FA0]/10 group-hover:via-[#B899D6]/5 group-hover:to-[#8A6FA0]/10 transition-all duration-300 rounded-2xl" />

                <motion.div
                  className={`w-14 h-14 ${feature.color} rounded-xl flex items-center justify-center mb-5 shadow-lg border border-[#8A6FA0]/50 relative`}
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  transition={{ duration: 0.3 }}
                >
                  <Icon className="w-7 h-7 text-white" />
                  {/* Icon glow on hover */}
                  <div className="absolute inset-0 bg-gradient-to-br from-[#B899D6]/0 to-[#8A6FA0]/0 group-hover:from-[#B899D6]/30 group-hover:to-[#8A6FA0]/30 rounded-xl transition-all duration-300 blur-sm" />
                </motion.div>
                <h3 className="text-xl font-bold text-foreground dark:text-white mb-3 group-hover:text-[#8A6FA0] dark:group-hover:text-[#B899D6] transition-colors duration-300">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground dark:text-white/70 leading-relaxed group-hover:text-foreground/90 dark:group-hover:text-white/80 transition-colors duration-300">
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
