import express, { Request, Response } from "express";
import { adminMiddleware } from "../middleware/adminMiddleware.js";
import Payment from "../models/Payment.js";
import Payout from "../models/Payout.js";
import CommissionConfig from "../models/CommissionConfig.js";
import Mentor from "../models/Mentor.js";
import User from "../models/User.js";
import PromoCode from "../models/PromoCode.js";
import { paiseToRupees, rupeesToPaise } from "../utils/razorpayUtils.js";

const router = express.Router();

// All admin payment routes require admin authentication
router.use(adminMiddleware);

/**
 * GET /api/admin/payments
 * Get all payments with filters
 */
router.get("/payments", async (req: Request, res: Response) => {
  try {
    const { type, status, page = 1, limit = 50 } = req.query;

    const filter: any = {};
    if (type) filter.type = type;
    if (status) filter.status = status;

    const skip = (Number(page) - 1) * Number(limit);

    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .populate("userId", "username email avatar")
        .populate({
          path: "metadata.mentorId",
          select: "username email",
          populate: {
            path: "userId",
            select: "username email",
          },
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Payment.countDocuments(filter),
    ]);

    res.json({
      payments,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error: any) {
    console.error("Error fetching payments:", error);
    res.status(500).json({
      message: "Failed to fetch payments",
      error: error.message,
    });
  }
});

/**
 * GET /api/admin/payments/stats
 * Get payment statistics
 */
router.get("/payments/stats", async (req: Request, res: Response) => {
  try {
    const [
      totalRevenue,
      subscriptionRevenue,
      listingRevenue,
      serviceRevenue,
      totalCommission,
      totalPayouts,
      pendingPayouts,
      completedPayouts,
    ] = await Promise.all([
      Payment.aggregate([
        { $match: { status: "success" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Payment.aggregate([
        { $match: { type: "subscription", status: "success" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Payment.aggregate([
        { $match: { type: "mentor_listing", status: "success" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Payment.aggregate([
        { $match: { type: "service", status: "success" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Payment.aggregate([
        { $match: { status: "success", commission: { $exists: true } } },
        { $group: { _id: null, total: { $sum: "$commission" } } },
      ]),
      Payout.aggregate([
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Payout.aggregate([
        { $match: { status: "pending" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Payout.aggregate([
        { $match: { status: "completed" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
    ]);

    res.json({
      revenue: {
        total: paiseToRupees(totalRevenue[0]?.total || 0),
        subscription: paiseToRupees(subscriptionRevenue[0]?.total || 0),
        listing: paiseToRupees(listingRevenue[0]?.total || 0),
        service: paiseToRupees(serviceRevenue[0]?.total || 0),
      },
      commission: {
        total: paiseToRupees(totalCommission[0]?.total || 0),
      },
      payouts: {
        total: paiseToRupees(totalPayouts[0]?.total || 0),
        pending: paiseToRupees(pendingPayouts[0]?.total || 0),
        completed: paiseToRupees(completedPayouts[0]?.total || 0),
      },
    });
  } catch (error: any) {
    console.error("Error fetching payment stats:", error);
    res.status(500).json({
      message: "Failed to fetch payment stats",
      error: error.message,
    });
  }
});

/**
 * GET /api/admin/payouts
 * Get all payouts with filters
 */
router.get("/payouts", async (req: Request, res: Response) => {
  try {
    const { status, page = 1, limit = 50 } = req.query;

    const filter: any = {};
    if (status) filter.status = status;

    const skip = (Number(page) - 1) * Number(limit);

    const [payouts, total] = await Promise.all([
      Payout.find(filter)
        .populate("mentorId", "username email")
        .populate("paymentId")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Payout.countDocuments(filter),
    ]);

    res.json({
      payouts,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error: any) {
    console.error("Error fetching payouts:", error);
    res.status(500).json({
      message: "Failed to fetch payouts",
      error: error.message,
    });
  }
});

/**
 * PATCH /api/admin/payouts/:id/complete
 * Mark a payout as completed
 */
router.patch("/payouts/:id/complete", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    const payout = await Payout.findById(id);
    if (!payout) {
      return res.status(404).json({ message: "Payout not found" });
    }

    if (payout.status === "completed") {
      return res.json({ message: "Payout already completed", payout });
    }

    payout.status = "completed";
    payout.processedAt = new Date();
    if (notes) payout.notes = notes;
    await payout.save();

    // Update mentor's pending payouts
    const mentor = await Mentor.findOne({ userId: payout.mentorId });
    if (mentor) {
      mentor.pendingPayouts = Math.max(0, mentor.pendingPayouts - payout.amount);
      await mentor.save();
    }

    res.json({
      message: "Payout marked as completed",
      payout,
    });
  } catch (error: any) {
    console.error("Error completing payout:", error);
    res.status(500).json({
      message: "Failed to complete payout",
      error: error.message,
    });
  }
});

/**
 * GET /api/admin/commission
 * Get current commission configuration
 */
router.get("/commission", async (req: Request, res: Response) => {
  try {
    const config = await CommissionConfig.findOne({ isActive: true });
    if (!config) {
      return res.json({
        type: "percentage",
        value: 10,
        isActive: true,
      });
    }
    res.json(config);
  } catch (error: any) {
    console.error("Error fetching commission config:", error);
    res.status(500).json({
      message: "Failed to fetch commission config",
      error: error.message,
    });
  }
});

/**
 * PUT /api/admin/commission
 * Update commission configuration
 */
router.put("/commission", async (req: Request, res: Response) => {
  try {
    const { type, value } = req.body;

    if (!type || !["percentage", "flat"].includes(type)) {
      return res.status(400).json({ message: "Invalid commission type" });
    }

    if (typeof value !== "number" || value < 0) {
      return res.status(400).json({ message: "Invalid commission value" });
    }

    if (type === "percentage" && value > 100) {
      return res.status(400).json({ message: "Percentage cannot exceed 100" });
    }

    // Deactivate existing config
    await CommissionConfig.updateMany({ isActive: true }, { isActive: false });

    // Create new config
    const config = await CommissionConfig.create({
      type,
      value,
      isActive: true,
    });

    res.json({
      message: "Commission configuration updated",
      config,
    });
  } catch (error: any) {
    console.error("Error updating commission config:", error);
    res.status(500).json({
      message: "Failed to update commission config",
      error: error.message,
    });
  }
});

/**
 * GET /api/admin/mentors
 * Get all mentors with earnings info
 */
router.get("/mentors", async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const [mentors, total] = await Promise.all([
      Mentor.find()
        .populate("userId", "username email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Mentor.countDocuments(),
    ]);

    res.json({
      mentors,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error: any) {
    console.error("Error fetching mentors:", error);
    res.status(500).json({
      message: "Failed to fetch mentors",
      error: error.message,
    });
  }
});

/**
 * GET /api/admin/promo-codes
 * Get all promo codes
 */
router.get("/promo-codes", async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 50, isActive } = req.query;

    const filter: any = {};
    if (isActive !== undefined) {
      filter.isActive = isActive === "true";
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [promoCodes, total] = await Promise.all([
      PromoCode.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      PromoCode.countDocuments(filter),
    ]);

    res.json({
      promoCodes,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error: any) {
    console.error("Error fetching promo codes:", error);
    res.status(500).json({
      message: "Failed to fetch promo codes",
      error: error.message,
    });
  }
});

/**
 * POST /api/admin/promo-codes
 * Create a new promo code
 */
router.post("/promo-codes", async (req: Request, res: Response) => {
  try {
    const {
      code,
      description,
      discountType,
      discountValue,
      minAmount,
      maxDiscount,
      validFrom,
      validUntil,
      usageLimit,
      applicableTo,
    } = req.body;

    // Validation
    if (!code || !discountType || !discountValue || !validUntil) {
      return res.status(400).json({
        message: "Missing required fields: code, discountType, discountValue, validUntil",
      });
    }

    if (!["percentage", "fixed"].includes(discountType)) {
      return res.status(400).json({ message: "Invalid discountType" });
    }

    if (discountType === "percentage" && (discountValue < 0 || discountValue > 100)) {
      return res.status(400).json({ message: "Percentage must be between 0 and 100" });
    }

    if (discountType === "fixed" && discountValue < 0) {
      return res.status(400).json({ message: "Fixed discount must be positive" });
    }

    // Convert amounts to paise
    const promoCodeData: any = {
      code: code.toUpperCase().trim(),
      description,
      discountType,
      discountValue: discountType === "percentage" ? discountValue : rupeesToPaise(discountValue),
      validFrom: validFrom ? new Date(validFrom) : new Date(),
      validUntil: new Date(validUntil),
      applicableTo: applicableTo || {
        subscription: true,
        mentor_listing: true,
        service: true,
      },
    };

    if (minAmount) promoCodeData.minAmount = rupeesToPaise(minAmount);
    if (maxDiscount) promoCodeData.maxDiscount = rupeesToPaise(maxDiscount);
    if (usageLimit) promoCodeData.usageLimit = usageLimit;

    const promoCode = await PromoCode.create(promoCodeData);

    res.status(201).json({
      message: "Promo code created successfully",
      promoCode,
    });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "Promo code already exists" });
    }
    console.error("Error creating promo code:", error);
    res.status(500).json({
      message: "Failed to create promo code",
      error: error.message,
    });
  }
});

/**
 * PUT /api/admin/promo-codes/:id
 * Update a promo code
 */
router.put("/promo-codes/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updateData: any = {};

    if (req.body.description !== undefined) updateData.description = req.body.description;
    if (req.body.discountValue !== undefined) {
      updateData.discountValue = req.body.discountType === "percentage"
        ? req.body.discountValue
        : rupeesToPaise(req.body.discountValue);
    }
    if (req.body.minAmount !== undefined) updateData.minAmount = rupeesToPaise(req.body.minAmount);
    if (req.body.maxDiscount !== undefined) updateData.maxDiscount = rupeesToPaise(req.body.maxDiscount);
    if (req.body.validFrom !== undefined) updateData.validFrom = new Date(req.body.validFrom);
    if (req.body.validUntil !== undefined) updateData.validUntil = new Date(req.body.validUntil);
    if (req.body.usageLimit !== undefined) updateData.usageLimit = req.body.usageLimit;
    if (req.body.applicableTo !== undefined) updateData.applicableTo = req.body.applicableTo;
    if (req.body.isActive !== undefined) updateData.isActive = req.body.isActive;

    const promoCode = await PromoCode.findByIdAndUpdate(id, updateData, { new: true });

    if (!promoCode) {
      return res.status(404).json({ message: "Promo code not found" });
    }

    res.json({
      message: "Promo code updated successfully",
      promoCode,
    });
  } catch (error: any) {
    console.error("Error updating promo code:", error);
    res.status(500).json({
      message: "Failed to update promo code",
      error: error.message,
    });
  }
});

/**
 * DELETE /api/admin/promo-codes/:id
 * Delete a promo code
 */
router.delete("/promo-codes/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const promoCode = await PromoCode.findByIdAndDelete(id);

    if (!promoCode) {
      return res.status(404).json({ message: "Promo code not found" });
    }

    res.json({ message: "Promo code deleted successfully" });
  } catch (error: any) {
    console.error("Error deleting promo code:", error);
    res.status(500).json({
      message: "Failed to delete promo code",
      error: error.message,
    });
  }
});

export default router;

