import PromoCode from "../models/PromoCode.js";
import { paiseToRupees, rupeesToPaise } from "./razorpayUtils.js";
import crypto from "crypto";

export interface DiscountResult {
  isValid: boolean;
  discountAmount: number; // in paise
  finalAmount: number; // in paise
  error?: string;
  promoCode?: any;
}

/**
 * Validate and calculate discount for a promo code
 */
export async function validateAndApplyPromoCode(
  code: string,
  amount: number, // in paise
  paymentType: "subscription" | "mentor_listing" | "service"
): Promise<DiscountResult> {
  try {
    // Find active promo code
    const codeUpper = code.toUpperCase().trim();
    console.log("Looking for promo code:", codeUpper);
    const promoCode = await PromoCode.findOne({
      code: codeUpper,
      isActive: true,
    });
    console.log("Found promo code:", promoCode ? promoCode.code : "NOT FOUND");

    if (!promoCode) {
      return {
        isValid: false,
        discountAmount: 0,
        finalAmount: amount,
        error: "Invalid promo code",
      };
    }

    // Check if code is within validity period
    const now = new Date();
    if (now < promoCode.validFrom || now > promoCode.validUntil) {
      return {
        isValid: false,
        discountAmount: 0,
        finalAmount: amount,
        error: "Promo code has expired or is not yet valid",
      };
    }

    // Check usage limit
    if (promoCode.usageLimit && promoCode.usedCount >= promoCode.usageLimit) {
      return {
        isValid: false,
        discountAmount: 0,
        finalAmount: amount,
        error: "Promo code usage limit reached",
      };
    }

    // Check if applicable to payment type
    const applicableKey = paymentType === "mentor_listing" ? "mentor_listing" : paymentType;
    if (
      !promoCode.applicableTo ||
      !promoCode.applicableTo[applicableKey as keyof typeof promoCode.applicableTo]
    ) {
      return {
        isValid: false,
        discountAmount: 0,
        finalAmount: amount,
        error: `Promo code is not applicable to ${paymentType} payments`,
      };
    }

    // Check minimum amount
    if (promoCode.minAmount && amount < promoCode.minAmount) {
      return {
        isValid: false,
        discountAmount: 0,
        finalAmount: amount,
        error: `Minimum order amount of ₹${paiseToRupees(promoCode.minAmount)} required`,
      };
    }

    // Calculate discount
    let discountAmount = 0;
    if (promoCode.discountType === "percentage") {
      discountAmount = Math.round((amount * promoCode.discountValue) / 100);
      // Apply max discount limit if set
      if (promoCode.maxDiscount && discountAmount > promoCode.maxDiscount) {
        discountAmount = promoCode.maxDiscount;
      }
    } else {
      // Fixed discount
      discountAmount = promoCode.discountValue;
      // Don't allow discount to exceed order amount
      if (discountAmount > amount) {
        discountAmount = amount;
      }
    }

    const finalAmount = Math.max(0, amount - discountAmount);

    return {
      isValid: true,
      discountAmount,
      finalAmount,
      promoCode: {
        _id: promoCode._id,
        code: promoCode.code,
        discountType: promoCode.discountType,
        discountValue: promoCode.discountValue,
      },
    };
  } catch (error: any) {
    console.error("Error validating promo code:", error);
    return {
      isValid: false,
      discountAmount: 0,
      finalAmount: amount,
      error: "Failed to validate promo code",
    };
  }
}

/**
 * Increment usage count for a promo code
 */
export async function incrementPromoCodeUsage(codeId: string): Promise<void> {
  try {
    await PromoCode.findByIdAndUpdate(codeId, {
      $inc: { usedCount: 1 },
    });
  } catch (error) {
    console.error("Error incrementing promo code usage:", error);
  }
}

/**
 * Generate a unique promo code
 * Format: TEAM-XXXX-XXXX (e.g., TEAM-A3B7-C9D2)
 */
export async function generateUniquePromoCode(): Promise<string> {
  let code: string = "";
  let isUnique = false;
  let attempts = 0;
  const maxAttempts = 10;

  while (!isUnique && attempts < maxAttempts) {
    // Generate random alphanumeric code
    const randomBytes = crypto.randomBytes(4);
    const part1 = randomBytes.slice(0, 2).toString("hex").toUpperCase().substring(0, 4);
    const part2 = randomBytes.slice(2, 4).toString("hex").toUpperCase().substring(0, 4);
    code = `TEAM-${part1}-${part2}`;

    // Check if code already exists
    const existing = await PromoCode.findOne({ code });
    if (!existing) {
      isUnique = true;
    }
    attempts++;
  }

  if (!isUnique || !code) {
    throw new Error("Failed to generate unique promo code after multiple attempts");
  }

  return code;
}

/**
 * Create a promo code for team member subscription
 * This creates a 100% discount code worth the individual plan price
 */
export async function createTeamMemberPromoCode(
  individualPlanPrice: number, // in paise
  planType: "pro" | "premium",
  duration: "monthly" | "quarterly" | "half-yearly",
  validUntil: Date
): Promise<string> {
  const code = await generateUniquePromoCode();

  // Create promo code with 100% discount (fixed discount equal to plan price)
  const promoCode = await PromoCode.create({
    code,
    description: `Team subscription promo code for ${planType} ${duration} plan`,
    discountType: "fixed",
    discountValue: individualPlanPrice, // Full discount
    validFrom: new Date(),
    validUntil,
    usageLimit: 1, // Can only be used once
    usedCount: 0,
    applicableTo: {
      subscription: true,
      mentor_listing: false,
      service: false,
    },
    isActive: true,
  });

  return code;
}
