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

export interface IMentorProfile {
  timezone?: string; // e.g., "UTC-8", "UTC+5:30"
  availability?: string[]; // e.g., ["Available Weekends", "Responds within 24h"]
  languages?: string[]; // e.g., ["English", "Spanish", "Hindi"]
}

export interface ICommunityHealth {
  avg_response_time_days?: number; // Average time to first response in days
  last_commit_date?: Date;
  last_pr_merged_date?: Date;
  open_issues_count?: number;
  closed_issues_last_30_days?: number;
  contributors_count?: number;
  beginner_friendly_score?: number; // 1-5 rating
  good_first_issues_count?: number;
  has_contributing_guide?: boolean;
  has_code_of_conduct?: boolean;
  last_updated?: Date; // When these metrics were last fetched
}

export interface IProjectScope {
  sizes?: string[]; // e.g., ["175-hour", "350-hour"]
  difficulty?: "Beginner" | "Intermediate" | "Advanced" | string;
}

export interface IStipend {
  min?: number;
  max?: number;
  currency?: string; // e.g., "USD"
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
  
  // New advanced features
  contribution_types?: string[]; // ["Code", "Documentation", "Design", "Translation", "Testing", "Project Management"]
  project_scope?: IProjectScope;
  mentor_profile?: IMentorProfile;
  stipend?: IStipend;
  eligibility?: string[]; // ["Student Only", "Open to All", "Beginner-Friendly"]
  communication_channels?: string[]; // ["Discord", "Slack", "Gitter", "Zulip", "Mailing List", "IRC"]
  onboarding_tags?: string[]; // ["Has CONTRIBUTING.md", "Has CODE_OF_CONDUCT.md", "Docker-based setup"]
  community_health?: ICommunityHealth;
  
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

const MentorProfileSchema = new Schema<IMentorProfile>({
  timezone: String,
  availability: [String],
  languages: [String],
});

const CommunityHealthSchema = new Schema<ICommunityHealth>({
  avg_response_time_days: Number,
  last_commit_date: Date,
  last_pr_merged_date: Date,
  open_issues_count: Number,
  closed_issues_last_30_days: Number,
  contributors_count: Number,
  beginner_friendly_score: { type: Number, min: 1, max: 5 },
  good_first_issues_count: Number,
  has_contributing_guide: Boolean,
  has_code_of_conduct: Boolean,
  last_updated: Date,
});

const ProjectScopeSchema = new Schema<IProjectScope>({
  sizes: [String],
  difficulty: String,
});

const StipendSchema = new Schema<IStipend>({
  min: Number,
  max: Number,
  currency: { type: String, default: "USD" },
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
    
    // New advanced features
    contribution_types: [String],
    project_scope: ProjectScopeSchema,
    mentor_profile: MentorProfileSchema,
    stipend: StipendSchema,
    eligibility: [String],
    communication_channels: [String],
    onboarding_tags: [String],
    community_health: CommunityHealthSchema,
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
// New indexes for advanced features
OrganizationSchema.index({ contribution_types: 1 });
OrganizationSchema.index({ "project_scope.difficulty": 1 });
OrganizationSchema.index({ eligibility: 1 });
OrganizationSchema.index({ communication_channels: 1 });
OrganizationSchema.index({ "community_health.beginner_friendly_score": 1 });
OrganizationSchema.index({ "stipend.min": 1, "stipend.max": 1 });

export default mongoose.model<IOrganization>("Organization", OrganizationSchema);
