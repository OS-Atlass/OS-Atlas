import mongoose, { Document, Schema } from "mongoose";

export interface IMentorApplication extends Document {
  // Personal Information
  email: string; // Email from registration form (before account creation)
  fullName: string;

  // Education Details
  collegeName?: string;
  degree?: string;
  year?: string;
  major?: string;

  // Experience & Links
  experience: string;
  openSourceContributions?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  resumePath?: string; // Path to uploaded resume file

  // Additional Information
  bio?: string;
  expertise?: string[];
  whyMentor?: string;
  weeklyAvailability?: string;
  additionalInfo?: string;

  // Account creation (after approval)
  userId?: mongoose.Types.ObjectId; // Created after approval
  generatedPassword?: string; // Temporary password sent to mentor

  // Review & Status
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  reviewNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const mentorApplicationSchema = new Schema<IMentorApplication>(
  {
    // Personal Information
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    fullName: {
      type: String,
      required: true,
    },

    // Education Details
    collegeName: String,
    degree: String,
    year: String,
    major: String,

    // Experience & Links
    experience: {
      type: String,
      required: true,
    },
    openSourceContributions: String,
    githubUrl: String,
    linkedinUrl: String,
    resumePath: String, // Path to uploaded resume file

    // Additional Information
    bio: String,
    expertise: {
      type: [String],
      default: [],
    },
    whyMentor: String,
    weeklyAvailability: String,
    additionalInfo: String,

    // Account creation (after approval)
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      sparse: true, // Allow null, but ensure uniqueness when set
    },
    generatedPassword: {
      type: String,
      select: false, // Don't return in queries by default
    },

    // Review & Status
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    reviewedAt: Date,
    reviewNotes: String,
  },
  {
    timestamps: true,
  }
);

// Indexes
mentorApplicationSchema.index({ email: 1 });
mentorApplicationSchema.index({ userId: 1 }, { sparse: true }); // Sparse index to match sparse field
mentorApplicationSchema.index({ status: 1 });
mentorApplicationSchema.index({ createdAt: -1 });

export default mongoose.model<IMentorApplication>("MentorApplication", mentorApplicationSchema);
