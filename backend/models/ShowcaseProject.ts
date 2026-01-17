import mongoose, { Document, Schema } from "mongoose";

export interface IShowcaseProject extends Document {
  projectName: string;
  studentName: string;
  studentEmail?: string;
  organization: mongoose.Types.ObjectId | string; // Can be ObjectId or slug
  organizationName: string;
  program: "GSoC" | "LFX" | "SoB" | "ESoC";
  year: number;
  description: string;
  proposalUrl: string; // PDF or link to proposal
  projectUrl: string; // GitHub or project link
  codeUrl: string; // GitHub repository
  tags?: string[]; // Technologies used
  status: "draft" | "pending" | "approved" | "rejected" | "changes_requested";
  reviewNotes?: string;
  revisionCount: number;
  submittedBy?: mongoose.Types.ObjectId; // User who submitted
  approvedBy?: mongoose.Types.ObjectId; // Admin who approved
  approvedAt?: Date;
  assignedMentor?: mongoose.Types.ObjectId; // Mentor assigned to review
  assignedAt?: Date;
  history?: {
    status: string;
    reviewNotes?: string;
    updatedBy: mongoose.Types.ObjectId;
    updatedAt: Date;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const showcaseProjectSchema = new Schema<IShowcaseProject>(
  {
    projectName: {
      type: String,
      required: true,
    },
    studentName: {
      type: String,
      required: true,
    },
    studentEmail: String,
    organization: {
      type: Schema.Types.Mixed, // Can be ObjectId or String (slug)
      required: true,
    },
    organizationName: {
      type: String,
      required: true,
    },
    program: {
      type: String,
      enum: ["GSoC", "LFX", "SoB", "ESoC"],
      required: true,
    },
    year: {
      type: Number,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    proposalUrl: {
      type: String,
      required: true,
    },
    projectUrl: {
      type: String,
      required: true,
    },
    codeUrl: {
      type: String,
      required: true,
    },
    tags: [String],
    status: {
      type: String,
      enum: ["draft", "pending", "approved", "rejected", "changes_requested"],
      default: "draft",
    },
    reviewNotes: String,
    revisionCount: {
      type: Number,
      default: 0,
    },
    submittedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    approvedAt: Date,
    assignedMentor: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    assignedAt: Date,
    history: [
      {
        status: String,
        reviewNotes: String,
        updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Indexes
showcaseProjectSchema.index({ status: 1, year: -1 });
showcaseProjectSchema.index({ program: 1, year: -1 });
showcaseProjectSchema.index({ organization: 1 });
showcaseProjectSchema.index({ submittedBy: 1 });
showcaseProjectSchema.index({ assignedMentor: 1 });

export default mongoose.model<IShowcaseProject>("ShowcaseProject", showcaseProjectSchema);
