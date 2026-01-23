"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Check, Users, BadgeCheck, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "sonner"
import { motion } from "framer-motion"
import { Navbar } from "@/components/landing_page/Navbar"
import { Footer } from "@/components/landing_page/Footer"
import { usePayment } from "@/hooks/usePayment"
import { PaymentWarningPopup } from "@/components/PaymentWarningPopup"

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
  const { isAuthenticated, token, authStatus, user } = useAuth()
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

  // ... imports

  // ... imports
  const { isRazorpayLoaded } = usePayment()
  const [isLoading, setIsLoading] = useState(false)
  const [showWarning, setShowWarning] = useState(false)
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null)

  const handleGetStarted = async (
    planType: "pro" | "premium" | "proTeam" | "premiumTeam"
  ) => {
    if (!isAuthenticated) {
      localStorage.setItem("auth_redirect", "/pricing?fromLogin=true")
      localStorage.setItem("selected_plan", planType)
      router.push("/login")
      return
    }

    if (!token) {
      if (authStatus === "loading" || authStatus === "cached") {
        toast.loading("Verifying session, please wait...")
        return
      }
      toast.error("Authentication session invalid. Please log in again.")
      router.push("/login")
      return
    }

    if (planType === "proTeam" || planType === "premiumTeam") {
      toast.info("Team plans are coming soon! Contact sales for early access.")
      return
    }

    // Map planType to backend planKey
    const planKey = `${planType}_${billingPeriod}` // e.g. pro_monthly

    // Get the price for the selected plan
    const selectedPlan = plans.find(
      (p) =>
        (planType === "pro" && p.name === "Pro") ||
        (planType === "premium" && p.name === "Premium")
    )

    if (!selectedPlan) {
      toast.error("Plan not found")
      return
    }

    setIsLoading(true)

    try {
      // Call backend API to create payment link with pre-filled amount and plan name
      const API_BASE_URL =
        process.env.NEXT_PUBLIC_API_BASE_URL ||
        "https://os-atlas-backend-689708011722.us-central1.run.app"

      const response = await fetch(`${API_BASE_URL}/api/payment-links/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          planKey,
          amount: selectedPlan.price,
          planName: selectedPlan.name,
          billingPeriod,
        }),
      })

      // Check if response is JSON before parsing
      const contentType = response.headers.get("content-type")
      if (!contentType || !contentType.includes("application/json")) {
        const textResponse = await response.text()
        console.error("Non-JSON response:", textResponse.substring(0, 200))
        throw new Error(
          `Server error (${response.status}). Please check your internet connection and try again.`
        )
      }

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to create payment link")
      }

      // Store plan info in localStorage so payment-success page can access it
      localStorage.setItem(
        "pending_payment_plan",
        JSON.stringify({
          planKey,
          planName: selectedPlan.name,
          billingPeriod,
          amount: selectedPlan.price,
        })
      )

      // Redirect to Razorpay payment link with pre-filled amount and plan name
      if (data.shortUrl) {
        setPaymentUrl(data.shortUrl)
        setShowWarning(true)
      } else {
        toast.error("Payment link created but no URL found.")
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Something went wrong"
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  // Handle actual redirection after warning
  const handleProceedToPayment = () => {
    if (paymentUrl) {
      window.location.href = paymentUrl
    }
  }

  return (
    <>
      <Navbar />
      <PaymentWarningPopup
        open={showWarning}
        onConfirm={handleProceedToPayment}
        onCancel={() => setShowWarning(false)}
      />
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
              className="h-full"
            >
              <div className="h-full relative flex flex-col p-6 rounded-3xl border border-zinc-800 bg-black/40 backdrop-blur-xl hover:border-cyan-500/30 transition-all duration-300 hover:shadow-[0_0_30px_rgba(6,182,212,0.1)] group">
                <div className="mb-6">
                  <h3 className="text-xl font-bold text-white mb-2">Free</h3>
                  <p className="text-sm text-zinc-400 font-medium">
                    The core experience
                  </p>
                </div>

                <div className="mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-white tracking-tight">
                      ₹0
                    </span>
                    <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider">
                      /forever
                    </span>
                  </div>
                </div>

                <div className="h-px bg-zinc-800 w-full mb-6" />

                <ul className="flex-1 space-y-4 mb-8">
                  {plans[0].features.map((feature, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-3 text-sm text-zinc-400 group-hover:text-zinc-300 transition-colors"
                    >
                      <Check className="w-5 h-5 text-cyan-500 shrink-0" />
                      <span className="leading-snug">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  className="w-full h-12 rounded-xl bg-zinc-900 border border-zinc-800 text-white hover:bg-zinc-800 hover:border-cyan-500/50 hover:text-cyan-400 transition-all duration-300 font-bold"
                  onClick={() => router.push("/login")}
                >
                  Start Free
                </Button>
              </div>
            </motion.div>

            {/* Pro Tier */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="h-full"
            >
              <div className="h-full relative flex flex-col p-6 rounded-3xl border border-cyan-500/30 bg-zinc-900/60 backdrop-blur-xl hover:border-cyan-400 transition-all duration-300 hover:shadow-[0_0_40px_rgba(6,182,212,0.15)] group relative">
                <div className="absolute -top-3 left-0 right-0 flex justify-center">
                  <span className="bg-cyan-500 text-black text-[10px] uppercase font-black px-3 py-1 rounded-full tracking-widest shadow-lg shadow-cyan-500/20">
                    Most Popular
                  </span>
                </div>

                <div className="mb-6 mt-2">
                  <h3 className="text-xl font-bold text-white mb-2">Pro</h3>
                  <p className="text-sm text-cyan-400 font-medium">
                    Artisan elite
                  </p>
                </div>

                <div className="mb-6">
                  <div className="flex flex-col">
                    <span className="text-xs text-zinc-500 line-through mb-1 font-bold">
                      ₹{getOriginalPrice(plans[1].price)}
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-bold text-white tracking-tight">
                        ₹{plans[1].price}
                      </span>
                      <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider">
                        /{billingPeriod.replace("halfYearly", "6mo")}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="h-px bg-cyan-900/30 w-full mb-6" />

                <ul className="flex-1 space-y-4 mb-8">
                  {plans[1].features.map((feature, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-3 text-sm text-zinc-300 group-hover:text-white transition-colors"
                    >
                      <Check className="w-5 h-5 text-cyan-400 shrink-0" />
                      <span className="leading-snug">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  className="w-full h-12 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold transition-all duration-300 hover:shadow-[0_0_20px_rgba(6,182,212,0.4)] disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => handleGetStarted("pro")}
                  disabled={
                    isLoading ||
                    !isRazorpayLoaded ||
                    user?.subscriptionPlan === "pro"
                  }
                >
                  {isLoading
                    ? "Processing..."
                    : user?.subscriptionPlan === "pro"
                      ? "Current Plan"
                      : user?.trialUsed
                        ? "Get Pro"
                        : "Start Pro Trial"}
                </Button>
              </div>
            </motion.div>

            {/* Premium Tier */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="h-full"
            >
              <div className="h-full relative flex flex-col p-6 rounded-3xl border border-zinc-800 bg-black/40 backdrop-blur-xl hover:border-cyan-500/30 transition-all duration-300 hover:shadow-[0_0_30px_rgba(6,182,212,0.1)] group">
                <div className="mb-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-xl font-bold text-white mb-2">
                        Premium
                      </h3>
                      <p className="text-sm text-cyan-600 font-medium">
                        Sovereign authority
                      </p>
                    </div>
                    <BadgeCheck className="w-6 h-6 text-cyan-600/50" />
                  </div>
                </div>

                <div className="mb-6">
                  <div className="flex flex-col">
                    <span className="text-xs text-zinc-500 line-through mb-1 font-bold">
                      ₹{getOriginalPrice(plans[2].price)}
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-bold text-white tracking-tight">
                        ₹{plans[2].price}
                      </span>
                      <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider">
                        /{billingPeriod.replace("halfYearly", "6mo")}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="h-px bg-zinc-800 w-full mb-6" />

                <ul className="flex-1 space-y-4 mb-8">
                  {plans[2].features.map((feature, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-3 text-sm text-zinc-400 group-hover:text-zinc-300 transition-colors"
                    >
                      <Check className="w-5 h-5 text-cyan-600 shrink-0" />
                      <span className="leading-snug">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  className="w-full h-12 rounded-xl bg-zinc-900 border border-zinc-800 text-white hover:bg-zinc-800 hover:border-cyan-500 hover:text-cyan-400 font-bold transition-all duration-300 hover:shadow-[0_0_20px_rgba(6,182,212,0.1)] disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => handleGetStarted("premium")}
                  disabled={
                    isLoading ||
                    !isRazorpayLoaded ||
                    user?.subscriptionPlan === "premium"
                  }
                >
                  {isLoading
                    ? "Processing..."
                    : user?.subscriptionPlan === "premium"
                      ? "Current Plan"
                      : "Get Premium"}
                </Button>
              </div>
            </motion.div>

            {/* Team Tier */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="h-full"
            >
              <div className="h-full relative flex flex-col p-6 rounded-3xl border border-zinc-800 bg-black/40 backdrop-blur-xl hover:border-cyan-500/30 transition-all duration-300 hover:shadow-[0_0_30px_rgba(6,182,212,0.1)] group">
                <div className="mb-6 flex justify-between items-start">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-2">Team</h3>
                    <p className="text-sm text-zinc-400 font-medium">
                      Scale operations
                    </p>
                  </div>
                  <Users className="w-5 h-5 text-cyan-500/50" />
                </div>

                <div className="mb-6 p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800/50">
                  <div className="flex justify-between items-end mb-4">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                      Seats
                    </span>
                    <span className="text-2xl font-bold text-white">
                      {teamSize}
                    </span>
                  </div>

                  {/* Visual Grid of Seats */}
                  <div className="grid grid-cols-5 gap-2 mb-6 px-4">
                    {Array.from({ length: 25 }).map((_, i) => (
                      <motion.div
                        key={i}
                        initial={false}
                        animate={{
                          opacity: i < teamSize ? 1 : 0.2,
                          scale: i < teamSize ? 1 : 0.8,
                          color: i < teamSize ? "#06b6d4" : "#52525b", // cyan-500 : zinc-600
                        }}
                        className="flex items-center justify-center"
                      >
                        <User
                          className={cn(
                            "w-6 h-6 transition-all duration-300",
                            i < teamSize &&
                            "drop-shadow-[0_0_6px_rgba(6,182,212,0.5)]"
                          )}
                        />
                      </motion.div>
                    ))}
                  </div>

                  <input
                    type="range"
                    min="5"
                    max="25"
                    step="1"
                    value={teamSize}
                    onChange={(e) => setTeamSize(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-zinc-800 rounded-full appearance-none cursor-pointer accent-cyan-500"
                  />
                </div>

                <div className="flex-1 space-y-3 mb-8">
                  <div
                    onClick={() => handleGetStarted("proTeam")}
                    className="group/item cursor-pointer p-4 rounded-xl border border-zinc-800 hover:border-cyan-500/50 hover:bg-zinc-900/80 transition-all"
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs font-bold text-zinc-300 group-hover/item:text-white">
                        Pro Team
                      </span>
                      <span className="text-lg font-bold text-white">
                        ₹{proTeamPrice}
                      </span>
                    </div>
                    <p className="text-[10px] text-zinc-500">Essential tools</p>
                  </div>

                  <div
                    onClick={() => handleGetStarted("premiumTeam")}
                    className="group/item cursor-pointer p-4 rounded-xl border border-zinc-800 hover:border-cyan-500/50 hover:bg-zinc-900/80 transition-all"
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs font-bold text-zinc-300 group-hover/item:text-white">
                        Premium Team
                      </span>
                      <span className="text-lg font-bold text-white">
                        ₹{premiumTeamPrice}
                      </span>
                    </div>
                    <p className="text-[10px] text-zinc-500">Full security</p>
                  </div>
                </div>

                <Button
                  className="w-full h-12 rounded-xl bg-transparent border border-cyan-500/50 text-cyan-400 hover:bg-cyan-500 hover:text-black transition-all duration-300 font-bold"
                  onClick={() => handleGetStarted("premiumTeam")}
                >
                  Contact Sales
                </Button>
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
