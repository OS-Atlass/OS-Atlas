"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface PricingCardProps {
    title: string;
    price: number;
    period: "monthly" | "quarterly" | "halfYearly";
    description: string;
    features: string[];
    buttonText: string;
    variant: "pro" | "premium" | "team";
    badge?: string;
    onButtonClick?: () => void;
    isTeam?: boolean;
    defaultTeamSize?: number;
}

export function PricingCard({
    title,
    price,
    period,
    description,
    features,
    buttonText,
    variant,
    badge,
    onButtonClick,
    isTeam = false,
    defaultTeamSize = 5,
}: PricingCardProps) {
    const [teamSize, setTeamSize] = useState(defaultTeamSize);
    
    const periodText = {
        monthly: "per month",
        quarterly: "per 3 months",
        halfYearly: "per 6 months",
    };

    // For team plans, price is for 5 members, so we scale it based on team size
    const baseTeamSize = 5;
    const totalPrice = isTeam ? Math.round((price / baseTeamSize) * teamSize) : price;
    const perMemberPrice = isTeam ? Math.round(totalPrice / teamSize) : null;

    const getGradient = () => {
        switch (variant) {
            case "pro":
                return "from-blue-500/10 via-blue-500/5 to-transparent dark:from-blue-500/20 dark:via-blue-500/10";
            case "premium":
                return "from-purple-500/10 via-purple-500/5 to-transparent dark:from-[#b026ff]/20 dark:via-[#b026ff]/10";
            case "team":
                return "from-cyan-500/10 via-cyan-500/5 to-transparent dark:from-[#26efff]/20 dark:via-[#26efff]/10";
            default:
                return "from-gray-500/10 via-gray-500/5 to-transparent";
        }
    };

    const getButtonStyles = () => {
        switch (variant) {
            case "premium":
                return "bg-[#5865F2] hover:bg-[#4752C4] text-white border-transparent shadow-md shadow-indigo-500/20";
            case "team":
                return "bg-[#5865F2] hover:bg-[#4752C4] text-white border-transparent shadow-md shadow-indigo-500/20";
            default:
                return "bg-white dark:bg-transparent border border-gray-200 dark:border-white/10 text-foreground hover:bg-gray-50 dark:hover:bg-white/5";
        }
    };

    return (
        <div className="relative flex h-full flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white/50 p-8 backdrop-blur-sm transition-all duration-300 hover:shadow-xl dark:border-white/5 dark:bg-[#1A1528]/50">
            {/* Gradient Background */}
            <div
                className={cn(
                    "absolute inset-0 -z-10 bg-gradient-to-b opacity-50",
                    getGradient(),
                )}
            />

            {/* Badge */}
            {badge && (
                <div className="absolute -top-0 left-1/2 -translate-x-1/2 rounded-b-xl bg-[#0F0B18] px-4 py-1.5 text-xs font-medium text-white shadow-lg dark:bg-white dark:text-[#0F0B18]">
                    {badge}
                </div>
            )}

            <div className="mb-8">
                <h3 className="mb-2 text-lg font-medium text-foreground">{title}</h3>
                <div className="mb-4 flex items-baseline gap-1">
                    <span className="text-5xl font-bold tracking-tight text-foreground">
                        ₹{totalPrice.toLocaleString()}
                    </span>
                    <span className="text-sm font-medium text-muted-foreground">
                        /{periodText[period]}
                    </span>
                </div>
                {isTeam && perMemberPrice && (
                    <div className="mb-2 text-sm text-muted-foreground">
                        ₹{perMemberPrice.toLocaleString()} per member
                    </div>
                )}
                <p className="text-sm leading-relaxed text-muted-foreground">
                    {description}
                </p>
            </div>

            {isTeam && (
                <div className="mb-6 space-y-2">
                    <Label htmlFor={`team-size-${variant}`} className="text-sm font-medium">
                        Team Size
                    </Label>
                    <Input
                        id={`team-size-${variant}`}
                        type="number"
                        min={5}
                        value={teamSize}
                        onChange={(e) => {
                            const value = Math.max(5, parseInt(e.target.value) || 5);
                            setTeamSize(value);
                        }}
                        className="w-full"
                    />
                    <p className="text-xs text-muted-foreground">
                        Prices shown are for 5 members. Increase team size to recalc.
                    </p>
                </div>
            )}

            <Button
                onClick={onButtonClick}
                className={cn("mb-8 w-full rounded-xl py-6 text-base font-medium transition-all", getButtonStyles())}
            >
                {buttonText}
            </Button>

            <div className="border-t border-gray-100 pt-8 dark:border-white/5">
                <div className="mb-6 text-sm font-medium text-foreground">
                    {variant === "pro"
                        ? "Pro features:"
                        : variant === "premium"
                            ? "Premium features:"
                            : "Team features:"}
                </div>
                <div className="space-y-4">
                    {features.map((feature, index) => (
                        <div key={index} className="flex items-start gap-3">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-foreground" />
                            <span className="text-sm text-muted-foreground">{feature}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
