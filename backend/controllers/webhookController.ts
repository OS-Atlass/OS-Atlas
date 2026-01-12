import { Request, Response } from "express";
import crypto from "crypto";
import User, { IUser } from "../models/User";
import Subscription from "../models/Subscription";
import { PLAN_DETAILS } from "../config/razorpay";

const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || "";

export const handleRazorpayWebhook = async (req: Request, res: Response) => {
    try {
        const signature = req.headers["x-razorpay-signature"] as string;

        if (!WEBHOOK_SECRET) {
            console.error("RAZORPAY_WEBHOOK_SECRET is not set");
            return res.status(500).send("Configuration error");
        }

        // Verify signature
        const shasum = crypto.createHmac("sha256", WEBHOOK_SECRET);
        shasum.update(JSON.stringify(req.body));
        const digest = shasum.digest("hex");

        if (digest !== signature) {
            console.error("Invalid Webhook Signature");
            return res.status(400).json({ status: "failure" });
        }

        const event = req.body.event;
        const payload = req.body.payload;

        console.log(`Received Razorpay Webhook: ${event}`);

        // Process events
        if (event === "subscription.activated") {
            await handleSubscriptionActivated(payload.subscription.entity);
        } else if (event === "subscription.charged") {
            await handleSubscriptionCharged(payload.payment.entity, payload.subscription.entity);
        } else if (event === "subscription.cancelled") {
            await handleSubscriptionCancelled(payload.subscription.entity);
        } else if (event === "subscription.completed") {
            await handleSubscriptionCompleted(payload.subscription.entity);
        } else if (event === "subscription.halted") {
            await handleSubscriptionHalted(payload.subscription.entity);
        } else if (event === "subscription.pending") {
            await handleSubscriptionPending(payload.subscription.entity);
        } else if (event === "subscription.authenticated") {
            await handleSubscriptionAuthenticated(payload.subscription.entity);
        }

        res.json({ status: "ok" });
    } catch (error) {
        console.error("Webhook processing error:", error);
        res.status(500).json({ status: "error" });
    }
};

// Handlers

async function handleSubscriptionActivated(subEntity: any) {
    // Update Subscription DB
    const sub = await Subscription.findOne({ razorpaySubscriptionId: subEntity.id });

    if (sub) {
        sub.status = "active";
        // current_end from razorpay is unix timestamp
        if (subEntity.current_end) {
            sub.currentPeriodEnd = new Date(subEntity.current_end * 1000);
        }
        await sub.save();

        // Update User
        const planDetail = PLAN_DETAILS[subEntity.plan_id];
        if (planDetail) {
            const user = await User.findById(sub.userId);
            if (user) {
                user.subscriptionPlan = planDetail.type; // 'pro' or 'premium'
                user.subscriptionStatus = "active";
                // Ensure expiry is set
                if (subEntity.current_end) {
                    user.subscriptionExpiry = new Date(subEntity.current_end * 1000);
                }
                user.razorpayCustomerId = subEntity.customer_id;
                await user.save();
            }
        }
    } else {
        console.warn(`Subscription ${subEntity.id} not found in DB during activation.`);
        // Could create if missing? Better to log for manual check.
    }
}

async function handleSubscriptionCharged(paymentEntity: any, subEntity: any) {
    // This event fires on successful payment (renewal or first)
    // Update expiry dates
    const sub = await Subscription.findOne({ razorpaySubscriptionId: subEntity.id });
    if (sub) {
        sub.status = "active";
        if (subEntity.current_end) {
            sub.currentPeriodEnd = new Date(subEntity.current_end * 1000);
        }
        await sub.save();

        const user = await User.findById(sub.userId);
        if (user) {
            user.subscriptionStatus = "active";
            if (subEntity.current_end) {
                user.subscriptionExpiry = new Date(subEntity.current_end * 1000);
            }
            await user.save();
        }
    }
}

async function handleSubscriptionCancelled(subEntity: any) {
    const sub = await Subscription.findOne({ razorpaySubscriptionId: subEntity.id });
    if (sub) {
        sub.status = "cancelled";
        await sub.save();

        const user = await User.findById(sub.userId);
        if (user) {
            // If cancelled, they might still have access until current_end
            // We keep subscriptionStatus as 'cancelled' but logic elsewhere should check expiry
            user.subscriptionStatus = "cancelled";
            await user.save();
        }
    }
}

async function handleSubscriptionCompleted(subEntity: any) {
    // Subscription cycle finished
    const sub = await Subscription.findOne({ razorpaySubscriptionId: subEntity.id });
    if (sub) {
        sub.status = "expired";
        await sub.save();

        const user = await User.findById(sub.userId);
        if (user) {
            user.subscriptionStatus = "expired";
            user.subscriptionPlan = "free"; // Revert to free?
            await user.save();
        }
    }
}

async function handleSubscriptionHalted(subEntity: any) {
    // Payment failed multiple times, subscription is now paused/halted
    const sub = await Subscription.findOne({ razorpaySubscriptionId: subEntity.id });
    if (sub) {
        sub.status = "halted";
        await sub.save();

        const user = await User.findById(sub.userId);
        if (user) {
            user.subscriptionStatus = "halted";
            await user.save();
        }
    }
}

async function handleSubscriptionPending(subEntity: any) {
    // Payment is pending or retrying
    const sub = await Subscription.findOne({ razorpaySubscriptionId: subEntity.id });
    if (sub) {
        sub.status = "pending";
        await sub.save();

        const user = await User.findById(sub.userId);
        if (user) {
            user.subscriptionStatus = "pending";
            await user.save();
        }
    }
}

async function handleSubscriptionAuthenticated(subEntity: any) {
    // Authorization transaction successful, waiting for collection
    const sub = await Subscription.findOne({ razorpaySubscriptionId: subEntity.id });
    if (sub) {
        sub.status = "authenticated";
        await sub.save();

        const user = await User.findById(sub.userId);
        if (user) {
            // We map 'authenticated' to 'active' or keep it as 'authenticated' 
            // 'active' gives them access immediately if you trust the auth.
            // But usually better to wait for 'active' (first charge).
            // However, to show "Processing", let's use "authenticated".
            user.subscriptionStatus = "authenticated";

            // Also ensure plan details are set if not already
            const planDetail = PLAN_DETAILS[subEntity.plan_id];
            if (planDetail) {
                user.subscriptionPlan = planDetail.type;
            }
            await user.save();
        }
    }
}
