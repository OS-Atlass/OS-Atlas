"use client";

import { useState } from "react";
import { PricingCard } from "@/components/subscription/PricingCard";
import { PricingToggle } from "@/components/subscription/PricingToggle";

// Pricing constants
const PRICING = {
    individual: {
        pro: {
            monthly: 99,
            quarterly: 249,
            halfYearly: 449,
        },
        premium: {
            monthly: 299,
            quarterly: 749,
            halfYearly: 1499,
        },
    },
    team: {
        pro: {
            monthly: 449,
            quarterly: 1199,
            halfYearly: 1899,
        },
        premium: {
            monthly: 1399,
            quarterly: 2999,
            halfYearly: 5499,
        },
    },
};

export default function SubscriptionPage() {
    const [period, setPeriod] = useState<"monthly" | "quarterly" | "halfYearly">("monthly");

    const getPrice = (plan: "pro" | "premium", type: "individual" | "team") => {
        return PRICING[type][plan][period];
    };

    return (
        <div className="relative min-h-screen overflow-hidden bg-background px-4 py-24 dark:bg-[#0F0B18]">
            {/* Background Elements */}
            <div className="absolute -left-[10%] -top-[10%] h-[500px] w-[500px] rounded-full bg-purple-500/10 blur-[100px]" />
            <div className="absolute -right-[10%] top-[20%] h-[500px] w-[500px] rounded-full bg-blue-500/10 blur-[100px]" />

            <div className="relative mx-auto max-w-7xl">
                <div className="mb-20 flex flex-col items-center justify-between gap-8 text-center md:flex-row md:text-left">
                    <div className="max-w-xl">
                        <h1 className="mb-6 text-4xl font-bold tracking-tight text-foreground md:text-6xl">
                            Simple pricing based on your needs
                        </h1>
                    </div>
                    <div className="max-w-sm text-lg text-muted-foreground md:text-right">
                        <p>
                            Choose the perfect plan for you. Individual plans or team plans with flexible billing options.
                        </p>
                    </div>
                </div>

                {/* Toggle */}
                <div className="mb-12 flex justify-center">
                    <PricingToggle period={period} setPeriod={setPeriod} />
                </div>

                {/* Pricing Cards Grid */}
                <div className="grid gap-6 md:grid-cols-3 lg:gap-8">
                    {/* Pro Card */}
                    <PricingCard
                        title="Pro"
                        price={getPrice("pro", "individual")}
                        period={period}
                        description="Perfect for individuals who want advanced features and premium support."
                        variant="pro"
                        buttonText="Get Started"
                        features={[
                            "Advanced analytics",
                            "Priority support",
                            "Custom integrations",
                            "API access",
                            "Advanced filtering",
                            "Export capabilities",
                        ]}
                    />
                    
                    {/* Premium Card */}
                    <PricingCard
                        title="Premium"
                        price={getPrice("premium", "individual")}
                        period={period}
                        description="Best for power users who need all features and maximum support."
                        variant="premium"
                        badge="Most Popular"
                        buttonText="Get Started"
                        features={[
                            "All Pro features",
                            "24/7 priority support",
                            "Advanced AI features",
                            "Custom branding",
                            "White-label options",
                            "Dedicated account manager",
                        ]}
                    />
                    
                    {/* Team Card */}
                    <PricingCard
                        title="Team"
                        price={getPrice("pro", "team")}
                        period={period}
                        description="Ideal for teams that need collaboration features and shared resources."
                        variant="team"
                        isTeam={true}
                        defaultTeamSize={5}
                        buttonText="Get Started"
                        features={[
                            "Team collaboration",
                            "Shared workspaces",
                            "Team analytics",
                            "Role-based access",
                            "Team billing",
                            "Centralized management",
                        ]}
                    />
                </div>
            </div>
        </div>
    );
}
