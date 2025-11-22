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
      "alert_added",
      "admin_login",
      "suggestion_approved",
      "suggestion_rejected",
      "wishlist_add",
      "wishlist_remove",
      "alert_created",
      "alert_deleted",
      "profile_updated",
      "project_submitted",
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

const Activity = mongoose.model("Activity", activitySchema);

export default Activity;
