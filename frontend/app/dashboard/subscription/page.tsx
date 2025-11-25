"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { RazorpayCheckout } from "@/components/RazorpayCheckout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Check, X, Loader2, Users } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface User {
  subscriptionPlan?: "pro" | "premium" | null
  subscriptionExpiresAt?: string | null
}

type Duration = "monthly" | "quarterly" | "half-yearly"

// Pricing configuration
const PRICING = {
  pro: {
    monthly: { original: 199, offer: 99 },
    quarterly: { original: 599, offer: 449 },
    "half-yearly": { original: 1199, offer: 899 },
  },
  premium: {
    monthly: { original: 399, offer: 299 },
    quarterly: { original: 1199, offer: 899 },
    "half-yearly": { original: 2399, offer: 1799 },
  },
}

// Calculate savings percentage for quarterly
const getQuarterlySavings = () => {
  const monthlyTotal = PRICING.pro.monthly.offer * 3
  const quarterlyPrice = PRICING.pro.quarterly.offer
  const savings = monthlyTotal - quarterlyPrice
  return Math.round((savings / monthlyTotal) * 100)
}

// Calculate team price with 20% discount and round up to end in 9
const calculateTeamPrice = (
  basePrice: number,
  teamSize: number
): number => {
  if (teamSize < 5) return 0
  // Calculate: (basePrice × teamSize) × 0.8 (20% discount)
  const discountedPrice = basePrice * teamSize * 0.8
  // Round up to nearest number ending in 9
  // First, round up to nearest 10
  const roundedToTen = Math.ceil(discountedPrice / 10) * 10
  // Then subtract 1 to get number ending in 9
  const roundedToNine = roundedToTen - 1
  // If the result is less than the original price, add 10 to round up
  return roundedToNine < discountedPrice ? roundedToNine + 10 : roundedToNine
}

export default function SubscriptionPage() {
  const { user, token, refreshUser, isAuthenticated } = useAuth()
  const [selectedDuration, setSelectedDuration] = useState<Duration>("monthly")
  const [teamSize, setTeamSize] = useState<number>(5)
  const [teamPlanType, setTeamPlanType] = useState<"pro" | "premium">("pro")
  const [teamMemberEmails, setTeamMemberEmails] = useState<string[]>(Array(4).fill("")) // teamSize - 1 (excluding buyer)

  // Update team member emails array when team size changes
  useEffect(() => {
    const numMembers = Math.max(4, teamSize - 1) // At least 4 members (excluding buyer)
    if (teamMemberEmails.length !== numMembers) {
      const newEmails = Array(numMembers).fill("").map((_, idx) => teamMemberEmails[idx] || "")
      setTeamMemberEmails(newEmails)
    }
  }, [teamSize])


  // Show message if not authenticated
  if (!isAuthenticated || !token) {
    return (
      <div className="container mx-auto py-8 px-4 max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle>Authentication Required</CardTitle>
            <CardDescription>
              Please log in to access subscription plans
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <a href="/login">Go to Login</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const handlePaymentSuccess = async () => {
    toast.success("Payment successful! Your subscription has been activated.")
    await refreshUser()
  }

  const handlePaymentError = (error: string) => {
    toast.error(error)
  }

  const isSubscriptionActive = () => {
    if (!user?.subscriptionExpiresAt) return false
    return new Date(user.subscriptionExpiresAt) > new Date()
  }

  const getDaysRemaining = () => {
    if (!user?.subscriptionExpiresAt) return 0
    const expiry = new Date(user.subscriptionExpiresAt)
    const now = new Date()
    const diff = expiry.getTime() - now.getTime()
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
  }

  // If user has Premium plan, show premium member message
  if (isSubscriptionActive() && user?.subscriptionPlan === "premium") {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-muted/20 py-12 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">You are our Premium Member!</h1>
            <p className="text-lg text-muted-foreground">
              We are at your service. Thank you for being a valued member of OS Atlas.
            </p>
          </div>

          {/* Current Subscription Status */}
          <Card className="mb-8 max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle>Current Subscription</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="bg-green-500">
                    <Check className="h-3 w-3 mr-1" />
                    Active Premium Plan
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">
                    Expires on: {new Date(user.subscriptionExpiresAt!).toLocaleDateString()}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Days remaining: {getDaysRemaining()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

        </div>
      </div>
    )
  }

  // If user has Pro plan, show pro member message
  if (isSubscriptionActive() && user?.subscriptionPlan === "pro") {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-muted/20 py-12 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">You are our Pro Member!</h1>
            <p className="text-lg text-muted-foreground">
              Enjoy all Pro features. Upgrade to Premium for more benefits!
            </p>
          </div>

          {/* Current Subscription Status */}
          <Card className="mb-8 max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle>Current Subscription</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="bg-blue-500">
                    <Check className="h-3 w-3 mr-1" />
                    Active Pro Plan
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">
                    Expires on:{" "}
                    {user?.subscriptionExpiresAt
                      ? new Date(user.subscriptionExpiresAt).toLocaleDateString()
                      : "N/A"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Days remaining: {getDaysRemaining()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20 py-12 px-4">
      <div className="container mx-auto max-w-7xl">
        {/* Header Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            Choose your right plan!
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Select from best plans, ensuring a perfect match. Need more or less? Customize your subscription for a seamless fit!
          </p>
        </div>

        {/* Duration Toggle */}
        <div className="flex justify-center mb-12">
          <div className="inline-flex bg-muted rounded-full p-1 gap-1">
            <button
              onClick={() => setSelectedDuration("monthly")}
              className={cn(
                "px-6 py-2 rounded-full font-medium transition-all",
                selectedDuration === "monthly"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Monthly
            </button>
            <button
              onClick={() => setSelectedDuration("quarterly")}
              className={cn(
                "px-6 py-2 rounded-full font-medium transition-all relative",
                selectedDuration === "quarterly"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Quarterly
              {selectedDuration !== "quarterly" && (
                <span className="ml-2 text-xs text-green-500">(save {getQuarterlySavings()}%)</span>
              )}
            </button>
            <button
              onClick={() => setSelectedDuration("half-yearly")}
              className={cn(
                "px-6 py-2 rounded-full font-medium transition-all relative",
                selectedDuration === "half-yearly"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Half-Yearly
              {selectedDuration !== "half-yearly" && (
                <span className="ml-2 text-xs text-green-500">(save {getQuarterlySavings() + 5}%)</span>
              )}
            </button>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          {/* Pro Plan Card */}
          <Card className="relative bg-card shadow-lg hover:shadow-xl transition-shadow">
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between mb-4">
                <Badge className="bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm font-medium">
                  Pro
                </Badge>
              </div>
              <CardDescription className="text-sm text-muted-foreground mb-6 min-h-[3rem]">
                Ideal for those who want to explore organizations, track timelines, and manage their open source journey effectively.
              </CardDescription>
              <div className="space-y-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-foreground">
                    ₹{PRICING.pro[selectedDuration].offer}
                  </span>
                  <span className="text-xl text-muted-foreground line-through">
                    ₹{PRICING.pro[selectedDuration].original}
                  </span>
                </div>
                <div className="text-sm text-muted-foreground">
                  {selectedDuration === "monthly" && "/month"}
                  {selectedDuration === "quarterly" && "/3 months"}
                  {selectedDuration === "half-yearly" && "/6 months"}
                </div>
                {PRICING.pro[selectedDuration].original > PRICING.pro[selectedDuration].offer && (
                  <div className="text-xs text-green-500 font-medium">
                    Save ₹{PRICING.pro[selectedDuration].original - PRICING.pro[selectedDuration].offer} (
                    {Math.round(
                      ((PRICING.pro[selectedDuration].original - PRICING.pro[selectedDuration].offer) /
                        PRICING.pro[selectedDuration].original) *
                        100
                    )}
                    % off)
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-sm">Access to all organizations</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-sm">Timeline tracking</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-sm">Program comparison</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-sm">Statistics & Analytics</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-sm">Wishlist features</span>
                </li>
              </ul>
              <RazorpayCheckout
                amount={PRICING.pro[selectedDuration].offer}
                type="subscription"
                planType="pro"
                duration={selectedDuration}
                onSuccess={handlePaymentSuccess}
                onError={handlePaymentError}
                buttonText="Get started"
                className="w-full bg-background text-foreground border hover:bg-accent"
              />
            </CardContent>
          </Card>

          {/* Premium Plan Card */}
          <Card className="relative bg-card shadow-lg hover:shadow-xl transition-shadow border-primary/20">
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between mb-4">
                <Badge className="bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm font-medium">
                  Premium
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  Popular
                </Badge>
              </div>
              <CardDescription className="text-sm text-muted-foreground mb-6 min-h-[3rem]">
                Ideal if you want to showcase your projects, connect with mentors, and get priority support for your open source journey.
              </CardDescription>
              <div className="space-y-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-foreground">
                    ₹{PRICING.premium[selectedDuration].offer}
                  </span>
                  <span className="text-xl text-muted-foreground line-through">
                    ₹{PRICING.premium[selectedDuration].original}
                  </span>
                </div>
                <div className="text-sm text-muted-foreground">
                  {selectedDuration === "monthly" && "/month"}
                  {selectedDuration === "quarterly" && "/3 months"}
                  {selectedDuration === "half-yearly" && "/6 months"}
                </div>
                {PRICING.premium[selectedDuration].original > PRICING.premium[selectedDuration].offer && (
                  <div className="text-xs text-green-500 font-medium">
                    Save ₹{PRICING.premium[selectedDuration].original - PRICING.premium[selectedDuration].offer} (
                    {Math.round(
                      ((PRICING.premium[selectedDuration].original - PRICING.premium[selectedDuration].offer) /
                        PRICING.premium[selectedDuration].original) *
                        100
                    )}
                    % off)
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-sm">Everything in Pro</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-sm">Proposal Showcase</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-sm">Mentor Features</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-sm">Priority support</span>
                </li>
              </ul>
              <RazorpayCheckout
                amount={PRICING.premium[selectedDuration].offer}
                type="subscription"
                planType="premium"
                duration={selectedDuration}
                onSuccess={handlePaymentSuccess}
                onError={handlePaymentError}
                buttonText="Get started"
                className="w-full bg-background text-foreground border hover:bg-accent"
              />
            </CardContent>
          </Card>

          {/* Team Subscription Card */}
          <Card className="relative bg-muted/50 shadow-lg hover:shadow-xl transition-shadow border-primary/10">
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between mb-4">
                <Badge className="bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm font-medium">
                  Team
                </Badge>
              </div>
              <CardDescription className="text-sm text-muted-foreground mb-6 min-h-[3rem]">
                Perfect for teams who want to subscribe together. Get 20% discount on team subscriptions!
              </CardDescription>
              
              {/* Team Plan Type Toggle */}
              <div className="mb-4">
                <Tabs value={teamPlanType} onValueChange={(v) => setTeamPlanType(v as "pro" | "premium")}>
                  <TabsList className="grid w-full grid-cols-2 h-auto p-1 bg-muted rounded-lg">
                    <TabsTrigger
                      value="pro"
                      className={cn(
                        "py-2 px-4 rounded-md text-sm font-medium transition-all",
                        teamPlanType === "pro"
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Pro Team
                    </TabsTrigger>
                    <TabsTrigger
                      value="premium"
                      className={cn(
                        "py-2 px-4 rounded-md text-sm font-medium transition-all",
                        teamPlanType === "premium"
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Premium Team
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>

              {/* Team Size Input */}
              <div className="space-y-2 mb-4">
                <Label htmlFor="teamSize" className="text-sm font-medium">
                  Team Size (Minimum 5)
                </Label>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <Input
                    id="teamSize"
                    type="number"
                    min={5}
                    value={teamSize}
                    onChange={(e) => {
                      const value = parseInt(e.target.value) || 5
                      setTeamSize(Math.max(5, value))
                    }}
                    className="w-full"
                  />
                </div>
                {teamSize < 5 && (
                  <p className="text-xs text-destructive">Minimum team size is 5 members</p>
                )}
              </div>

              {/* Team Member Emails */}
              <div className="space-y-2 mb-4">
                <Label className="text-sm font-medium">
                  Team Member Emails ({teamSize - 1} members)
                </Label>
                <p className="text-xs text-muted-foreground mb-2">
                  Enter email addresses of your team members. They will receive promo codes to activate their subscriptions.
                </p>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {teamMemberEmails.map((email, index) => (
                    <Input
                      key={index}
                      type="email"
                      placeholder={`Team member ${index + 1} email`}
                      value={email}
                      onChange={(e) => {
                        const newEmails = [...teamMemberEmails]
                        newEmails[index] = e.target.value
                        setTeamMemberEmails(newEmails)
                      }}
                      className="w-full"
                    />
                  ))}
                </div>
                {teamMemberEmails.some(email => email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) && (
                  <p className="text-xs text-destructive">Please enter valid email addresses</p>
                )}
              </div>

              {/* Team Pricing Display */}
              <div className="space-y-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-foreground">
                    ₹{calculateTeamPrice(PRICING[teamPlanType][selectedDuration].offer, teamSize)}
                  </span>
                  <span className="text-xl text-muted-foreground line-through">
                    ₹{PRICING[teamPlanType][selectedDuration].offer * teamSize}
                  </span>
                </div>
                <div className="text-sm text-muted-foreground">
                  {selectedDuration === "monthly" && "/month"}
                  {selectedDuration === "quarterly" && "/3 months"}
                  {selectedDuration === "half-yearly" && "/6 months"}
                </div>
                <div className="text-xs text-green-500 font-medium">
                  Save ₹{PRICING[teamPlanType][selectedDuration].offer * teamSize - calculateTeamPrice(PRICING[teamPlanType][selectedDuration].offer, teamSize)} (
                  {Math.round(
                    ((PRICING[teamPlanType][selectedDuration].offer * teamSize - calculateTeamPrice(PRICING[teamPlanType][selectedDuration].offer, teamSize)) /
                      (PRICING[teamPlanType][selectedDuration].offer * teamSize)) *
                      100
                  )}
                  % off) • ₹{Math.round(calculateTeamPrice(PRICING[teamPlanType][selectedDuration].offer, teamSize) / teamSize)} per member
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <ul className="space-y-3">
                {teamPlanType === "premium" ? (
                  <>
                    <li className="flex items-start gap-3">
                      <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                      <span className="text-sm">Everything in Pro Team</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                      <span className="text-sm">Proposal Showcase</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                      <span className="text-sm">Mentor Features</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                      <span className="text-sm">Priority support</span>
                    </li>
                  </>
                ) : (
                  <>
                    <li className="flex items-start gap-3">
                      <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                      <span className="text-sm">Access to all organizations</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                      <span className="text-sm">Timeline tracking</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                      <span className="text-sm">Program comparison</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                      <span className="text-sm">Statistics & Analytics</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                      <span className="text-sm">Wishlist features</span>
                    </li>
                  </>
                )}
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-sm">Team management dashboard</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-sm">Centralized billing</span>
                </li>
              </ul>
              <RazorpayCheckout
                amount={calculateTeamPrice(PRICING[teamPlanType][selectedDuration].offer, teamSize)}
                type="subscription"
                planType={teamPlanType}
                duration={selectedDuration}
                teamSize={teamSize}
                teamMemberEmails={teamMemberEmails.filter(email => email.trim() !== "")}
                onSuccess={handlePaymentSuccess}
                onError={handlePaymentError}
                buttonText={`Subscribe Team (${teamSize} members)`}
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              />
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  )
}
