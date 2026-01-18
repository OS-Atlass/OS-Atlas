import mongoose, { Document, Schema } from "mongoose";

export interface ISession extends Document {
  mentorId: mongoose.Types.ObjectId;
  menteeId: mongoose.Types.ObjectId;
  slotId: mongoose.Types.ObjectId;
  startTime: Date;
  endTime: Date;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "COMPLETED" | "CANCELLED";
  meetingLink?: string;
  rejectionReason?: string;
  cancellationReason?: string;
  rescheduledFrom?: mongoose.Types.ObjectId; // Reference to previous session if rescheduled
  rescheduledTo?: mongoose.Types.ObjectId; // Reference to new session if rescheduled
  studentFeedback?: {
    rating: number; // 1-5
    status: "Happened" | "Mentor Missed" | "Student Issue";
    submittedAt: Date;
  };
  mentorFeedback?: {
    status: "Happened" | "Student Missed" | "Mentor Issue";
    notes?: string;
    submittedAt: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

const sessionSchema = new Schema<ISession>(
  {
    mentorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    menteeId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    slotId: {
      type: Schema.Types.ObjectId,
      ref: "Slot",
      required: true,
    },
    startTime: {
      type: Date,
      required: true,
    },
    endTime: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ["PENDING", "ACCEPTED", "REJECTED", "COMPLETED", "CANCELLED"],
      default: "PENDING",
    },
    meetingLink: String,
    rejectionReason: String,
    cancellationReason: String,
    rescheduledFrom: {
      type: Schema.Types.ObjectId,
      ref: "Session",
    },
    rescheduledTo: {
      type: Schema.Types.ObjectId,
      ref: "Session",
    },
    studentFeedback: {
      rating: Number,
      status: {
        type: String,
        enum: ["Happened", "Mentor Missed", "Student Issue"],
      },
      submittedAt: Date,
    },
    mentorFeedback: {
      status: {
        type: String,
        enum: ["Happened", "Student Missed", "Mentor Issue"],
      },
      notes: String,
      submittedAt: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
sessionSchema.index({ mentorId: 1, status: 1 });
sessionSchema.index({ menteeId: 1, status: 1 });
sessionSchema.index({ slotId: 1 });
sessionSchema.index({ startTime: 1 });
sessionSchema.index({ createdAt: -1 });

export default mongoose.model<ISession>("Session", sessionSchema);
