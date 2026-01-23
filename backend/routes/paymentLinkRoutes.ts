import express, { Request, Response } from "express";
import { createPaymentLink } from "../controllers/paymentLinkController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * POST /api/payment-links/create
 * Create a Razorpay payment link with pre-filled amount and plan name
 */
router.post("/create", authMiddleware, createPaymentLink);

export default router;
