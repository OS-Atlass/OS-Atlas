import mongoose, { Document, Schema } from "mongoose";

export type NotificationType =
  | "alert"
  | "upcoming_program"
  | "pr_merged"
  | "pr_opened"
  | "pr_closed"
  | "issue_opened"
  | "issue_closed"
  | "issue_assigned"
  | "program_announcement"
  | "application_reminder"
  | "system"
  | "other";

export interface INotification extends Document {
  user: mongoose.Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  link?: string; // Optional link to related resource
  metadata?: {
    // Flexible metadata for different notification types
    program?: "GSoC" | "LFX" | "SoB" | "ESoC";
    year?: number;
    prNumber?: number;
    repoName?: string;
    orgName?: string;
    issueNumber?: number;
    alertId?: mongoose.Types.ObjectId;
    activityId?: mongoose.Types.ObjectId;
    [key: string]: any; // Allow additional metadata
  };
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "alert",
        "upcoming_program",
        "pr_merged",
        "pr_opened",
        "pr_closed",
        "issue_opened",
        "issue_closed",
        "issue_assigned",
        "program_announcement",
        "application_reminder",
        "system",
        "other",
      ],
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    link: String,
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: Date,
  },
  {
    timestamps: true,
  }
);

// Compound indexes for efficient queries
notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ user: 1, type: 1, createdAt: -1 });
notificationSchema.index({ user: 1, createdAt: -1 });

// TTL index to automatically delete old read notifications after 90 days
notificationSchema.index(
  { readAt: 1 },
  { expireAfterSeconds: 7776000, partialFilterExpression: { isRead: true } }
);

export default mongoose.model<INotification>("Notification", notificationSchema);
