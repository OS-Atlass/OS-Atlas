import mongoose, { Document, Schema } from "mongoose";

export interface IPromoCode extends Document {
  code: string; // Unique promo code
  description?: string;
  discountType: "percentage" | "fixed"; // Percentage or fixed amount discount
  discountValue: number; // Percentage (0-100) or fixed amount in paise
  minAmount?: number; // Minimum order amount in paise (optional)
  maxDiscount?: number; // Maximum discount in paise (for percentage discounts)
  validFrom: Date;
  validUntil: Date;
  usageLimit?: number; // Total number of times this code can be used
  usedCount: number; // Number of times already used
  applicableTo: {
    subscription?: boolean;
    mentor_listing?: boolean;
    service?: boolean;
  };
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PromoCodeSchema = new Schema<IPromoCode>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
    },
    discountType: {
      type: String,
      enum: ["percentage", "fixed"],
      required: true,
    },
    discountValue: {
      type: Number,
      required: true,
      min: 0,
    },
    minAmount: {
      type: Number,
      min: 0,
    },
    maxDiscount: {
      type: Number,
      min: 0,
    },
    validFrom: {
      type: Date,
      required: true,
      default: Date.now,
    },
    validUntil: {
      type: Date,
      required: true,
    },
    usageLimit: {
      type: Number,
      min: 1,
    },
    usedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    applicableTo: {
      subscription: {
        type: Boolean,
        default: true,
      },
      mentor_listing: {
        type: Boolean,
        default: true,
      },
      service: {
        type: Boolean,
        default: true,
      },
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

// Index for active promo codes
PromoCodeSchema.index({ code: 1, isActive: 1 });
PromoCodeSchema.index({ validFrom: 1, validUntil: 1 });

export default mongoose.model<IPromoCode>("PromoCode", PromoCodeSchema);

