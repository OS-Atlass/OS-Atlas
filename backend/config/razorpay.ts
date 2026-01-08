export const RAZORPAY_PLANS = {
    pro_monthly: "plan_S1NIxOeOMsWCuQ",
    pro_quarterly: "plan_S1NQBpH0ENP6l9",
    pro_half_yearly: "plan_S1NRS3oyCQ7VS8",
    premium_monthly: "plan_S1NPj6WXmkiXYx",
    premium_quarterly: "plan_S1NR2t8ap0sY55",
    premium_half_yearly: "plan_S1NRlF1QJ1Z2mM",
};

export type PlanKey = keyof typeof RAZORPAY_PLANS;

export const PLAN_DETAILS: Record<
    string,
    { name: string; type: "pro" | "premium"; period: "monthly" | "quarterly" | "halfYearly" }
> = {
    plan_S1NIxOeOMsWCuQ: { name: "Pro Monthly", type: "pro", period: "monthly" },
    plan_S1NQBpH0ENP6l9: { name: "Pro Quarterly", type: "pro", period: "quarterly" },
    plan_S1NRS3oyCQ7VS8: { name: "Pro Half-Yearly", type: "pro", period: "halfYearly" },
    plan_S1NPj6WXmkiXYx: { name: "Premium Monthly", type: "premium", period: "monthly" },
    plan_S1NR2t8ap0sY55: { name: "Premium Quarterly", type: "premium", period: "quarterly" },
    plan_S1NRlF1QJ1Z2mM: { name: "Premium Half-Yearly", type: "premium", period: "halfYearly" },
};
