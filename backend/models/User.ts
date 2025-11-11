import mongoose, { Document, Schema } from "mongoose";
import bcrypt from "bcrypt";

export interface IUser extends Document {
  githubId?: string;
  googleId?: string;
  username: string;
  avatar: string;
  email: string;
  password?: string;
  provider: "github" | "google" | "local";
  refreshToken?: string;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  isEmailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    githubId: { type: String, sparse: true, unique: true },
    googleId: { type: String, sparse: true, unique: true },
    username: { type: String, required: true },
    avatar: { type: String, default: "" },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, select: false },
    provider: { type: String, enum: ["github", "google", "local"], required: true },
    refreshToken: { type: String, default: null, select: false },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    isEmailVerified: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ githubId: 1 }, { sparse: true, unique: true });
userSchema.index({ googleId: 1 }, { sparse: true, unique: true });

userSchema.pre("save", async function (next) {
  const user = this as IUser;

  if (!user.isModified("password") || !user.password) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(user.password, salt);
    next();
  } catch (error: any) {
    next(error);
  }
});

userSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  const user = this as IUser;
  if (!user.password) {
    return false;
  }
  return bcrypt.compare(candidatePassword, user.password);
};

export default mongoose.model<IUser>("User", userSchema);
