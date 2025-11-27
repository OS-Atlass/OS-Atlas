import mongoose, { Document, Schema } from "mongoose";

export interface IBugReport extends Document {
  title: string;
  description: string;
  stepsToReproduce?: string;
  expectedBehavior?: string;
  actualBehavior?: string;
  browserInfo?: string;
  osInfo?: string;
  priority: "low" | "medium" | "high" | "critical";
  category: "ui" | "functionality" | "performance" | "security" | "other";
  status: "pending" | "approved" | "in_progress" | "resolved" | "closed" | "rejected";
  userId: mongoose.Types.ObjectId;
  adminId?: mongoose.Types.ObjectId; // Admin who handled the report
  githubIssueNumber?: number; // GitHub issue number if created
  githubIssueUrl?: string; // GitHub issue URL
  adminNotes?: string;
  attachments?: string[]; // File paths for screenshots/attachments
  createdAt: Date;
  updatedAt: Date;
  approvedAt?: Date;
  resolvedAt?: Date;
  closedAt?: Date;
}

const bugReportSchema = new Schema<IBugReport>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    stepsToReproduce: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    expectedBehavior: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    actualBehavior: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    browserInfo: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    osInfo: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    category: {
      type: String,
      enum: ["ui", "functionality", "performance", "security", "other"],
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "in_progress", "resolved", "closed", "rejected"],
      default: "pending",
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    adminId: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
    },
    githubIssueNumber: {
      type: Number,
    },
    githubIssueUrl: {
      type: String,
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    attachments: [
      {
        type: String,
      },
    ],
    approvedAt: {
      type: Date,
    },
    resolvedAt: {
      type: Date,
    },
    closedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient queries
bugReportSchema.index({ userId: 1, createdAt: -1 });
bugReportSchema.index({ status: 1, createdAt: -1 });
bugReportSchema.index({ priority: 1, status: 1 });
bugReportSchema.index({ githubIssueNumber: 1 });

export default mongoose.model<IBugReport>("BugReport", bugReportSchema);
