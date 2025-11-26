import express, { Response } from "express";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";
import {
  createRazorpayOrder,
  verifyPaymentSignature,
  rupeesToPaise,
  paiseToRupees,
} from "../utils/razorpayUtils.js";
import { calculateCommission } from "../utils/commissionUtils.js";
import {
  validateAndApplyPromoCode,
  incrementPromoCodeUsage,
  createTeamMemberPromoCode,
} from "../utils/promoCodeUtils.js";
import { sendEmail, emailTemplates } from "../utils/emailService.js";
import Payment from "../models/Payment.js";
import User from "../models/User.js";
import Mentor from "../models/Mentor.js";
import Payout from "../models/Payout.js";
import mongoose from "mongoose";

const router = express.Router();

// Subscription plans pricing (original price -> offer price)
const SUBSCRIPTION_PLANS = {
  pro: {
    monthly: { original: rupeesToPaise(199), offer: rupeesToPaise(99) },
    quarterly: { original: rupeesToPaise(599), offer: rupeesToPaise(449) },
    "half-yearly": { original: rupeesToPaise(1199), offer: rupeesToPaise(899) },
  },
  premium: {
    monthly: { original: rupeesToPaise(399), offer: rupeesToPaise(299) },
    quarterly: { original: rupeesToPaise(1199), offer: rupeesToPaise(899) },
    "half-yearly": { original: rupeesToPaise(2399), offer: rupeesToPaise(1799) },
  },
};

const UPGRADE_PRO_TO_PREMIUM = rupeesToPaise(249); // ₹249 upgrade fee
const MENTOR_LISTING_FEE = rupeesToPaise(999); // ₹999/year

/**
 * POST /api/payments/create-order
 * Create a Razorpay order for payment
 */
router.post("/create-order", authMiddleware, async (req: express.Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    if (!authReq.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const {
      type,
      planType,
      duration,
      mentorId,
      serviceId,
      isUpgrade,
      promoCode,
      teamSize,
      teamMemberEmails,
    } = req.body;

    if (!type || !["subscription", "mentor_listing", "service"].includes(type)) {
      return res.status(400).json({ message: "Invalid payment type" });
    }

    let amount: number;
    let receipt: string;
    const notes: Record<string, any> = {
      userId: authReq.user.id,
      type,
    };

    // Helper function to generate short receipt (max 40 chars for Razorpay)
    const generateReceipt = (prefix: string, userId: string, suffix?: string): string => {
      // Use last 8 chars of user ID + timestamp (13 digits) = 21 chars
      // Prefix (max 8 chars) + "_" + suffix (if any) + "_" + shortId + timestamp
      const shortId = userId.length > 8 ? userId.slice(-8) : userId;
      const timestamp = Date.now().toString();
      const suffixPart = suffix ? `${suffix}_` : "";
      const receipt = `${prefix}_${suffixPart}${shortId}_${timestamp}`;
      // Ensure it's max 40 chars
      return receipt.length > 40 ? receipt.substring(0, 40) : receipt;
    };

    if (type === "subscription") {
      if (!planType || !["pro", "premium"].includes(planType)) {
        return res.status(400).json({ message: "Invalid plan type" });
      }

      // Check if this is an upgrade from Pro to Premium
      if (isUpgrade && planType === "premium") {
        const user = await User.findById(authReq.user.id);
        if (!user || user.subscriptionPlan !== "pro") {
          return res.status(400).json({
            message: "Upgrade is only available for Pro plan subscribers",
          });
        }

        // Check if subscription is still active
        if (!user.subscriptionExpiresAt || new Date(user.subscriptionExpiresAt) <= new Date()) {
          return res.status(400).json({
            message: "Your Pro subscription has expired. Please renew first.",
          });
        }

        amount = UPGRADE_PRO_TO_PREMIUM;
        receipt = generateReceipt("upg", authReq.user?.id ?? "", "p2p");
        notes.planType = "premium";
        notes.isUpgrade = true;
        notes.currentPlan = "pro";
      } else {
        // Handle duration-based pricing
        const subscriptionDuration = duration || "monthly"; // Default to monthly
        if (!["monthly", "quarterly", "half-yearly"].includes(subscriptionDuration)) {
          return res
            .status(400)
            .json({ message: "Invalid duration. Must be monthly, quarterly, or half-yearly" });
        }

        if (!planType || !["pro", "premium"].includes(planType)) {
          return res.status(400).json({ message: "Invalid plan type. Must be pro or premium" });
        }
        const planPricing = SUBSCRIPTION_PLANS[planType as keyof typeof SUBSCRIPTION_PLANS];
        if (!planPricing || !planPricing[subscriptionDuration as keyof typeof planPricing]) {
          return res.status(400).json({ message: "Invalid plan or duration combination" });
        }

        amount = planPricing[subscriptionDuration as keyof typeof planPricing].offer;
        receipt = generateReceipt(
          "sub",
          authReq.user?.id ?? "",
          `${planType}_${subscriptionDuration.substring(0, 3)}`
        );
        notes.planType = planType;
        notes.duration = subscriptionDuration;
      }
    } else if (type === "mentor_listing") {
      amount = MENTOR_LISTING_FEE;
      receipt = generateReceipt("lst", authReq.user?.id ?? "");
    } else if (type === "service") {
      if (!mentorId || !serviceId) {
        return res.status(400).json({ message: "mentorId and serviceId are required" });
      }

      // Get mentor and service details
      const mentor = await Mentor.findOne({ userId: mentorId });
      if (!mentor) {
        return res.status(404).json({ message: "Mentor not found" });
      }

      const service = mentor.services.find((s) => s._id && s._id.toString() === serviceId);
      if (!service || !service.isActive) {
        return res.status(404).json({ message: "Service not found or inactive" });
      }

      amount = service.price;
      // Shorten service receipt: "svc" + short user ID + short service ID + timestamp
      const shortServiceId = serviceId.length > 6 ? serviceId.slice(-6) : serviceId;
      receipt = generateReceipt("svc", authReq.user?.id ?? "", shortServiceId);
      notes.mentorId = mentorId;
      notes.serviceId = serviceId;
    } else {
      return res.status(400).json({ message: "Invalid payment type" });
    }

    // Store original amount before discount
    const originalAmount = amount;

    // Apply promo code if provided
    let discountAmount = 0;
    let finalAmount = amount;
    let promoCodeData: any = null;

    if (promoCode) {
      console.log("Applying promo code:", promoCode, "to amount:", amount, "type:", type);
      const promoResult = await validateAndApplyPromoCode(promoCode, amount, type);
      console.log("Promo code validation result:", promoResult);
      if (!promoResult.isValid) {
        return res.status(400).json({
          message: promoResult.error || "Invalid promo code",
        });
      }
      discountAmount = promoResult.discountAmount;
      finalAmount = promoResult.finalAmount;
      promoCodeData = {
        code: promoResult.promoCode?.code,
        discountAmount,
        promoCodeId: promoResult.promoCode?._id,
      };
      amount = finalAmount; // Use discounted amount for Razorpay order
    }

    // Create Razorpay order
    let order;
    try {
      console.log("Creating Razorpay order for amount:", amount, "receipt:", receipt);
      order = await createRazorpayOrder(amount, receipt, notes);
      console.log("Razorpay order created successfully:", order.id);
    } catch (razorpayError: any) {
      console.error("Razorpay order creation failed:", razorpayError);
      console.error("Error details:", JSON.stringify(razorpayError, null, 2));
      const errorMessage =
        razorpayError.message || razorpayError.error?.description || "Razorpay service unavailable";
      return res.status(500).json({
        message: "Failed to create Razorpay order",
        error: errorMessage,
        details: process.env.NODE_ENV === "development" ? razorpayError.stack : undefined,
      });
    }

    // Save payment record
    let payment;
    try {
      const paymentData: any = {
        userId: authReq.user.id,
        type,
        razorpayOrderId: order.id,
        amount: finalAmount, // Store final amount after discount
        status: "pending",
        metadata: {
          mentorId: type === "service" ? mentorId : undefined,
          serviceId: type === "service" ? serviceId : undefined,
          planType: type === "subscription" ? planType : undefined,
          duration: type === "subscription" && duration ? duration : undefined,
          isUpgrade: type === "subscription" && isUpgrade ? true : undefined,
          teamSize: type === "subscription" && teamSize ? Number(teamSize) : undefined,
          teamMemberEmails:
            type === "subscription" && teamMemberEmails && Array.isArray(teamMemberEmails)
              ? teamMemberEmails
              : undefined,
        },
      };

      if (promoCodeData) {
        paymentData.promoCode = promoCodeData;
        paymentData.originalAmount = originalAmount;
      }

      payment = await Payment.create(paymentData);
    } catch (dbError: any) {
      console.error("Payment record creation failed:", dbError);
      return res.status(500).json({
        message: "Failed to save payment record",
        error: dbError.message || "Database error",
      });
    }

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      paymentId: payment._id,
    });
  } catch (error: any) {
    console.error("Error creating payment order:", error);
    res.status(500).json({
      message: "Failed to create payment order",
      error: error.message || "An unexpected error occurred",
    });
  }
});

/**
 * POST /api/payments/verify
 * Verify payment and update payment record
 */
router.post("/verify", authMiddleware, async (req: express.Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    if (!authReq.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: "Missing payment details" });
    }

    // Verify signature
    const isValid = verifyPaymentSignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!isValid) {
      return res.status(400).json({ message: "Invalid payment signature" });
    }

    // Find payment record
    const payment = await Payment.findOne({
      razorpayOrderId: razorpay_order_id,
      userId: authReq.user.id,
    });

    if (!payment) {
      return res.status(404).json({ message: "Payment record not found" });
    }

    if (payment.status === "success") {
      return res.json({ message: "Payment already verified", payment });
    }

    // Update payment record
    payment.razorpayPaymentId = razorpay_payment_id;
    payment.status = "success";

    // Calculate commission for service payments
    if (payment.type === "service" && payment.metadata?.mentorId) {
      const { commission, mentorReceives } = await calculateCommission(payment.amount);
      payment.commission = commission;
      payment.mentorReceives = mentorReceives;

      // Update mentor earnings
      const mentor = await Mentor.findOne({ userId: payment.metadata.mentorId });
      if (mentor) {
        mentor.totalEarnings += mentorReceives;
        mentor.pendingPayouts += mentorReceives;
        await mentor.save();

        // Create payout record
        await Payout.create({
          mentorId: payment.metadata.mentorId,
          amount: mentorReceives,
          status: "pending",
          paymentId: payment._id,
        });
      }
    }

    // Handle subscription activation
    if (payment.type === "subscription") {
      const user = await User.findById(authReq.user.id);
      if (user) {
        // Check if this is an upgrade
        if (payment.metadata?.isUpgrade && payment.metadata.currentPlan === "pro") {
          // Upgrade: Keep existing expiry date, just change plan
          user.subscriptionPlan = "premium";
          // Don't change expiry date for upgrades
          await user.save();

          // Send upgrade email
          if (user.email) {
            const upgradeAmount = payment.originalAmount
              ? paiseToRupees(payment.originalAmount)
              : paiseToRupees(payment.amount);
            const expiryDate = user.subscriptionExpiresAt || new Date();
            const emailTemplate = emailTemplates.subscriptionUpgraded(
              "premium",
              upgradeAmount,
              expiryDate
            );
            await sendEmail({
              to: user.email,
              subject: emailTemplate.subject,
              html: emailTemplate.html,
            }).catch((err) => {
              console.error("Failed to send upgrade email:", err);
            });
          }
        } else {
          // New subscription: Set plan and expiry based on duration
          const planType = payment.metadata?.planType as "pro" | "premium" | null;
          const duration = payment.metadata?.duration || "monthly";
          user.subscriptionPlan = planType;
          const expiryDate = new Date();

          // Calculate expiry based on duration
          if (duration === "quarterly") {
            expiryDate.setMonth(expiryDate.getMonth() + 3); // 3 months from now
          } else if (duration === "half-yearly") {
            expiryDate.setMonth(expiryDate.getMonth() + 6); // 6 months from now
          } else {
            expiryDate.setMonth(expiryDate.getMonth() + 1); // 1 month from now (default)
          }

          user.subscriptionExpiresAt = expiryDate;
          await user.save();

          // Send subscription activation email
          if (user.email && planType && (planType === "pro" || planType === "premium")) {
            const subscriptionAmount = payment.originalAmount
              ? paiseToRupees(payment.originalAmount)
              : paiseToRupees(payment.amount);
            const emailTemplate = emailTemplates.subscriptionActivated(
              planType,
              subscriptionAmount,
              expiryDate
            );
            await sendEmail({
              to: user.email,
              subject: emailTemplate.subject,
              html: emailTemplate.html,
            }).catch((err) => {
              console.error("Failed to send subscription email:", err);
            });
          }

          // Handle team subscription: Generate promo codes for team members
          if (
            payment.metadata?.teamSize &&
            payment.metadata.teamSize > 1 &&
            payment.metadata.teamMemberEmails &&
            Array.isArray(payment.metadata.teamMemberEmails)
          ) {
            const teamMemberEmails = payment.metadata.teamMemberEmails;
            const individualPlanPrice =
              SUBSCRIPTION_PLANS[planType!][duration as keyof typeof SUBSCRIPTION_PLANS.pro].offer;
            const generatedPromoCodes: Array<{
              email: string;
              promoCode: string;
              promoCodeId: mongoose.Types.ObjectId;
            }> = [];

            // Generate promo code for each team member
            for (const email of teamMemberEmails) {
              try {
                const promoCode = await createTeamMemberPromoCode(
                  individualPlanPrice,
                  planType!,
                  duration,
                  expiryDate // Promo code expires when team subscription expires
                );

                // Find the promo code document to get its ID
                const PromoCode = (await import("../models/PromoCode.js")).default;
                const promoCodeDoc = await PromoCode.findOne({ code: promoCode });

                if (promoCodeDoc) {
                  generatedPromoCodes.push({
                    email: email.trim(),
                    promoCode,
                    promoCodeId: promoCodeDoc._id,
                  });

                  // Send email to team member with their promo code
                  const buyerName = user.username || "Your team leader";
                  const emailTemplate = emailTemplates.teamMemberPromoCode(
                    promoCode,
                    planType!,
                    duration,
                    buyerName
                  );
                  await sendEmail({
                    to: email.trim(),
                    subject: emailTemplate.subject,
                    html: emailTemplate.html,
                  }).catch((err) => {
                    console.error(`Failed to send promo code email to ${email}:`, err);
                  });
                }
              } catch (error) {
                console.error(`Failed to generate promo code for team member ${email}:`, error);
              }
            }

            // Update payment with generated promo codes
            if (generatedPromoCodes.length > 0) {
              payment.metadata.generatedPromoCodes = generatedPromoCodes;
              await payment.save();
            }
          }
        }
      }
    }

    // Handle mentor listing activation
    if (payment.type === "mentor_listing") {
      let mentor = await Mentor.findOne({ userId: authReq.user.id });
      if (!mentor) {
        // Create mentor profile if doesn't exist
        mentor = await Mentor.create({
          userId: authReq.user.id,
          services: [],
        });
      }

      const expiryDate = new Date();
      expiryDate.setFullYear(expiryDate.getFullYear() + 1); // 1 year from now
      mentor.listingPaidTill = expiryDate;
      await mentor.save();

      // Update user role if needed
      const user = await User.findById(authReq.user.id);
      if (user && user.role !== "mentor") {
        user.role = "mentor";
        await user.save();
      }
    }

    await payment.save();

    // Increment promo code usage if applied
    if (payment.promoCode?.promoCodeId) {
      await incrementPromoCodeUsage(payment.promoCode.promoCodeId.toString());
    }

    res.json({
      message: "Payment verified successfully",
      payment,
    });
  } catch (error: any) {
    console.error("Error verifying payment:", error);
    res.status(500).json({
      message: "Failed to verify payment",
      error: error.message,
    });
  }
});

/**
 * POST /api/payments/webhook
 * Razorpay webhook handler (no auth required - uses signature verification)
 */
router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  async (req: express.Request, res: Response) => {
    try {
      const webhookSignature = req.headers["x-razorpay-signature"] as string;
      const webhookBody = req.body.toString();

      if (!webhookSignature) {
        return res.status(400).json({ message: "Missing webhook signature" });
      }

      // Verify webhook signature
      const { verifyWebhookSignature } = await import("../utils/razorpayUtils.js");
      const isValid = verifyWebhookSignature(webhookBody, webhookSignature);

      if (!isValid) {
        console.error("Invalid webhook signature");
        return res.status(400).json({ message: "Invalid webhook signature" });
      }

      const event = JSON.parse(webhookBody);

      // Handle payment.captured event
      if (event.event === "payment.captured") {
        const paymentEntity = event.payload.payment.entity;
        const orderId = paymentEntity.order_id;

        // Find payment record
        const payment = await Payment.findOne({ razorpayOrderId: orderId });

        if (!payment) {
          console.error(`Payment record not found for order: ${orderId}`);
          return res.status(404).json({ message: "Payment record not found" });
        }

        if (payment.status === "success") {
          // Already processed
          return res.json({ message: "Payment already processed" });
        }

        // Update payment record
        payment.razorpayPaymentId = paymentEntity.id;
        payment.status = paymentEntity.status === "captured" ? "success" : "failed";

        // Calculate commission for service payments
        if (payment.type === "service" && payment.metadata?.mentorId) {
          const { calculateCommission } = await import("../utils/commissionUtils.js");
          const { commission, mentorReceives } = await calculateCommission(payment.amount);
          payment.commission = commission;
          payment.mentorReceives = mentorReceives;

          // Update mentor earnings
          const mentor = await Mentor.findOne({ userId: payment.metadata.mentorId });
          if (mentor) {
            mentor.totalEarnings += mentorReceives;
            mentor.pendingPayouts += mentorReceives;
            await mentor.save();

            // Create payout record
            await Payout.create({
              mentorId: payment.metadata.mentorId,
              amount: mentorReceives,
              status: "pending",
              paymentId: payment._id,
            });
          }
        }

        // Handle subscription activation
        if (payment.type === "subscription" && payment.status === "success") {
          const user = await User.findById(payment.userId);
          if (user) {
            // Check if this is an upgrade
            if (payment.metadata?.isUpgrade && payment.metadata.currentPlan === "pro") {
              // Upgrade: Keep existing expiry date, just change plan
              user.subscriptionPlan = "premium";
              // Don't change expiry date for upgrades
              await user.save();

              // Send upgrade email
              if (user.email) {
                const upgradeAmount = payment.originalAmount
                  ? paiseToRupees(payment.originalAmount)
                  : paiseToRupees(payment.amount);
                const expiryDate = user.subscriptionExpiresAt || new Date();
                const emailTemplate = emailTemplates.subscriptionUpgraded(
                  "premium",
                  upgradeAmount,
                  expiryDate
                );
                await sendEmail({
                  to: user.email,
                  subject: emailTemplate.subject,
                  html: emailTemplate.html,
                }).catch((err) => {
                  console.error("Failed to send upgrade email:", err);
                });
              }
            } else {
              // New subscription: Set plan and expiry based on duration
              const planType = payment.metadata?.planType as "pro" | "premium" | null;
              const duration = payment.metadata?.duration || "monthly";
              user.subscriptionPlan = planType;
              const expiryDate = new Date();

              // Calculate expiry based on duration
              if (duration === "quarterly") {
                expiryDate.setMonth(expiryDate.getMonth() + 3); // 3 months from now
              } else if (duration === "half-yearly") {
                expiryDate.setMonth(expiryDate.getMonth() + 6); // 6 months from now
              } else {
                expiryDate.setMonth(expiryDate.getMonth() + 1); // 1 month from now (default)
              }

              user.subscriptionExpiresAt = expiryDate;
              await user.save();

              // Send subscription activation email
              if (user.email && planType && (planType === "pro" || planType === "premium")) {
                const subscriptionAmount = payment.originalAmount
                  ? paiseToRupees(payment.originalAmount)
                  : paiseToRupees(payment.amount);
                const emailTemplate = emailTemplates.subscriptionActivated(
                  planType,
                  subscriptionAmount,
                  expiryDate
                );
                await sendEmail({
                  to: user.email,
                  subject: emailTemplate.subject,
                  html: emailTemplate.html,
                }).catch((err) => {
                  console.error("Failed to send subscription email:", err);
                });
              }

              // Handle team subscription: Generate promo codes for team members
              if (
                payment.metadata?.teamSize &&
                payment.metadata.teamSize > 1 &&
                payment.metadata.teamMemberEmails &&
                Array.isArray(payment.metadata.teamMemberEmails)
              ) {
                const teamMemberEmails = payment.metadata.teamMemberEmails;
                const individualPlanPrice =
                  SUBSCRIPTION_PLANS[planType!][duration as keyof typeof SUBSCRIPTION_PLANS.pro]
                    .offer;
                const generatedPromoCodes: Array<{
                  email: string;
                  promoCode: string;
                  promoCodeId: mongoose.Types.ObjectId;
                }> = [];

                // Generate promo code for each team member
                for (const email of teamMemberEmails) {
                  try {
                    const promoCode = await createTeamMemberPromoCode(
                      individualPlanPrice,
                      planType!,
                      duration,
                      expiryDate // Promo code expires when team subscription expires
                    );

                    // Find the promo code document to get its ID
                    const PromoCode = (await import("../models/PromoCode.js")).default;
                    const promoCodeDoc = await PromoCode.findOne({ code: promoCode });

                    if (promoCodeDoc) {
                      generatedPromoCodes.push({
                        email: email.trim(),
                        promoCode,
                        promoCodeId: promoCodeDoc._id,
                      });

                      // Send email to team member with their promo code
                      const buyerName = user.username || "Your team leader";
                      const emailTemplate = emailTemplates.teamMemberPromoCode(
                        promoCode,
                        planType!,
                        duration,
                        buyerName
                      );
                      await sendEmail({
                        to: email.trim(),
                        subject: emailTemplate.subject,
                        html: emailTemplate.html,
                      }).catch((err) => {
                        console.error(`Failed to send promo code email to ${email}:`, err);
                      });
                    }
                  } catch (error) {
                    console.error(`Failed to generate promo code for team member ${email}:`, error);
                  }
                }

                // Update payment with generated promo codes
                if (generatedPromoCodes.length > 0) {
                  payment.metadata.generatedPromoCodes = generatedPromoCodes;
                  await payment.save();
                }
              }
            }
          }
        }

        // Handle mentor listing activation
        if (payment.type === "mentor_listing" && payment.status === "success") {
          let mentor = await Mentor.findOne({ userId: payment.userId });
          if (!mentor) {
            mentor = await Mentor.create({
              userId: payment.userId,
              services: [],
            });
          }

          const expiryDate = new Date();
          expiryDate.setFullYear(expiryDate.getFullYear() + 1);
          mentor.listingPaidTill = expiryDate;
          await mentor.save();

          const user = await User.findById(payment.userId);
          if (user && user.role !== "mentor") {
            user.role = "mentor";
            await user.save();
          }
        }

        await payment.save();

        // Increment promo code usage if applied
        if (payment.promoCode?.promoCodeId) {
          await incrementPromoCodeUsage(payment.promoCode.promoCodeId.toString());
        }
      }

      res.json({ received: true });
    } catch (error: any) {
      console.error("Error processing webhook:", error);
      res.status(500).json({
        message: "Webhook processing failed",
        error: error.message,
      });
    }
  }
);

/**
 * POST /api/payments/validate-promo-code
 * Validate a promo code and get discount amount
 */
router.post("/validate-promo-code", authMiddleware, async (req: express.Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    if (!authReq.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { code, amount, type } = req.body;

    if (!code || !amount || !type) {
      return res.status(400).json({
        message: "Missing required fields: code, amount, type",
      });
    }

    if (!["subscription", "mentor_listing", "service"].includes(type)) {
      return res.status(400).json({ message: "Invalid payment type" });
    }

    const result = await validateAndApplyPromoCode(code, rupeesToPaise(amount), type);

    if (!result.isValid) {
      return res.status(400).json({
        message: result.error || "Invalid promo code",
      });
    }

    res.json({
      isValid: true,
      discountAmount: result.discountAmount,
      finalAmount: result.finalAmount,
      discountInRupees: result.discountAmount / 100,
      finalAmountInRupees: result.finalAmount / 100,
      promoCode: result.promoCode,
    });
  } catch (error: any) {
    console.error("Error validating promo code:", error);
    res.status(500).json({
      message: "Failed to validate promo code",
      error: error.message,
    });
  }
});

/**
 * GET /api/payments/history
 * Get payment history for authenticated user
 */
router.get("/history", authMiddleware, async (req: express.Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    if (!authReq.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const payments = await Payment.find({ userId: authReq.user.id })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ payments });
  } catch (error: any) {
    console.error("Error fetching payment history:", error);
    res.status(500).json({
      message: "Failed to fetch payment history",
      error: error.message,
    });
  }
});

export default router;
