import mongoose, { Document, Schema } from "mongoose";

export interface IMentorApplication extends Document {
  // Personal Information
  email: string; // Email from registration form (before account creation)
  fullName: string;

  // Details Object
  details?: {
    college?: string;
    degree?: string;
    year?: string;
    major?: string;
    company?: string;
    role?: string;
  };

  // Tech Stack
  techStack?: string[];

  // Experience & Links
  experience?: string;
  openSourceContributions?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  resumeUrl?: string;
  proposalUrl?: string;

  // Additional Information
  bio?: string;
  expertise?: string[]; // Legacy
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

    // Flexible Details Object (matches screenshot)
    details: {
      college: String,
      degree: String,
      year: String,
      major: String,
      company: String,
      role: String,
    },

    // Tech Stack (matches screenshot)
    techStack: {
      type: [String],
      default: [],
    },

    // Experience & Links
    experience: {
      type: String,
      required: false, // Relaxing requirement as data might be in 'details' or loose
    },
    openSourceContributions: String,

    // Links (matches screenshot)
    githubUrl: String,
    linkedinUrl: String,
    resumeUrl: String, // Changed from resumePath
    proposalUrl: String,

    // Additional Information
    bio: String,
    expertise: {
      // Keeping for backward compatibility or if used elsewhere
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
      sparse: true,
    },
    generatedPassword: {
      type: String,
      select: false,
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
    strict: false, // Allow other fields to exist without strict schema validation
  }
);

// Indexes
mentorApplicationSchema.index({ email: 1 });
mentorApplicationSchema.index({ userId: 1 }, { sparse: true }); // Sparse index to match sparse field
mentorApplicationSchema.index({ status: 1 });
mentorApplicationSchema.index({ createdAt: -1 });

export default mongoose.model<IMentorApplication>("MentorApplication", mentorApplicationSchema);
