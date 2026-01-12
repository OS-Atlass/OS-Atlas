import mongoose, { Document, Schema } from "mongoose";

export interface ICommunitySuggestion extends Document {
  organization: mongoose.Types.ObjectId | string; // Organization slug or ObjectId
  organizationName: string;
  suggestionType:
    | "add_technology"
    | "add_mentor_link"
    | "add_community_chat"
    | "update_description"
    | "add_logo"
    | "update_github_link"
    | "add_other";
  field?: string; // Which field to update
  currentValue?: string; // Current value (if updating)
  suggestedValue: string; // New suggested value
  additionalInfo?: string; // Additional context
  links?: {
    url: string;
    label: string;
  }[];
  status: "pending" | "approved" | "rejected";
  submittedBy?: mongoose.Types.ObjectId; // User who submitted
  reviewedBy?: mongoose.Types.ObjectId; // Admin who reviewed
  reviewedAt?: Date;
  reviewNotes?: string; // Admin notes
  createdAt: Date;
  updatedAt: Date;
}

const communitySuggestionSchema = new Schema<ICommunitySuggestion>(
  {
    organization: {
      type: Schema.Types.Mixed, // Can be ObjectId or String (slug)
      required: true,
    },
    organizationName: {
      type: String,
      required: true,
    },
    suggestionType: {
      type: String,
      enum: [
        "add_technology",
        "add_mentor_link",
        "add_community_chat",
        "update_description",
        "add_logo",
        "update_github_link",
        "add_other",
      ],
      required: true,
    },
    field: String,
    currentValue: String,
    suggestedValue: {
      type: String,
      required: true,
    },
    additionalInfo: String,
    links: [
      {
        url: String,
        label: String,
      },
    ],
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    submittedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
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
communitySuggestionSchema.index({ organization: 1, status: 1 });
communitySuggestionSchema.index({ status: 1, createdAt: -1 });
communitySuggestionSchema.index({ submittedBy: 1 });

export default mongoose.model<ICommunitySuggestion>(
  "CommunitySuggestion",
  communitySuggestionSchema
);
