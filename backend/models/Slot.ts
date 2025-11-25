import mongoose, { Document, Schema } from "mongoose";

export interface ISlot extends Document {
  mentorId: mongoose.Types.ObjectId;
  startTime: Date;
  endTime: Date;
  isBooked: boolean;
  sessionId?: mongoose.Types.ObjectId; // Reference to session if booked
  createdAt: Date;
  updatedAt: Date;
}

const slotSchema = new Schema<ISlot>(
  {
    mentorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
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
    isBooked: {
      type: Boolean,
      default: false,
    },
    sessionId: {
      type: Schema.Types.ObjectId,
      ref: "Session",
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
slotSchema.index({ mentorId: 1, startTime: 1 });
slotSchema.index({ isBooked: 1 });
slotSchema.index({ startTime: 1, endTime: 1 });

// Ensure endTime is after startTime
slotSchema.pre("save", function (next) {
  if (this.endTime <= this.startTime) {
    return next(new Error("End time must be after start time"));
  }
  next();
});

export default mongoose.model<ISlot>("Slot", slotSchema);

