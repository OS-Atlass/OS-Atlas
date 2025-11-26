import mongoose from "mongoose";

const activitySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: false, // Can be null for system actions or anonymous users (if allowed)
  },
  action: {
    type: String,
    required: true,
    enum: [
      "signup",
      "login",
      "logout",
      "suggestion_created",
      "admin_login",
      "admin_created",
      "suggestion_approved",
      "suggestion_rejected",
      "wishlist_add",
      "wishlist_remove",
      "alert_created",
      "alert_deleted",
      "profile_updated",
      "project_submitted",
      "issue_opened",
      "issue_closed",
      "issue_reopened",
      "pr_opened",
      "pr_closed",
      "pr_merged",
      "pr_commented",
      "subscription_cancelled",
      "subscription_changed",
      "user_updated",
    ],
  },
  details: {
    type: String,
    required: false,
  },
  ipAddress: {
    type: String,
    required: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Indexes for common query patterns
// Compound index for user activity timelines (user + date range queries)
activitySchema.index({ user: 1, createdAt: -1 });

// Compound index for filtering by activity type with date sorting
activitySchema.index({ action: 1, createdAt: -1 });

// Single-field index for retrieving recent activities
activitySchema.index({ createdAt: -1 });

// TTL index to automatically purge old records after 90 days (7776000 seconds)
activitySchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 });

const Activity = mongoose.model("Activity", activitySchema);

export default Activity;
