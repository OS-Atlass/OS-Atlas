"use client";

import { useState } from "react";
import { PricingCard } from "@/components/subscription/PricingCard";
import { PricingToggle } from "@/components/subscription/PricingToggle";

export default function SubscriptionPage() {
    const [period, setPeriod] = useState<"monthly" | "quarterly">("monthly");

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
                            Discover a variety of our advanced features. Unlimited and free for
                            individuals.
                        </p>
                    </div>
                </div>

                {/* Toggle - Keeping it for functionality but making it subtle */}
                <div className="mb-12 flex justify-center md:justify-end">
                    <PricingToggle period={period} setPeriod={setPeriod} />
                </div>

                <div className="grid gap-6 md:grid-cols-3 lg:gap-8">
                    <PricingCard
                        title="Individuals"
                        price="$0"
                        period="month/user"
                        description="Good for individuals who are just starting out and simply want the essentials."
                        variant="individuals"
                        buttonText="Get started"
                        features={[
                            "1 user",
                            "Unlimited calendars",
                            "Unlimited event types",
                            "Workflows",
                            "Integrate with your favorite apps",
                            "Accept payments via Stripe",
                        ]}
                    />
                    <PricingCard
                        title="Teams"
                        price="$12"
                        period="month/user"
                        description="Highly recommended for small teams who seek to upgrade their time & perform."
                        variant="teams"
                        badge="30 days free trial"
                        buttonText="Get started"
                        features={[
                            "1 team",
                            "Schedule meetings as a team",
                            "Round-Robin, Fixed Round-Robin",
                            "Collective Events",
                            "Advanced Routing Forms",
                            "Team Workflows",
                        ]}
                    />
                    <PricingCard
                        title="Enterprise"
                        price="$15k"
                        period="per year"
                        description="Robust scheduling for larger teams looking to have more control, privacy & security."
                        variant="enterprise"
                        buttonText="Contact us"
                        features={[
                            "1 parent team and unlimited sub-teams",
                            "Organization workflows",
                            "Insights - analyze your booking data",
                            "Active directory sync",
                            "24/7 Email, Chat and Phone support",
                            "Sync your HRIS tools",
                        ]}
                    />
                </div>
            </div>
        </div>
    );
}
