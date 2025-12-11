"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Check, Users, BadgeCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "sonner"
import { motion } from "framer-motion"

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

  // Check if user was redirected from login
  useEffect(() => {
    const fromLogin = searchParams.get("fromLogin")
    if (fromLogin === "true" && isAuthenticated) {
      toast.info("Payment feature integrated soon")
    }
  }, [searchParams, isAuthenticated])

  const calculateTeamPrice = (basePrice: number, size: number) => {
    // Calculate based on 5-member base price
    const baseTeamPrice = basePrice
    const pricePerMember = baseTeamPrice / 5
    return Math.round(pricePerMember * size)
  }

  const proTeamPrice = calculateTeamPrice(teamPricing.pro, teamSize)
  const premiumTeamPrice = calculateTeamPrice(teamPricing.premium, teamSize)

  // Calculate original price (2x) with last digit as 9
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
      // Store redirect with fromLogin parameter
      localStorage.setItem("auth_redirect", "/pricing?fromLogin=true")
      localStorage.setItem("selected_plan", planType)
      router.push("/login")
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/20">
      {/* Subtle background pattern */}
      <div className="absolute inset-0 opacity-[0.02] dark:opacity-[0.05]">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)`,
            backgroundSize: "24px 24px",
          }}
        />
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-24 max-w-7xl relative">
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12 sm:mb-16"
        >
          {/* Discount Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 mb-10 -mt-2 rounded-full bg-primary/10 text-primary text-sm font-medium border border-primary/20"
          >
            <BadgeCheck className="w-4 h-4" />
            <span>Launching Special Offer - 50% Discount on All Plans</span>
          </motion.div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-4">
            Choose Your Plan
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto">
            Start your journey with confidence. No hidden fees, just clear plans
            that grow with you.
          </p>
        </motion.div>

        {/* Billing Period Toggle */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="flex justify-center mb-12"
        >
          <div className="inline-flex rounded-lg border bg-card p-1 shadow-sm">
            {(["monthly", "quarterly", "halfYearly"] as BillingPeriod[]).map(
              (period) => (
                <button
                  key={period}
                  onClick={() => setBillingPeriod(period)}
                  className={cn(
                    "px-6 py-2.5 rounded-md text-sm font-medium transition-all duration-200",
                    billingPeriod === period
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  {periodLabel[period]}
                </button>
              )
            )}
          </div>
        </motion.div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 mb-12">
          {/* Pro Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="h-full"
          >
            <Card className="h-full relative border-2 hover:border-primary/50 transition-all duration-300 shadow-lg hover:shadow-xl overflow-visible">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10">
                <span className="inline-flex items-center justify-center px-4 py-1.5 rounded-full text-xs font-bold bg-gradient-to-r from-red-500 to-orange-500 text-white shadow-lg border-2 border-background">
                  50% OFF
                </span>
              </div>

              <CardHeader className="pb-4 pt-6">
                <CardTitle className="text-2xl font-bold mb-1">Pro</CardTitle>
                <CardDescription className="text-base">
                  {plans[0].description}
                </CardDescription>

                <div className="mt-6">
                  <div className="flex items-baseline gap-3 mb-2">
                    <span className="text-xl font-semibold text-muted-foreground line-through">
                      ₹{getOriginalPrice(plans[0].price)}
                    </span>
                    <div className="flex items-baseline">
                      <span className="text-4xl font-bold">
                        ₹{plans[0].price}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    per{" "}
                    {billingPeriod === "monthly"
                      ? "month"
                      : billingPeriod === "quarterly"
                        ? "quarter"
                        : "6 months"}
                  </p>
                </div>
              </CardHeader>

              <CardContent>
                <ul className="space-y-3 mb-8">
                  {plans[0].features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  className="w-full"
                  variant="outline"
                  size="lg"
                  onClick={() => handleGetStarted("pro")}
                >
                  Get Started
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* Premium Card - Featured */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="h-full lg:-mt-4"
          >
            <Card className="h-full relative border-2 border-primary shadow-xl hover:shadow-2xl transition-all duration-300 bg-gradient-to-b from-primary/5 to-transparent">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold bg-primary text-primary-foreground shadow-lg">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  Most Popular
                </span>
              </div>

              <CardHeader className="pb-4 pt-8">
                <CardTitle className="text-2xl font-bold mb-1">
                  Premium
                </CardTitle>
                <CardDescription className="text-base">
                  {plans[1].description}
                </CardDescription>

                <div className="mt-6">
                  <div className="flex items-baseline gap-3 mb-2">
                    <span className="text-xl font-semibold text-muted-foreground line-through">
                      ₹{getOriginalPrice(plans[1].price)}
                    </span>
                    <div className="flex items-baseline">
                      <span className="text-5xl font-bold">
                        ₹{plans[1].price}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    per{" "}
                    {billingPeriod === "monthly"
                      ? "month"
                      : billingPeriod === "quarterly"
                        ? "quarter"
                        : "6 months"}
                  </p>
                </div>
              </CardHeader>

              <CardContent>
                <ul className="space-y-3 mb-8">
                  {plans[1].features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-foreground font-medium">
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>

                <Button
                  className="w-full"
                  size="lg"
                  onClick={() => handleGetStarted("premium")}
                >
                  Get Started
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* Team Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="h-full"
          >
            <Card className="h-full relative border-2 hover:border-primary/50 transition-all duration-300 shadow-lg hover:shadow-xl flex flex-col overflow-visible">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10">
                <span className="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg border-2 border-background">
                  <Users className="w-3.5 h-3.5" />
                  Teams
                </span>
              </div>

              <CardHeader className="pb-4 pt-6">
                <CardTitle className="text-2xl font-bold mb-1">Team</CardTitle>
                <CardDescription>For teams and organizations</CardDescription>

                {/* Team Size Input */}
                <div className="mt-6 space-y-2">
                  <Label htmlFor="teamSize" className="text-sm font-medium">
                    Team Size
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="teamSize"
                      type="number"
                      min={5}
                      value={teamSize}
                      onChange={(e) => {
                        const value = parseInt(e.target.value)
                        if (!isNaN(value) && value >= 5) {
                          setTeamSize(value)
                        }
                      }}
                      className="flex-1"
                    />
                    <span className="text-sm text-muted-foreground whitespace-nowrap">
                      members
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Minimum 5 members required
                  </p>
                </div>
              </CardHeader>

              <CardContent className="flex-1 flex flex-col">
                {/* Team Pricing Options */}
                <div className="space-y-3 mb-6">
                  {/* Pro Team */}
                  <div className="rounded-lg border-2 border-border bg-card p-4 hover:border-primary/50 hover:bg-muted/50 transition-all">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-semibold text-base mb-1">
                          Pro Team
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          ₹{Math.round(proTeamPrice / teamSize)} per member
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center gap-2 justify-end mb-1">
                          <span className="text-sm font-semibold text-muted-foreground line-through">
                            ₹{getOriginalPrice(proTeamPrice)}
                          </span>
                          <span className="text-2xl font-bold">
                            ₹{proTeamPrice}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          per{" "}
                          {billingPeriod === "monthly"
                            ? "month"
                            : billingPeriod === "quarterly"
                              ? "quarter"
                              : "6 months"}
                        </p>
                      </div>
                    </div>
                    <Button
                      className="w-full"
                      variant="outline"
                      onClick={() => handleGetStarted("proTeam")}
                    >
                      Get Pro Team
                    </Button>
                  </div>

                  {/* Premium Team */}
                  <div className="rounded-lg border-2 border-primary/30 bg-primary/5 p-4 hover:border-primary/50 hover:bg-primary/10 transition-all">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-semibold text-base mb-1">
                          Premium Team
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          ₹{Math.round(premiumTeamPrice / teamSize)} per member
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center gap-2 justify-end mb-1">
                          <span className="text-sm font-semibold text-muted-foreground line-through">
                            ₹{getOriginalPrice(premiumTeamPrice)}
                          </span>
                          <span className="text-2xl font-bold">
                            ₹{premiumTeamPrice}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          per{" "}
                          {billingPeriod === "monthly"
                            ? "month"
                            : billingPeriod === "quarterly"
                              ? "quarter"
                              : "6 months"}
                        </p>
                      </div>
                    </div>
                    <Button
                      className="w-full"
                      onClick={() => handleGetStarted("premiumTeam")}
                    >
                      Get Premium Team
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Footer Note */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.6 }}
          className="text-center"
        >
          <p className="text-sm text-muted-foreground">
            All plans include our core features. Upgrade or downgrade at any
            time.
          </p>
        </motion.div>
      </div>
    </div>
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
