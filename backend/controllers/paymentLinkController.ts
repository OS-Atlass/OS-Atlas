import { Request, Response } from "express";
import Razorpay from "razorpay";
import User from "../models/User.js";

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || "",
  key_secret: process.env.RAZORPAY_KEY_SECRET || "",
});

/**
 * Create a Razorpay payment link with pre-filled amount and plan name
 */
export const createPaymentLink = async (req: Request, res: Response) => {
  try {
    const userId = (req.user as any)?._id;
    const { planKey, amount, planName, billingPeriod, callbackUrl } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!planKey || !amount || !planName) {
      return res.status(400).json({
        message: "Missing required fields: planKey, amount, planName",
      });
    }

    // Format billing period for display
    const billingPeriodDisplay = billingPeriod
      .replace(/([A-Z])/g, " $1")
      .trim()
      .replace(/^./, (str: string) => str.toUpperCase());

    // Get user email from database
    const user = await User.findById(userId).select("email");
    const userEmail = user?.email;

    // Create payment link with pre-filled data
    const paymentLinkOptions: any = {
      amount: parseFloat(amount) * 100, // Razorpay expects amount in paise (smallest currency unit)
      currency: "INR",
      description: `${planName} Plan (${billingPeriodDisplay})`,
      customer: userEmail
        ? {
            email: userEmail,
          }
        : undefined,
      notify: {
        email: true,
        sms: false,
      },
      reminder_enable: true,
      callback_url:
        callbackUrl || `${process.env.FRONTEND_URL || "https://osatlas.tech"}/payment-success`,
      callback_method: "get",
      notes: {
        userId: userId.toString(),
        planKey: planKey,
        planName: planName,
        billingPeriod: billingPeriod,
      },
    };

    const paymentLink = await razorpay.paymentLink.create(paymentLinkOptions);

    if (!paymentLink || !paymentLink.short_url) {
      throw new Error("Failed to create Razorpay payment link");
    }

    res.json({
      success: true,
      paymentLinkId: paymentLink.id,
      shortUrl: paymentLink.short_url,
      amount: amount,
      planName: planName,
    });
  } catch (error: any) {
    console.error("Error creating payment link:", error);
    res.status(500).json({
      message: "Failed to create payment link",
      error: error.message,
    });
  }
};
