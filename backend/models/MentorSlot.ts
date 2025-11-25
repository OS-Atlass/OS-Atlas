import mongoose, { Document, Schema } from "mongoose";

export interface IMentorSlot extends Document {
  mentorId: string; // MongoDB User ID
  date: Date; // Date of the slot
  startTime: string; // e.g., "10:00 AM"
  endTime: string; // e.g., "11:00 AM"
  duration: number; // in minutes
  isAvailable: boolean; // True if slot is available for booking
  bookedBy?: string; // Student ID if booked
  createdAt: Date;
  updatedAt: Date;
}

const mentorSlotSchema = new Schema<IMentorSlot>(
  {
    mentorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    startTime: {
      type: String,
      required: true,
    },
    endTime: {
      type: String,
      required: true,
    },
    duration: {
      type: Number,
      default: 60, // 60 minutes default
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    bookedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

// Create indexes
mentorSlotSchema.index({ mentorId: 1, date: 1 });
mentorSlotSchema.index({ mentorId: 1, isAvailable: 1 });
mentorSlotSchema.index({ date: 1, isAvailable: 1 });

export default mongoose.model<IMentorSlot>("MentorSlot", mentorSlotSchema);

