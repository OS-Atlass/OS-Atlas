import { Request, Response } from "express";
import Razorpay from "razorpay";
import User from "../models/User";
import Subscription from "../models/Subscription";
import { RAZORPAY_PLANS, PlanKey, PLAN_DETAILS } from "../config/razorpay";

// Initialize Razorpay
const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || "",
    key_secret: process.env.RAZORPAY_KEY_SECRET || "",
});

export const createSubscription = async (req: Request, res: Response) => {
    try {
        const userId = (req.user as any)?._id; // Assuming auth middleware attached user
        const { planKey } = req.body; // e.g., 'pro_monthly'

        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        if (!planKey || !RAZORPAY_PLANS[planKey as PlanKey]) {
            return res.status(400).json({ message: "Invalid plan selected" });
        }

        const planId = RAZORPAY_PLANS[planKey as PlanKey];

        // Create Subscription on Razorpay
        const subscriptionOptions = {
            plan_id: planId,
            customer_notify: 1,
            total_count: 120, // Approx 10 years (indefinite enough for auto-renew)
            // quantity: 1, // Default
            // addons: [],
            notes: {
                userId: userId.toString(),
                planKey: planKey,
            },
        };

        const razorpaySub = await razorpay.subscriptions.create(subscriptionOptions as any) as any;

        if (!razorpaySub || !razorpaySub.id) {
            throw new Error("Failed to create Razorpay subscription");
        }

        // Save to DB
        const newSubscription = new Subscription({
            userId: userId,
            razorpaySubscriptionId: razorpaySub.id,
            razorpayPlanId: planId,
            planKey: planKey,
            status: razorpaySub.status, // usually 'created'
            currentPeriodEnd: null, // Will be set on activation
        });

        await newSubscription.save();

        // Store razorpayCustomerId if returned, though usually created on authentication?
        // Subscription create response doesn't always return customer_id if new?
        // Actually, Razorpay creates customer during the checkout flow if not provided?
        // We'll update customer ID in webhook.

        res.status(201).json({
            success: true,
            subscriptionId: razorpaySub.id,
            shortUrl: razorpaySub.short_url,
        });

    } catch (error: any) {
        console.error("Error creating subscription:", error);
        res.status(500).json({ message: "Internal server error", error: error.message });
    }
};

export const cancelSubscription = async (req: Request, res: Response) => {
    try {
        const userId = (req.user as any)?._id;
        const { subscriptionId } = req.body;

        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        // Verify ownership
        const subscription = await Subscription.findOne({
            razorpaySubscriptionId: subscriptionId,
            userId: userId,
        });

        if (!subscription) {
            return res.status(404).json({ message: "Subscription not found" });
        }

        // Cancel on Razorpay
        // cancel_at_cycle_end: true -> Queues cancellation for end of current cycle
        const response = await razorpay.subscriptions.cancel(subscriptionId, {
            cancel_at_cycle_end: true,
        } as any); // Type assertion if needed pending SDK types

        // Update DB status immediately or wait for webhook?
        // API returns the updated subscription entity.

        // We can update status to 'pending_cancel' if we want, but schema uses 'cancelled'
        // Let's rely on webhook for definitive status change, but we can mark it locally.
        // If cancel_at_cycle_end is true, status might still be 'active' but 'ended_at' set?
        // Let's just return success for now.

        res.status(200).json({
            success: true,
            message: "Subscription cancellation scheduled",
            details: response,
        });

        // Update local DB status to track scheduled cancellation
        subscription.cancellationScheduled = true;
        await subscription.save();

    } catch (error: any) {
        console.error("Error cancelling subscription:", error);
        res.status(500).json({ message: "Internal server error", error: error.message });
    }
};

export const getSubscriptionStatus = async (req: Request, res: Response) => {
    try {
        const userId = (req.user as any)?._id;
        if (!userId) return res.status(401).json({ message: "Unauthorized" });

        const user = await User.findById(userId).select("subscriptionPlan subscriptionStatus subscriptionExpiry");
        res.json({
            plan: user?.subscriptionPlan,
            status: user?.subscriptionStatus,
            expiry: user?.subscriptionExpiry
        });
    } catch (error) {
        res.status(500).json({ message: "Error fetching status" });
    }
}

export const getSubscriptionDetails = async (req: Request, res: Response) => {
    try {
        const userId = (req.user as any)?._id;
        if (!userId) return res.status(401).json({ message: "Unauthorized" });

        // Find the most recent active or created subscription
        const subscription = await Subscription.findOne({
            userId: userId,
            status: { $in: ['active', 'created', 'halted'] }
        }).sort({ createdAt: -1 });

        if (!subscription) {
            return res.status(404).json({ message: "No active subscription found" });
        }

        // Fetch full details from Razorpay
        const razorpayDetails = await razorpay.subscriptions.fetch(subscription.razorpaySubscriptionId);

        // Sync User model if status mismatch (Self-healing for missed webhooks)
        // Sync User model if status mismatch (Self-healing for missed webhooks)
        // We sync if status changed OR if local DB says free but we have a valid sub
        if (razorpayDetails.status !== subscription.status) {
            const user = await User.findById(userId);
            const planId = razorpayDetails.plan_id;
            const planDetail = PLAN_DETAILS[planId];

            if (user) {
                user.subscriptionStatus = razorpayDetails.status as any; // active, pending, halted, etc.

                // Update plan if active or authenticated (meaning they selected a plan)
                if ((razorpayDetails.status === 'active' || razorpayDetails.status === 'authenticated') && planDetail) {
                    user.subscriptionPlan = planDetail.type; // 'pro' or 'premium'
                }

                if (razorpayDetails.current_end) {
                    user.subscriptionExpiry = new Date(razorpayDetails.current_end * 1000);
                    subscription.currentPeriodEnd = new Date(razorpayDetails.current_end * 1000);
                }

                await user.save();

                // Update local subscription too
                subscription.status = razorpayDetails.status;
                await subscription.save();
            }
        }

        res.json({
            subscription: razorpayDetails,
            dbStatus: subscription.status,
            cancellationScheduled: subscription.cancellationScheduled
        });

    } catch (error: any) {
        console.error("Error fetching subscription details:", error);
        res.status(500).json({ message: "Error fetching subscription details", error: error.message });
    }
};
