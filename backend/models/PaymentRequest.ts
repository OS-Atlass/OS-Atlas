import mongoose, { Document, Schema } from "mongoose";

export interface IPaymentRequest extends Document {
  userId: mongoose.Types.ObjectId;
  planKey: string; // e.g., "pro_monthly", "premium_quarterly"
  planName: string; // e.g., "Pro", "Premium"
  billingPeriod: "monthly" | "quarterly" | "halfYearly" | "7days" | "14days";
  amount: number;
  utr: string; // Unique Transaction Reference
  status: "pending" | "approved" | "rejected";
  razorpayPaymentId?: string; // If available from Razorpay
  adminNotes?: string;
  approvedBy?: mongoose.Types.ObjectId; // Admin who approved
  approvedAt?: Date;
  rejectedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const paymentRequestSchema = new Schema<IPaymentRequest>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    planKey: {
      type: String,
      required: true,
    },
    planName: {
      type: String,
      required: true,
    },
    billingPeriod: {
      type: String,
      enum: ["monthly", "quarterly", "halfYearly", "7days", "14days"],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    utr: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    razorpayPaymentId: {
      type: String,
      sparse: true,
    },
    adminNotes: {
      type: String,
    },
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
      sparse: true,
    },
    approvedAt: {
      type: Date,
    },
    rejectedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficient queries
paymentRequestSchema.index({ userId: 1, status: 1 });
paymentRequestSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model<IPaymentRequest>("PaymentRequest", paymentRequestSchema);
