"use client"

import { motion } from "framer-motion"
import {
  Calendar,
  Building2,
  User,
  Bell,
  BookOpen,
  TrendingUp,
} from "lucide-react"

const features = [
  {
    icon: Calendar,
    title: "Program Tracker",
    description:
      "View all major open-source programs with deadlines, application periods, and important dates in one centralized dashboard.",
    color: "bg-gradient-to-br from-[#002244] to-[#0055AA]",
    bgColor: "bg-[#000000]/40 backdrop-blur-md",
    borderColor: "border-[#0055AA]/30 hover:border-[#0077DD]",
  },
  {
    icon: Building2,
    title: "Organization Explorer",
    description:
      "Inspired by GSoCOrganizations.dev — browse hundreds of organizations, filter by technologies, topics, and program participation.",
    color: "bg-gradient-to-br from-[#002244] to-[#0055AA]",
    bgColor: "bg-[#000000]/40 backdrop-blur-md",
    borderColor: "border-[#0055AA]/30 hover:border-[#0077DD]",
  },
  {
    icon: User,
    title: "Personal Dashboard",
    description:
      "Tailored recommendations using your GitHub data. Get matched with organizations that align with your skills and interests.",
    color: "bg-gradient-to-br from-[#002244] to-[#0055AA]",
    bgColor: "bg-[#000000]/40 backdrop-blur-md",
    borderColor: "border-[#0055AA]/30 hover:border-[#0077DD]",
  },
  {
    icon: Bell,
    title: "Reminders & Notifications",
    description:
      "Stay ahead of every application deadline with smart reminders and real-time notifications for your tracked programs.",
    color: "bg-gradient-to-br from-[#002244] to-[#0055AA]",
    bgColor: "bg-[#000000]/40 backdrop-blur-md",
    borderColor: "border-[#0055AA]/30 hover:border-[#0077DD]",
  },
  {
    icon: BookOpen,
    title: "Preparation Resources",
    description:
      "Learn from past contributors and mentors. Access guides, proposal templates, and success stories from previous participants.",
    color: "bg-gradient-to-br from-[#002244] to-[#0055AA]",
    bgColor: "bg-[#000000]/40 backdrop-blur-md",
    borderColor: "border-[#0055AA]/30 hover:border-[#0077DD]",
  },
  {
    icon: TrendingUp,
    title: "Progress Tracking",
    description:
      "Track your application progress, save favorite organizations, and monitor your preparation journey all in one place.",
    color: "bg-gradient-to-br from-[#002244] to-[#0055AA]",
    bgColor: "bg-[#000000]/40 backdrop-blur-md",
    borderColor: "border-[#0055AA]/30 hover:border-[#0077DD]",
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
          <h2 className="text-4xl sm:text-5xl font-bold mb-4 bg-gradient-to-r from-white via-[#0077DD] to-[#0055AA] bg-clip-text text-transparent">
            Everything You Need to Succeed
          </h2>
          <p className="text-xl text-white/70 max-w-2xl mx-auto">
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
                className={`group p-8 ${feature.bgColor} rounded-2xl border-2 ${feature.borderColor} hover:shadow-2xl transition-all duration-300 relative overflow-hidden`}
              >
                {/* Shine effect on hover */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />

                <div
                  className={`w-14 h-14 ${feature.color} rounded-xl flex items-center justify-center mb-5 shadow-lg group-hover:scale-110 transition-transform duration-300 border border-[#0055AA]/50`}
                >
                  <Icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3 group-hover:text-[#0077DD] transition-colors">
                  {feature.title}
                </h3>
                <p className="text-white/70 leading-relaxed">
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
