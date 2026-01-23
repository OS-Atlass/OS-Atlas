import express, { Request, Response } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { adminMiddleware } from "../middleware/adminMiddleware.js";
import PaymentRequest from "../models/PaymentRequest.js";
import User from "../models/User.js";
import { PLAN_DETAILS } from "../config/razorpay.js";
import { sendEmail, emailTemplates } from "../utils/emailService.js";

const router = express.Router();

/**
 * POST /api/payment-requests
 * Submit UTR after payment
 */
router.post("/", authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req.user as any)?._id;
    const { planKey, utr, amount, razorpayPaymentId } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!planKey || !utr || !amount) {
      return res.status(400).json({ message: "Missing required fields: planKey, utr, amount" });
    }

    // Validate planKey format
    const planKeyParts = planKey.split("_");
    if (planKeyParts.length !== 2) {
      return res.status(400).json({ message: "Invalid planKey format" });
    }

    const [planType, period] = planKeyParts;
    if (!["pro", "premium", "trial"].includes(planType)) {
      return res.status(400).json({ message: "Invalid plan type" });
    }

    if (!["monthly", "quarterly", "halfYearly", "7days", "14days"].includes(period)) {
      return res.status(400).json({ message: "Invalid billing period" });
    }

    // Check if user already has a pending request for this plan
    const existingRequest = await PaymentRequest.findOne({
      userId,
      planKey,
      status: "pending",
    });

    if (existingRequest) {
      return res.status(400).json({
        message:
          "You already have a pending request for this plan. Please wait for admin approval.",
      });
    }

    // Create payment request
    const paymentRequest = new PaymentRequest({
      userId,
      planKey,
      planName: planType.charAt(0).toUpperCase() + planType.slice(1),
      billingPeriod: period as "monthly" | "quarterly" | "halfYearly" | "7days" | "14days",
      amount: parseFloat(amount),
      utr: utr.trim(),
      razorpayPaymentId: razorpayPaymentId || undefined,
      status: "pending",
    });

    await paymentRequest.save();

    // Send notifications to admins
    const ADMIN_EMAILS = [
      "soumyajitnandi7384@gmail.com",
      "pratykshgupta9999@gmail.com",
      "negipranjal555@gmail.com",
      "osatlasroot.admiin@gmail.com",
    ];

    try {
      // Fetch user details for the email
      const user = await User.findById(userId).select("username email");

      if (user) {
        const emailContent = emailTemplates.paymentRequestAdminNotification(
          { username: user.username, email: user.email },
          {
            planName: paymentRequest.planName,
            amount: paymentRequest.amount,
            utr: paymentRequest.utr,
            billingPeriod: paymentRequest.billingPeriod,
          }
        );

        // Send email to all admins
        // Using Promise.allSettled to not fail the request if an email fails
        await Promise.allSettled(
          ADMIN_EMAILS.map((email) =>
            sendEmail({
              to: email,
              subject: emailContent.subject,
              html: emailContent.html,
            })
          )
        );
        console.log(`📧 Admin notification emails sent for payment request ${paymentRequest._id}`);
      }
    } catch (emailError) {
      // Don't fail the request if email sending fails
      console.error("❌ Failed to send admin notification emails:", emailError);
    }

    res.status(201).json({
      success: true,
      message: "Payment request submitted successfully. Admin will review and approve shortly.",
      paymentRequest: {
        id: paymentRequest._id,
        planKey: paymentRequest.planKey,
        planName: paymentRequest.planName,
        status: paymentRequest.status,
        createdAt: paymentRequest.createdAt,
      },
    });
  } catch (error: any) {
    console.error("Error creating payment request:", error);
    res.status(500).json({
      message: "Failed to submit payment request",
      error: error.message,
    });
  }
});

/**
 * GET /api/payment-requests/my
 * Get user's own payment requests
 */
router.get("/my", authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req.user as any)?._id;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const requests = await PaymentRequest.find({ userId }).sort({ createdAt: -1 }).select("-__v");

    res.json({
      success: true,
      requests,
    });
  } catch (error: any) {
    console.error("Error fetching payment requests:", error);
    res.status(500).json({
      message: "Failed to fetch payment requests",
      error: error.message,
    });
  }
});

/**
 * GET /api/payment-requests/admin
 * Get all payment requests (admin only)
 */
router.get("/admin", adminMiddleware, async (req: Request, res: Response) => {
  try {
    const status = req.query.status as string;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const skip = (page - 1) * limit;

    const query: any = {};
    if (status) {
      query.status = status;
    }

    const [requests, total] = await Promise.all([
      PaymentRequest.find(query)
        .populate("userId", "username email avatar")
        .populate("approvedBy", "username email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select("-__v"),
      PaymentRequest.countDocuments(query),
    ]);

    res.json({
      success: true,
      requests,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("Error fetching payment requests:", error);
    res.status(500).json({
      message: "Failed to fetch payment requests",
      error: error.message,
    });
  }
});

/**
 * PUT /api/payment-requests/:id/approve
 * Approve payment request and convert user to plan subscriber (admin only)
 */
router.put("/:id/approve", adminMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const adminId = (req.user as any)?._id;
    const { adminNotes } = req.body;

    const paymentRequest = await PaymentRequest.findById(id).populate("userId");

    if (!paymentRequest) {
      return res.status(404).json({ message: "Payment request not found" });
    }

    if (paymentRequest.status !== "pending") {
      return res.status(400).json({
        message: `Payment request is already ${paymentRequest.status}`,
      });
    }

    // Update payment request
    paymentRequest.status = "approved";
    paymentRequest.approvedBy = adminId;
    paymentRequest.approvedAt = new Date();
    if (adminNotes) {
      paymentRequest.adminNotes = adminNotes;
    }
    await paymentRequest.save();

    // Convert user to plan subscriber
    const user = await User.findById(paymentRequest.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Determine plan type from planKey
    // If it starts with premium -> premium, trial -> pro (with 7 days expiry handled below), else pro
    const planType = paymentRequest.planKey.startsWith("premium")
      ? "premium"
      : paymentRequest.planKey.startsWith("trial")
        ? "pro" // Trial gives Pro access
        : "pro";

    // Calculate expiry date based on billing period
    const expiryDate = new Date();
    switch (paymentRequest.billingPeriod) {
      case "monthly":
        expiryDate.setMonth(expiryDate.getMonth() + 1);
        break;
      case "quarterly":
        expiryDate.setMonth(expiryDate.getMonth() + 3);
        break;
      case "halfYearly":
        expiryDate.setMonth(expiryDate.getMonth() + 6);
        break;
      case "7days":
        expiryDate.setDate(expiryDate.getDate() + 7);
        break;
      case "14days":
        expiryDate.setDate(expiryDate.getDate() + 14);
        break;
    }

    user.subscriptionPlan = planType;
    user.subscriptionStatus = "active";
    user.subscriptionExpiry = expiryDate;
    await user.save();

    // Notify User
    try {
      const emailContent = emailTemplates.paymentRequestApproved(
        { username: user.username },
        { planName: paymentRequest.planName, expiryDate }
      );
      await sendEmail({
        to: user.email,
        subject: emailContent.subject,
        html: emailContent.html,
      });
    } catch (err) {
      console.error("Failed to send approval email:", err);
    }

    res.json({
      success: true,
      message: "Payment request approved and user account updated successfully",
      paymentRequest: {
        id: paymentRequest._id,
        status: paymentRequest.status,
        approvedAt: paymentRequest.approvedAt,
      },
      user: {
        id: user._id,
        subscriptionPlan: user.subscriptionPlan,
        subscriptionStatus: user.subscriptionStatus,
        subscriptionExpiry: user.subscriptionExpiry,
      },
    });
  } catch (error: any) {
    console.error("Error approving payment request:", error);
    res.status(500).json({
      message: "Failed to approve payment request",
      error: error.message,
    });
  }
});

/**
 * PUT /api/payment-requests/:id/reject
 * Reject payment request (admin only)
 */
router.put("/:id/reject", adminMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { adminNotes } = req.body;

    if (!adminNotes) {
      return res.status(400).json({ message: "Admin notes are required for rejection" });
    }

    const paymentRequest = await PaymentRequest.findById(id);

    if (!paymentRequest) {
      return res.status(404).json({ message: "Payment request not found" });
    }

    if (paymentRequest.status !== "pending") {
      return res.status(400).json({
        message: `Payment request is already ${paymentRequest.status}`,
      });
    }

    paymentRequest.status = "rejected";
    paymentRequest.rejectedAt = new Date();
    paymentRequest.adminNotes = adminNotes;
    await paymentRequest.save();

    // Notify User
    try {
      // Need to fetch user email since paymentRequest only has userId populated or unpopulated depend on finding
      // Wait, we only foundById, not populated.
      const user = await User.findById(paymentRequest.userId).select("username email");
      if (user) {
        const emailContent = emailTemplates.paymentRequestRejected(
          { username: user.username },
          { planName: paymentRequest.planName, adminNotes }
        );
        await sendEmail({
          to: user.email,
          subject: emailContent.subject,
          html: emailContent.html,
        });
      }
    } catch (err) {
      console.error("Failed to send rejection email:", err);
    }

    res.json({
      success: true,
      message: "Payment request rejected",
      paymentRequest: {
        id: paymentRequest._id,
        status: paymentRequest.status,
        rejectedAt: paymentRequest.rejectedAt,
      },
    });
  } catch (error: any) {
    console.error("Error rejecting payment request:", error);
    res.status(500).json({
      message: "Failed to reject payment request",
      error: error.message,
    });
  }
});

export default router;
