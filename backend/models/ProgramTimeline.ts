import mongoose, { Document, Schema } from "mongoose";

export interface IPhase {
  name: string; // e.g., "Application Period", "Proposal Submission", "Coding Period"
  start_date: Date;
  end_date: Date;
  description?: string;
}

export interface IProgramTimeline extends Document {
  program: "GSoC" | "LFX" | "SoB" | "ESoC";
  year: number;
  phases: IPhase[];
  application_url?: string;
  official_url?: string;
  is_active: boolean; // Dynamically calculated based on phase dates (stored for caching, but recalculated on API calls)
  createdAt: Date;
  updatedAt: Date;
}

const PhaseSchema = new Schema<IPhase>({
  name: { type: String, required: true },
  start_date: { type: Date, required: true },
  end_date: { type: Date, required: true },
  description: String,
});

const ProgramTimelineSchema = new Schema<IProgramTimeline>(
  {
    program: {
      type: String,
      enum: ["GSoC", "LFX", "SoB", "ESoC"],
      required: true,
    },
    year: { type: Number, required: true },
    phases: [PhaseSchema],
    application_url: String,
    official_url: String,
    is_active: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient queries
ProgramTimelineSchema.index({ program: 1, year: 1 }, { unique: true });
ProgramTimelineSchema.index({ is_active: 1 });

export default mongoose.model<IProgramTimeline>(
  "ProgramTimeline",
  ProgramTimelineSchema
);

