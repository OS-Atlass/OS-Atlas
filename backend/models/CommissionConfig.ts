import mongoose, { Document, Schema } from "mongoose";

export interface ICommissionConfig extends Document {
  type: "percentage" | "flat";
  value: number; // Percentage (0-100) or flat amount in paise
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const commissionConfigSchema = new Schema<ICommissionConfig>(
  {
    type: {
      type: String,
      enum: ["percentage", "flat"],
      required: true,
      default: "percentage",
    },
    value: {
      type: Number,
      required: true,
      default: 10, // 10% default commission
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Ensure only one active commission config exists
commissionConfigSchema.index(
  { isActive: 1 },
  { unique: true, partialFilterExpression: { isActive: true } }
);

export default mongoose.model<ICommissionConfig>("CommissionConfig", commissionConfigSchema);
