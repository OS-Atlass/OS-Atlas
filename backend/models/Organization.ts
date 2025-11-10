import mongoose, { Document, Schema } from "mongoose";

export interface IProject {
  title: string;
  short_description?: string;
  description?: string;
  student_name?: string;
  code_url?: string;
  proposal_id?: string;
  project_url?: string;
}

export interface IYearData {
  projects_url: string;
  num_projects: number;
  projects: IProject[];
}

export interface IParticipation {
  program: "GSoC" | "LFX" | "SoB" | "ESoC";
  years: number[];
  yearData?: Record<number, IYearData>;
}

export interface IOrganization extends Document {
  name: string;
  slug: string;
  url: string;
  image_url?: string;
  image_background_color?: string;
  description: string;
  category: string;
  topics: string[];
  technologies: string[];
  participation: IParticipation[];
  irc_channel?: string;
  contact_email?: string;
  mailing_list?: string;
  twitter_url?: string;
  blog_url?: string;
  facebook_url?: string;
  ideas_url?: string;
  guide_url?: string;
  github_url?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>({
  title: { type: String, required: true },
  short_description: String,
  description: String,
  student_name: String,
  code_url: String,
  proposal_id: String,
  project_url: String,
});

const YearDataSchema = new Schema<IYearData>({
  projects_url: { type: String, required: true },
  num_projects: { type: Number, default: 0 },
  projects: [ProjectSchema],
});

const ParticipationSchema = new Schema<IParticipation>({
  program: {
    type: String,
    enum: ["GSoC", "LFX", "SoB", "ESoC"],
    required: true,
  },
  years: [Number],
  yearData: {
    type: Map,
    of: YearDataSchema,
    default: {},
  },
});

const OrganizationSchema = new Schema<IOrganization>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    url: { type: String, required: true },
    image_url: String,
    image_background_color: String,
    description: { type: String, required: true },
    category: { type: String, required: true },
    topics: [String],
    technologies: [String],
    participation: [ParticipationSchema],
    irc_channel: String,
    contact_email: String,
    mailing_list: String,
    twitter_url: String,
    blog_url: String,
    facebook_url: String,
    ideas_url: String,
    guide_url: String,
    github_url: String,
  },
  {
    timestamps: true,
  }
);

// Create indexes for better query performance
OrganizationSchema.index({ name: "text", description: "text" });
OrganizationSchema.index({ name: 1 }); // For sorting
OrganizationSchema.index({ category: 1 });
OrganizationSchema.index({ "participation.program": 1 });
OrganizationSchema.index({ "participation.years": 1 });
OrganizationSchema.index({ technologies: 1 });
OrganizationSchema.index({ topics: 1 });
// Compound indexes for common query patterns
OrganizationSchema.index({ "participation.program": 1, "participation.years": 1 });
OrganizationSchema.index({ category: 1, "participation.program": 1 });

export default mongoose.model<IOrganization>("Organization", OrganizationSchema);

