import mongoose, { Document, Schema } from "mongoose";

export interface IEmailAlert extends Document {
  user: mongoose.Types.ObjectId;
  email: string;
  alertType: "program_announcement" | "new_mentorship" | "application_reminder";
  program?: "GSoC" | "LFX" | "SoB" | "ESoC";
  technology?: string; // For technology-based alerts
  year?: number; // For program announcements
  reminderDaysBefore?: number; // For application reminders (e.g., 7 for one week before)
  isActive: boolean;
  lastSent?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const emailAlertSchema = new Schema<IEmailAlert>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
    },
    alertType: {
      type: String,
      enum: ["program_announcement", "new_mentorship", "application_reminder"],
      required: true,
    },
    program: {
      type: String,
      enum: ["GSoC", "LFX", "SoB", "ESoC"],
    },
    technology: String,
    year: Number,
    reminderDaysBefore: Number,
    isActive: {
      type: Boolean,
      default: true,
    },
    lastSent: Date,
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient queries
emailAlertSchema.index({ user: 1, alertType: 1 });
emailAlertSchema.index({ email: 1, isActive: 1 });
emailAlertSchema.index({ program: 1, year: 1, isActive: 1 });
emailAlertSchema.index({ technology: 1, isActive: 1 });

export default mongoose.model<IEmailAlert>("EmailAlert", emailAlertSchema);

