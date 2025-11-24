import mongoose, { Document, Schema } from "mongoose";

export interface IMentorshipSession extends Document {
  studentId: string; // MongoDB User ID
  mentorId: string; // MongoDB User ID
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "COMPLETED" | "CANCELLED";
  requestedDate: Date;
  requestedTime: string; // e.g., "10:00 AM", "2:00 PM"
  duration: number; // in minutes, default 60
  meetingLink?: string; // Shared when accepted
  topic?: string; // What the student wants to discuss
  notes?: string; // Mentor's notes
  createdAt: Date;
  updatedAt: Date;
}

const mentorshipSessionSchema = new Schema<IMentorshipSession>(
  {
    studentId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    mentorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["PENDING", "ACCEPTED", "REJECTED", "COMPLETED", "CANCELLED"],
      default: "PENDING",
    },
    requestedDate: {
      type: Date,
      required: true,
    },
    requestedTime: {
      type: String,
      required: true,
    },
    duration: {
      type: Number,
      default: 60, // 60 minutes default
    },
    meetingLink: {
      type: String,
      trim: true,
    },
    topic: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Create indexes
mentorshipSessionSchema.index({ studentId: 1, status: 1 });
mentorshipSessionSchema.index({ mentorId: 1, status: 1 });
mentorshipSessionSchema.index({ requestedDate: 1 });
mentorshipSessionSchema.index({ status: 1 });

export default mongoose.model<IMentorshipSession>(
  "MentorshipSession",
  mentorshipSessionSchema
);

