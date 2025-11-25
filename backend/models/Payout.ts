import mongoose, { Document, Schema } from "mongoose";

export interface IPayout extends Document {
  mentorId: mongoose.Types.ObjectId;
  amount: number; // Amount to be paid to mentor (in paise)
  status: "pending" | "completed" | "failed";
  paymentId?: mongoose.Types.ObjectId; // Reference to Payment that generated this payout
  notes?: string;
  processedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const payoutSchema = new Schema<IPayout>(
  {
    mentorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "completed", "failed"],
      default: "pending",
      index: true,
    },
    paymentId: {
      type: Schema.Types.ObjectId,
      ref: "Payment",
    },
    notes: {
      type: String,
    },
    processedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes
payoutSchema.index({ mentorId: 1, status: 1 });
payoutSchema.index({ status: 1, createdAt: 1 });

export default mongoose.model<IPayout>("Payout", payoutSchema);

