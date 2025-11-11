import mongoose, { Document, Schema } from "mongoose";

export interface IUser extends Document {
  githubId?: string;
  googleId?: string;
  username: string;
  avatar: string;
  email: string;
  provider: "github" | "google";
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    githubId: { type: String, sparse: true, unique: true },
    googleId: { type: String, sparse: true, unique: true },
    username: { type: String, required: true },
    avatar: { type: String, required: true },
    email: { type: String, default: "" },
    provider: { type: String, enum: ["github", "google"], required: true },
  },
  {
    timestamps: true,
  }
);

// Compound index to ensure unique provider + id combination
userSchema.index({ githubId: 1 }, { sparse: true, unique: true });
userSchema.index({ googleId: 1 }, { sparse: true, unique: true });

export default mongoose.model<IUser>("User", userSchema);
