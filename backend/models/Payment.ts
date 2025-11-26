import mongoose, { Document, Schema } from "mongoose";

export interface IPayment extends Document {
  userId: mongoose.Types.ObjectId;
  type: "subscription" | "mentor_listing" | "service";
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  amount: number; // Amount paid by student/user
  commission?: number; // Platform commission (for service payments)
  mentorReceives?: number; // Amount mentor receives (for service payments)
  metadata?: {
    mentorId?: mongoose.Types.ObjectId;
    serviceId?: string;
    planType?: "pro" | "premium"; // For subscriptions
    duration?: "monthly" | "quarterly" | "half-yearly"; // For subscriptions
    isUpgrade?: boolean; // For subscription upgrades
    currentPlan?: "pro" | "premium"; // Current plan before upgrade
    teamSize?: number; // For team subscriptions
    teamMemberEmails?: string[]; // Email addresses of team members (excluding buyer)
    generatedPromoCodes?: Array<{
      email: string;
      promoCode: string;
      promoCodeId: mongoose.Types.ObjectId;
    }>; // Generated promo codes for team members
  };
  promoCode?: {
    code: string;
    discountAmount: number; // in paise
    promoCodeId?: mongoose.Types.ObjectId;
  };
  originalAmount?: number; // Original amount before discount (in paise)
  status: "pending" | "success" | "failed" | "refunded";
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["subscription", "mentor_listing", "service"],
      required: true,
      index: true,
    },
    razorpayOrderId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    razorpayPaymentId: {
      type: String,
      sparse: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    commission: {
      type: Number,
      default: 0,
    },
    mentorReceives: {
      type: Number,
      default: 0,
    },
    metadata: {
      mentorId: {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
      serviceId: String,
      planType: {
        type: String,
        enum: ["pro", "premium"],
      },
      duration: {
        type: String,
        enum: ["monthly", "quarterly", "half-yearly"],
      },
      isUpgrade: Boolean,
      teamSize: Number, // For team subscriptions
      teamMemberEmails: [String], // Email addresses of team members
      generatedPromoCodes: [
        {
          email: String,
          promoCode: String,
          promoCodeId: {
            type: Schema.Types.ObjectId,
            ref: "PromoCode",
          },
        },
      ], // Generated promo codes for team members
    },
    promoCode: {
      code: String,
      discountAmount: Number,
      promoCodeId: {
        type: Schema.Types.ObjectId,
        ref: "PromoCode",
      },
    },
    originalAmount: Number,
    status: {
      type: String,
      enum: ["pending", "success", "failed", "refunded"],
      default: "pending",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for common queries
paymentSchema.index({ userId: 1, status: 1 });
paymentSchema.index({ type: 1, status: 1 });
paymentSchema.index({ "metadata.mentorId": 1, status: 1 });

export default mongoose.model<IPayment>("Payment", paymentSchema);
