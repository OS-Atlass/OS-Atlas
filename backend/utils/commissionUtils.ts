import CommissionConfig from "../models/CommissionConfig.js";
import { paiseToRupees, rupeesToPaise } from "./razorpayUtils.js";

/**
 * Calculate commission for a service payment
 * @param amount Amount paid by student (in paise)
 * @returns Object with commission and mentorReceives (both in paise)
 */
export async function calculateCommission(amount: number): Promise<{
  commission: number;
  mentorReceives: number;
}> {
  try {
    // Get active commission config
    const config = await CommissionConfig.findOne({ isActive: true });

    if (!config) {
      // Default to 10% if no config found
      console.warn("No active commission config found, using default 10%");
      const commission = Math.round(amount * 0.1);
      return {
        commission,
        mentorReceives: amount - commission,
      };
    }

    let commission: number;

    if (config.type === "percentage") {
      // Percentage-based commission
      commission = Math.round((amount * config.value) / 100);
    } else {
      // Flat commission
      commission = config.value;
    }

    const mentorReceives = amount - commission;

    return {
      commission,
      mentorReceives,
    };
  } catch (error) {
    console.error("Error calculating commission:", error);
    // Fallback to 10%
    const commission = Math.round(amount * 0.1);
    return {
      commission,
      mentorReceives: amount - commission,
    };
  }
}

/**
 * Initialize default commission config if none exists
 */
export async function initializeCommissionConfig(): Promise<void> {
  try {
    const existing = await CommissionConfig.findOne({ isActive: true });
    if (!existing) {
      await CommissionConfig.create({
        type: "percentage",
        value: 10, // 10% default
        isActive: true,
      });
      console.log("✅ Default commission config initialized (10%)");
    }
  } catch (error) {
    console.error("Error initializing commission config:", error);
  }
}

