"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Check, Users } from "lucide-react"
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
        "Access to all organizations",
        "Advanced filtering and search",
        "Priority support",
        "Export data to CSV",
        "Email notifications",
      ],
    },
    {
      name: "Premium",
      description: "For power users and professionals",
      price: 299,
      features: [
        "Everything in Pro",
        "Advanced analytics dashboard",
        "API access",
        "Custom integrations",
        "Dedicated support",
        "Early access to features",
      ],
    },
  ],
  quarterly: [
    {
      name: "Pro",
      description: "Perfect for individual developers",
      price: 249,
      features: [
        "Access to all organizations",
        "Advanced filtering and search",
        "Priority support",
        "Export data to CSV",
        "Email notifications",
      ],
    },
    {
      name: "Premium",
      description: "For power users and professionals",
      price: 749,
      features: [
        "Everything in Pro",
        "Advanced analytics dashboard",
        "API access",
        "Custom integrations",
        "Dedicated support",
        "Early access to features",
      ],
    },
  ],
  halfYearly: [
    {
      name: "Pro",
      description: "Perfect for individual developers",
      price: 449,
      features: [
        "Access to all organizations",
        "Advanced filtering and search",
        "Priority support",
        "Export data to CSV",
        "Email notifications",
      ],
    },
    {
      name: "Premium",
      description: "For power users and professionals",
      price: 1499,
      features: [
        "Everything in Pro",
        "Advanced analytics dashboard",
        "API access",
        "Custom integrations",
        "Dedicated support",
        "Early access to features",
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

  const periodLabel = {
    monthly: "Monthly",
    quarterly: "Quarterly",
    halfYearly: "Half-Yearly",
  }

  const handleGetStarted = (
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _planType: "pro" | "premium" | "proTeam" | "premiumTeam"
  ) => {
    if (isAuthenticated) {
      toast.info("Payment feature integrated soon")
    } else {
      // Store redirect with fromLogin parameter
      localStorage.setItem("auth_redirect", "/pricing?fromLogin=true")
      router.push("/login")
    }
  }

  return (
    <div className="container mx-auto px-4 py-16 max-w-7xl">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">Pricing</h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Choose the perfect plan for your needs. All plans include access to
          our comprehensive open-source platform.
        </p>
      </div>

      {/* Billing Period Toggle */}
      <div className="flex justify-center mb-12">
        <div className="inline-flex rounded-lg border border-border bg-muted p-1">
          {(["monthly", "quarterly", "halfYearly"] as BillingPeriod[]).map(
            (period) => (
              <Button
                key={period}
                variant={billingPeriod === period ? "default" : "ghost"}
                onClick={() => setBillingPeriod(period)}
                className={cn(
                  "px-6 py-2",
                  billingPeriod === period
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {periodLabel[period]}
              </Button>
            )
          )}
        </div>
      </div>

      {/* Pricing Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Pro Card */}
        <Card className="relative">
          <CardHeader>
            <CardTitle className="text-2xl">Pro</CardTitle>
            <CardDescription>{plans[0].description}</CardDescription>
            <div className="mt-4">
              <span className="text-4xl font-bold">₹{plans[0].price}</span>
              <span className="text-muted-foreground ml-2">
                /
                {billingPeriod === "monthly"
                  ? "month"
                  : billingPeriod === "quarterly"
                    ? "quarter"
                    : "6 months"}
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 mb-6">
              {plans[0].features.map((feature, index) => (
                <li key={index} className="flex items-start">
                  <Check className="h-5 w-5 text-primary mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-sm">{feature}</span>
                </li>
              ))}
            </ul>
            <Button
              className="w-full"
              variant="outline"
              onClick={() => handleGetStarted("pro")}
            >
              Get Started
            </Button>
          </CardContent>
        </Card>

        {/* Premium Card */}
        <Card className="relative border-primary">
          <div className="absolute -top-3 left-1/2 -translate-x-1/2">
            <span className="bg-primary text-primary-foreground text-xs font-semibold px-3 py-1 rounded-full">
              Popular
            </span>
          </div>
          <CardHeader>
            <CardTitle className="text-2xl">Premium</CardTitle>
            <CardDescription>{plans[1].description}</CardDescription>
            <div className="mt-4">
              <span className="text-4xl font-bold">₹{plans[1].price}</span>
              <span className="text-muted-foreground ml-2">
                /
                {billingPeriod === "monthly"
                  ? "month"
                  : billingPeriod === "quarterly"
                    ? "quarter"
                    : "6 months"}
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 mb-6">
              {plans[1].features.map((feature, index) => (
                <li key={index} className="flex items-start">
                  <Check className="h-5 w-5 text-primary mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-sm">{feature}</span>
                </li>
              ))}
            </ul>
            <Button
              className="w-full"
              onClick={() => handleGetStarted("premium")}
            >
              Get Started
            </Button>
          </CardContent>
        </Card>

        {/* Team Card */}
        <Card className="relative">
          <div className="absolute -top-3 left-1/2 -translate-x-1/2">
            <span className="bg-secondary text-secondary-foreground text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1">
              <Users className="h-3 w-3" />
              Team
            </span>
          </div>
          <CardHeader>
            <CardTitle className="text-2xl">Team</CardTitle>
            <CardDescription>For teams and organizations</CardDescription>

            {/* Team Size Input */}
            <div className="mt-4 space-y-2">
              <Label htmlFor="teamSize" className="text-sm">
                Team Size
              </Label>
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
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                Prices shown are for 5 members. Increase team size to recalc.
              </p>
            </div>

            {/* Team Pricing Options */}
            <div className="mt-6 space-y-4">
              {/* Pro Team */}
              <div className="border rounded-lg p-4 bg-muted/50">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-semibold">Pro Team</h4>
                    <p className="text-sm text-muted-foreground">
                      ₹{Math.round(proTeamPrice / teamSize)} per member
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold">₹{proTeamPrice}</div>
                    <div className="text-xs text-muted-foreground">
                      /
                      {billingPeriod === "monthly"
                        ? "month"
                        : billingPeriod === "quarterly"
                          ? "quarter"
                          : "6 months"}
                    </div>
                  </div>
                </div>
                <Button
                  className="w-full mt-2"
                  variant="outline"
                  size="sm"
                  onClick={() => handleGetStarted("proTeam")}
                >
                  Get Pro Team
                </Button>
              </div>

              {/* Premium Team */}
              <div className="border rounded-lg p-4 bg-muted/50 border-primary">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-semibold">Premium Team</h4>
                    <p className="text-sm text-muted-foreground">
                      ₹{Math.round(premiumTeamPrice / teamSize)} per member
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold">
                      ₹{premiumTeamPrice}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      /
                      {billingPeriod === "monthly"
                        ? "month"
                        : billingPeriod === "quarterly"
                          ? "quarter"
                          : "6 months"}
                    </div>
                  </div>
                </div>
                <Button
                  className="w-full mt-2"
                  size="sm"
                  onClick={() => handleGetStarted("premiumTeam")}
                >
                  Get Premium Team
                </Button>
              </div>
            </div>
          </CardHeader>
        </Card>
      </div>

      {/* Additional Info */}
      <div className="text-center text-sm text-muted-foreground">
        <p>All plans include a 14-day money-back guarantee. Cancel anytime.</p>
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
