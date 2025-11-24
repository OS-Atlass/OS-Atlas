import mongoose, { Document, Schema } from "mongoose";

export interface IMentorApplication extends Document {
  email: string;
  fullName: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  type: "STUDENT" | "PROFESSIONAL";
  details: {
    // If Student
    college?: string;
    year?: string;
    // If Professional
    company?: string;
    role?: string;
  };
  techStack: string[];
  resumeUrl?: string;
  proposalUrl?: string; // Cover letter/proposal they submitted for the program
  proofOfWorkUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const mentorApplicationSchema = new Schema<IMentorApplication>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },
    type: {
      type: String,
      enum: ["STUDENT", "PROFESSIONAL"],
      required: true,
    },
    details: {
      college: {
        type: String,
        trim: true,
      },
      year: {
        type: String,
        trim: true,
      },
      company: {
        type: String,
        trim: true,
      },
      role: {
        type: String,
        trim: true,
      },
    },
    techStack: {
      type: [String],
      default: [],
    },
    resumeUrl: {
      type: String,
      trim: true,
    },
    proposalUrl: {
      type: String,
      trim: true,
    },
    proofOfWorkUrl: {
      type: String,
      trim: true,
    },
    githubUrl: {
      type: String,
      trim: true,
    },
    linkedinUrl: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Create indexes
mentorApplicationSchema.index({ email: 1 }, { unique: true });
mentorApplicationSchema.index({ status: 1 });
mentorApplicationSchema.index({ createdAt: -1 });

export default mongoose.model<IMentorApplication>(
  "MentorApplication",
  mentorApplicationSchema
);
