"use client"

import { motion } from "framer-motion"

interface PricingToggleProps {
  period: "monthly" | "quarterly" | "halfYearly"
  setPeriod: (period: "monthly" | "quarterly" | "halfYearly") => void
}

export function PricingToggle({ period, setPeriod }: PricingToggleProps) {
  return (
    <div className="relative flex w-fit items-center rounded-full bg-secondary p-1 shadow-sm ring-1 ring-border dark:bg-gray-900 dark:ring-gray-800">
      <button
        onClick={() => setPeriod("monthly")}
        className={`relative z-10 px-6 py-2 text-sm font-medium transition-colors ${
          period === "monthly"
            ? "text-primary-foreground"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        Monthly
        {period === "monthly" && (
          <motion.div
            layoutId="toggle-pill"
            className="absolute inset-0 -z-10 rounded-full bg-primary"
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          />
        )}
      </button>
      <button
        onClick={() => setPeriod("quarterly")}
        className={`relative z-10 px-6 py-2 text-sm font-medium transition-colors ${
          period === "quarterly"
            ? "text-primary-foreground"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        Quarterly
        {period === "quarterly" && (
          <motion.div
            layoutId="toggle-pill"
            className="absolute inset-0 -z-10 rounded-full bg-primary"
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          />
        )}
      </button>
      <button
        onClick={() => setPeriod("halfYearly")}
        className={`relative z-10 px-6 py-2 text-sm font-medium transition-colors ${
          period === "halfYearly"
            ? "text-primary-foreground"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        Half-Yearly
        {period === "halfYearly" && (
          <motion.div
            layoutId="toggle-pill"
            className="absolute inset-0 -z-10 rounded-full bg-primary"
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          />
        )}
      </button>
    </div>
  )
}
