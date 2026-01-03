"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Check, Users, BadgeCheck, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "sonner"
import { motion } from "framer-motion"
import { Navbar } from "../components/Navbar"
import { Footer } from "../components/Footer"

type BillingPeriod = "monthly" | "quarterly" | "halfYearly"

interface PricingPlan {
  name: string
  description: string
  price: number
  features: string[]
  isTeam?: boolean
  teamSize?: number
  perMemberPrice?: number
}

const pricingData: Record<
  BillingPeriod,
  Omit<PricingPlan, "teamSize" | "perMemberPrice">[]
> = {
  monthly: [
    {
      name: "Free",
      description: "For the curious beginners",
      price: 0,
      features: [
        "Browse all organizations",
        "Search programs & filters",
        "View basic program stats",
        "Community Discord access",
        "Public profile",
        "Basic timeline view",
      ],
    },
    {
      name: "Pro",
      description: "Perfect for individual developers",
      price: 99,
      features: [
        "Full organization access",
        "Advanced search filters",
        "Save favorite projects",
        "Track your statistics",
        "Program timeline view",
        "Browse all programs",
      ],
    },
    {
      name: "Premium",
      description: "For power users and professionals",
      price: 299,
      features: [
        "All Pro features included",
        "Advanced analytics dashboard",
        "Showcase your projects",
        "Get mentor reviews",
        "Schedule mentor sessions",
        "Clear doubts instantly",
        "Join community chats",
        "Email notification alerts",
      ],
    },
  ],
  quarterly: [
    {
      name: "Free",
      description: "For the curious beginners",
      price: 0,
      features: [
        "Browse all organizations",
        "Search programs & filters",
        "View basic program stats",
        "Community Discord access",
        "Public profile",
        "Basic timeline view",
      ],
    },
    {
      name: "Pro",
      description: "Perfect for individual developers",
      price: 249,
      features: [
        "Full organization access",
        "Advanced search filters",
        "Save favorite projects",
        "Track your statistics",
        "Program timeline view",
        "Browse all programs",
      ],
    },
    {
      name: "Premium",
      description: "For power users and professionals",
      price: 749,
      features: [
        "All Pro features included",
        "Advanced analytics dashboard",
        "Showcase your projects",
        "Get mentor code reviews",
        "Schedule mentor sessions",
        "Clear doubts instantly",
        "Join community chats",
        "Email notification alerts",
      ],
    },
  ],
  halfYearly: [
    {
      name: "Free",
      description: "For the curious beginners",
      price: 0,
      features: [
        "Browse all organizations",
        "Search programs & filters",
        "View basic program stats",
        "Community Discord access",
        "Public profile",
        "Basic timeline view",
      ],
    },
    {
      name: "Pro",
      description: "Perfect for individual developers",
      price: 449,
      features: [
        "Full organization access",
        "Advanced search filters",
        "Save favorite projects",
        "Track your statistics",
        "Program timeline view",
        "Browse all programs",
      ],
    },
    {
      name: "Premium",
      description: "For power users and professionals",
      price: 1499,
      features: [
        "All Pro features included",
        "Advanced analytics dashboard",
        "Showcase your projects",
        "Get mentor code reviews",
        "Schedule mentor sessions",
        "Clear doubts instantly",
        "Join community chats",
        "Email notification alerts",
      ],
    },
  ],
}

const teamPricingData: Record<BillingPeriod, { pro: number; premium: number }> =
  {
    monthly: {
      pro: 449,
      premium: 1399,
    },
    quarterly: {
      pro: 1199,
      premium: 2999,
    },
    halfYearly: {
      pro: 1899,
      premium: 5499,
    },
  }

function PricingPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { isAuthenticated } = useAuth()
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>("monthly")
  const [teamSize, setTeamSize] = useState(5)

  const plans = pricingData[billingPeriod]
  const teamPricing = teamPricingData[billingPeriod]

  useEffect(() => {
    const fromLogin = searchParams.get("fromLogin")
    if (fromLogin === "true" && isAuthenticated) {
      toast.info("Payment feature integrated soon")
    }
  }, [searchParams, isAuthenticated])

  const calculateTeamPrice = (basePrice: number, size: number) => {
    const baseTeamPrice = basePrice
    const pricePerMember = baseTeamPrice / 5
    return Math.round(pricePerMember * size)
  }

  const proTeamPrice = calculateTeamPrice(teamPricing.pro, teamSize)
  const premiumTeamPrice = calculateTeamPrice(teamPricing.premium, teamSize)

  const getOriginalPrice = (price: number) => {
    const doubled = price * 2
    return Math.floor(doubled / 10) * 10 + 9
  }

  const periodLabel = {
    monthly: "Monthly",
    quarterly: "Quarterly",
    halfYearly: "Half-Yearly",
  }

  const handleGetStarted = (
    planType: "pro" | "premium" | "proTeam" | "premiumTeam"
  ) => {
    if (isAuthenticated) {
      toast.info(`Payment for ${planType} will be available soon`)
    } else {
      localStorage.setItem("auth_redirect", "/pricing?fromLogin=true")
      localStorage.setItem("selected_plan", planType)
      router.push("/login")
    }
  }

  return (
    <>
      <Navbar />
      <div className="relative min-h-screen bg-black overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-cyan-500/10 blur-[120px] rounded-full opacity-50" />
          <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-500/5 blur-[100px] rounded-full opacity-30" />
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-40 pb-24 relative z-10 selection:bg-cyan-500/30">
          {/* Header Section */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
            className="text-center mb-5"
          >
            <h1 className="text-4xl sm:text-8xl font-black tracking-tight mb-5 text-white leading-[0.9]">
              Scale Your <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-white to-purple-400 animate-gradient-x">
                Impact.
              </span>
            </h1>
            <p className="text-gray-400 text-lg sm:text-xl max-w-2xl mx-auto font-medium leading-relaxed">
              Institutional-grade access for the architects of the open-source
              future. Join the elite circle of OS Atlas contributors.
            </p>
          </motion.div>

          {/* Billing Toggle */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="flex justify-center mb-10"
          >
            <div className="inline-flex p-1.5 bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-2xl shadow-2xl relative">
              {(["monthly", "quarterly", "halfYearly"] as BillingPeriod[]).map(
                (period) => (
                  <button
                    key={period}
                    onClick={() => setBillingPeriod(period)}
                    className={cn(
                      "px-8 py-3 rounded-xl text-sm font-bold tracking-tight transition-all duration-300 relative z-10",
                      billingPeriod === period
                        ? "text-black"
                        : "text-gray-500 hover:text-gray-300"
                    )}
                  >
                    {billingPeriod === period && (
                      <motion.div
                        layoutId="activeTab"
                        className="absolute inset-0 bg-white shadow-[0_0_20px_rgba(255,255,255,0.3)] rounded-xl"
                        transition={{
                          type: "spring",
                          bounce: 0.15,
                          duration: 0.5,
                        }}
                      />
                    )}
                    <span className="relative z-20">{periodLabel[period]}</span>
                  </button>
                )
              )}
            </div>
          </motion.div>

          {/* Pricing Tiers Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16 items-stretch">
            {/* Free Tier */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="group"
            >
              <div className="h-full relative bg-zinc-950/40 backdrop-blur-xl border border-white/5 rounded-2xl flex flex-col p-8 transition-all duration-500 group-hover:border-white/10 group-hover:bg-zinc-900/40">
                <div className="mb-6">
                  <h3 className="text-2xl font-black text-white tracking-tight mb-1">
                    Free
                  </h3>
                  <p className="text-xs text-gray-500 font-bold">
                    The core experience
                  </p>
                </div>

                <div className="mb-8">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-black text-white">₹0</span>
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                      /forever
                    </span>
                  </div>
                </div>

                <ul className="space-y-4 mb-8 flex-1">
                  {plans[0].features.map((feature, index) => (
                    <li
                      key={index}
                      className="flex items-center gap-3 text-gray-500 group-hover:text-gray-400 transition-colors"
                    >
                      <Check className="w-4 h-4 text-cyan-500/50" />
                      <span className="text-xs font-medium">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  variant="outline"
                  className="w-full h-12 bg-white/[0.02] border-white/10 text-gray-400 hover:text-white hover:bg-white/10 hover:border-white/20 hover:scale-[1.02] transition-all duration-300 rounded-xl font-bold text-sm uppercase tracking-tight"
                  onClick={() => router.push("/login")}
                >
                  Join the community
                </Button>
              </div>
            </motion.div>

            {/* Pro Tier */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="group"
            >
              <div className="h-full relative bg-zinc-950/40 backdrop-blur-xl border border-white/5 rounded-2xl flex flex-col p-8 transition-all duration-500 group-hover:border-cyan-500/30 group-hover:bg-zinc-900/40 group-hover:shadow-[0_0_30px_rgba(34,211,238,0.05)]">
                <div className="mb-6 flex justify-between items-start">
                  <div>
                    <h3 className="text-2xl font-black text-white tracking-tight mb-1">
                      Pro
                    </h3>
                    <p className="text-xs text-cyan-400 font-bold">
                      Artisan elite
                    </p>
                  </div>
                  <div className="px-3 py-1 bg-gradient-to-r from-cyan-400 to-blue-500 text-black text-[10px] font-black rounded-full shadow-lg">
                    Most popular
                  </div>
                </div>

                <div className="mb-8">
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-gray-600 text-[10px] font-bold line-through">
                      ₹{getOriginalPrice(plans[1].price)}
                    </span>
                    <span className="text-4xl font-black text-white">
                      ₹{plans[1].price}
                    </span>
                  </div>
                  <p className="text-[9px] text-gray-500 font-bold uppercase tracking-widest">
                    per {billingPeriod.replace("halfYearly", "6 months")}
                  </p>
                </div>

                <ul className="space-y-4 mb-8 flex-1">
                  {plans[1].features.map((feature, index) => (
                    <li
                      key={index}
                      className="flex items-center gap-3 text-gray-400 group-hover:text-gray-200 transition-colors"
                    >
                      <Check className="w-4 h-4 text-cyan-400" />
                      <span className="text-xs font-medium">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  className="w-full h-12 bg-cyan-500 text-black hover:bg-white hover:shadow-[0_0_30px_rgba(34,211,238,0.5)] transition-all duration-700 rounded-xl font-black text-xs uppercase tracking-widest group/pro overflow-hidden relative"
                  onClick={() => handleGetStarted("pro")}
                >
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full"
                    whileHover={{ x: ["-100%", "200%"] }}
                    transition={{ duration: 0.8, ease: "easeInOut" }}
                  />
                  <span className="relative">Begin Pro Journey</span>
                </Button>
              </div>
            </motion.div>

            {/* Premium Tier */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="group relative"
            >
              <div className="absolute -inset-px bg-gradient-to-r from-cyan-500 to-purple-500 rounded-2xl blur-sm opacity-20 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
              <div className="h-full relative bg-zinc-900 backdrop-blur-xl border border-white/10 rounded-2xl flex flex-col p-8 transition-all duration-500 group-hover:bg-black overflow-hidden">
                {/* Decorative Glow */}
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-cyan-500/20 blur-[60px] rounded-full group-hover:bg-cyan-500/40 transition-all" />

                <div className="mb-6 flex justify-between items-start relative z-10">
                  <div>
                    <h3 className="text-3xl font-black text-white tracking-tight mb-1">
                      Premium
                    </h3>
                    <p className="text-xs text-cyan-400 font-bold">
                      Sovereign authority
                    </p>
                  </div>
                  <BadgeCheck className="w-6 h-6 text-cyan-400 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]" />
                </div>

                <div className="mb-8 relative z-10">
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-gray-600 text-[10px] font-bold line-through">
                      ₹{getOriginalPrice(plans[2].price)}
                    </span>
                    <span className="text-4xl font-black text-white group-hover:text-cyan-400 transition-colors">
                      ₹{plans[2].price}
                    </span>
                  </div>
                  <p className="text-[9px] text-gray-500 font-bold uppercase tracking-widest">
                    per {billingPeriod.replace("halfYearly", "6 months")}
                  </p>
                </div>

                <ul className="space-y-4 mb-8 flex-1 relative z-10">
                  {plans[2].features.map((feature, index) => (
                    <li
                      key={index}
                      className="flex items-center gap-3 text-gray-300 group-hover:text-white transition-colors"
                    >
                      <Check className="w-4 h-4 text-cyan-400" />
                      <span className="text-xs font-semibold">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  className="w-full h-14 bg-white text-black hover:bg-cyan-400 hover:shadow-[0_0_40px_rgba(255,255,255,0.4)] transition-all duration-500 rounded-xl font-black text-xs uppercase tracking-[0.2em] relative z-10 overflow-hidden group/premium"
                  onClick={() => handleGetStarted("premium")}
                >
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/60 to-transparent -translate-x-full"
                    animate={{ x: ["-100%", "250%"] }}
                    transition={{
                      duration: 3,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                  />
                  <span className="relative">Claim Full Authority</span>
                </Button>
              </div>
            </motion.div>

            {/* Team Tier */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="lg:col-span-1"
            >
              <div className="h-full relative bg-zinc-950/40 backdrop-blur-xl border border-white/5 rounded-2xl flex flex-col p-8 transition-all duration-500 hover:border-cyan-500/30 group">
                <div className="mb-6 flex justify-between items-start">
                  <div>
                    <h3 className="text-2xl font-black text-white tracking-tight mb-1">
                      Team
                    </h3>
                    <p className="text-xs text-gray-500 font-bold">
                      Open source scale operations
                    </p>
                  </div>
                  <div className="p-2 bg-cyan-500/10 rounded-lg group-hover:bg-cyan-500/20 transition-colors">
                    <Users className="w-5 h-5 text-cyan-400" />
                  </div>
                </div>

                {/* Contributor Infrastructure Visualization */}
                <div className="mb-8 p-6 bg-white/[0.02] border border-white/5 rounded-2xl relative group/infra">
                  <div className="flex flex-col gap-1 mb-6">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em]">
                      Contributor infrastructure
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-black text-white">
                        {teamSize}
                      </span>
                      <span className="text-xs font-bold text-cyan-400 uppercase tracking-widest">
                        Seats active
                      </span>
                    </div>
                  </div>

                  {/* Enhanced Visual Grid of Seats */}
                  <div className="grid grid-cols-10 gap-x-2 gap-y-3 mb-8">
                    {Array.from({ length: 50 }).map((_, i) => (
                      <motion.div
                        key={i}
                        initial={false}
                        animate={{
                          opacity: i < teamSize ? 1 : 0.1,
                          scale: i < teamSize ? 1.1 : 0.8,
                          color: i < teamSize ? "#22d3ee" : "#3f3f46",
                        }}
                        className="flex items-center justify-center"
                      >
                        <User
                          className={cn(
                            "w-4 h-4 transition-all duration-500",
                            i < teamSize &&
                              "drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]"
                          )}
                        />
                      </motion.div>
                    ))}
                  </div>

                  <div className="pt-4 border-t border-white/5">
                    <input
                      type="range"
                      min="1"
                      max="50"
                      step="1"
                      value={teamSize}
                      onChange={(e) => setTeamSize(parseInt(e.target.value))}
                      className="w-full h-2 bg-zinc-800 rounded-full appearance-none cursor-pointer accent-cyan-400 group-hover/infra:accent-cyan-300 transition-all"
                    />
                    <div className="flex justify-between mt-3 px-1 text-[10px] font-black text-gray-500 uppercase tracking-widest">
                      <span className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-zinc-700" />
                        1 Seat
                      </span>
                      <span className="flex items-center gap-2">
                        50 Seats
                        <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 shadow-[0_0_5px_rgba(34,211,238,1)]" />
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 mb-8">
                  <div
                    className="p-4 rounded-xl bg-white/[0.03] border border-white/5 hover:bg-white/[0.05] transition-all cursor-pointer group/item"
                    onClick={() => handleGetStarted("proTeam")}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs font-bold text-gray-300 group-hover/item:text-white transition-colors">
                        Pro Team
                      </span>
                      <span className="text-lg font-black text-white">
                        ₹{proTeamPrice}
                      </span>
                    </div>
                    <p className="text-[9px] text-gray-500">
                      Essential collaboration tools
                    </p>
                  </div>

                  <div
                    className="p-4 rounded-xl bg-cyan-500/5 border border-cyan-500/10 hover:bg-cyan-500/10 transition-all cursor-pointer group/item"
                    onClick={() => handleGetStarted("premiumTeam")}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs font-bold text-cyan-400 group-hover/item:text-cyan-300 transition-colors">
                        Premium Team
                      </span>
                      <span className="text-lg font-black text-white">
                        ₹{premiumTeamPrice}
                      </span>
                    </div>
                    <p className="text-[9px] text-gray-500 font-medium">
                      Institutional-grade security
                    </p>
                  </div>
                </div>

                <div className="mt-auto">
                  <Button
                    className="w-full h-12 bg-transparent border border-cyan-500/50 text-cyan-400 hover:bg-cyan-500 hover:text-black hover:shadow-[0_0_20px_rgba(34,211,238,0.3)] transition-all duration-500 rounded-xl font-black text-xs uppercase tracking-widest"
                    onClick={() => handleGetStarted("premiumTeam")}
                  >
                    Initialize Cluster
                  </Button>
                  <p className="text-center mt-3 text-[9px] text-gray-600 font-medium italic">
                    * Scaling requirements? Contact protocol support
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Footer Statement */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center"
          >
            <div className="inline-block px-8 py-4 border border-white/5 bg-white/[0.02] backdrop-blur-xl rounded-2xl">
              <p className="text-xs font-bold text-gray-500 tracking-wide leading-loose">
                Security guaranteed.{" "}
                <span className="text-gray-300 mx-4">•</span> Zero commitment
                required. <span className="text-gray-300 mx-4">•</span> Legacy
                built.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
      <Footer />
    </>
  )
}

export default function PricingPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 py-16 max-w-7xl">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary"></div>
          </div>
        </div>
      }
    >
      <PricingPageContent />
    </Suspense>
  )
}
