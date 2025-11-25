import mongoose, { Document, Schema } from "mongoose";

export interface IBugReport extends Document {
  title: string;
  description: string;
  stepsToReproduce?: string;
  expectedBehavior?: string;
  actualBehavior?: string;
  browserInfo: string;
  deviceInfo: string;
  additionalInfo?: string;
  attachments?: {
    url: string;
    label: string;
    type: "image" | "video";
  }[];
  url?: string; // Page URL where bug occurred
  status: "pending" | "in_progress" | "resolved" | "rejected";
  priority?: "low" | "medium" | "high" | "critical";
  submittedBy: mongoose.Types.ObjectId; // User who submitted
  reviewedBy?: mongoose.Types.ObjectId; // Admin who reviewed
  reviewedAt?: Date;
  reviewNotes?: string; // Admin notes
  resolutionNotes?: string; // Notes when resolving
  createdAt: Date;
  updatedAt: Date;
}

const bugReportSchema = new Schema<IBugReport>(
  {
    title: {
      type: String,
      required: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      maxlength: 2000,
    },
    stepsToReproduce: {
      type: String,
      maxlength: 1000,
    },
    expectedBehavior: {
      type: String,
      maxlength: 500,
    },
    actualBehavior: {
      type: String,
      maxlength: 500,
    },
    browserInfo: {
      type: String,
      required: true,
    },
    deviceInfo: {
      type: String,
      required: true,
    },
    additionalInfo: {
      type: String,
      maxlength: 1000,
    },
    attachments: [
      {
        url: String,
        label: String,
        type: {
          type: String,
          enum: ["image", "video"],
        },
      },
    ],
    url: String,
    status: {
      type: String,
      enum: ["pending", "in_progress", "resolved", "rejected"],
      default: "pending",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    submittedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    reviewedAt: Date,
    reviewNotes: String,
    resolutionNotes: String,
  },
  {
    timestamps: true,
  }
);

// Indexes
bugReportSchema.index({ status: 1, createdAt: -1 });
bugReportSchema.index({ submittedBy: 1 });
bugReportSchema.index({ priority: 1, status: 1 });

export default mongoose.model<IBugReport>("BugReport", bugReportSchema);
