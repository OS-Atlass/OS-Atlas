import mongoose, { Document, Schema } from "mongoose";

export interface IUser extends Document {
  githubId: string;
  username: string;
  avatar: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    githubId: { type: String, required: true, unique: true },
    username: { type: String, required: true },
    avatar: { type: String, required: true },
    email: { type: String, default: "" },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IUser>("User", userSchema);

