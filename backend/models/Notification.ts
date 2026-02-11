import mongoose, { Document, Schema } from "mongoose";

export interface INotification extends Document {
  user: mongoose.Types.ObjectId;
  type:
    | "pr_merged"
    | "pr_closed"
    | "issue_assigned"
    | "message"
    | "program_update"
    | "organization_update";
  title: string;
  message: string;
  data?: {
    organizationId?: mongoose.Types.ObjectId;
    organizationName?: string;
    repositoryUrl?: string;
    prNumber?: number;
    issueNumber?: number;
    prUrl?: string;
    issueUrl?: string;
    messageId?: string;
    senderId?: mongoose.Types.ObjectId;
    senderName?: string;
    programName?: string;
    phaseName?: string;
    year?: number;
    timelineEventType?: "start" | "end";
  };
  isRead: boolean;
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
      required: true,
      enum: [
        "pr_merged",
        "pr_closed",
        "issue_assigned",
        "message",
        "program_update",
        "organization_update",
      ],
      index: true,
    },
    title: {
      type: String,
      required: true,
      maxlength: 200,
    },
    message: {
      type: String,
      required: true,
      maxlength: 1000,
    },
    data: {
      organizationId: {
        type: Schema.Types.ObjectId,
        ref: "Organization",
      },
      organizationName: String,
      repositoryUrl: String,
      prNumber: Number,
      issueNumber: Number,
      prUrl: String,
      issueUrl: String,
      messageId: String,
      senderId: {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
      senderName: String,
      programName: String,
      phaseName: String,
      year: Number,
      timelineEventType: String, // 'start' or 'end'
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for efficient queries
notificationSchema.index({ user: 1, createdAt: -1 }); // For user's notifications timeline
notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 }); // For unread notifications
notificationSchema.index({ user: 1, type: 1, createdAt: -1 }); // For filtering by type

// TTL index to automatically delete old notifications after 90 days
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 });

const Notification = mongoose.model<INotification>("Notification", notificationSchema);

export default Notification;
