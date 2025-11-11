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
  emailVerificationToken?: string;
  emailVerificationExpires?: Date;
  accountStatus: "active" | "suspended" | "pending_verification";
  failedLoginAttempts: number;
  accountLockedUntil?: Date;
  lastLoginAt?: Date;
  lastLoginIp?: string;
  passwordChangedAt?: Date;
  // 2FA fields
  twoFactorEnabled: boolean;
  twoFactorSecret?: string;
  twoFactorBackupCodes?: string[];
  // Security fields
  loginNotifications: boolean;
  trustedDevices: Array<{
    deviceId: string;
    deviceInfo: string;
    lastUsed: Date;
  }>;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
  isAccountLocked(): boolean;
  incrementFailedLogins(): Promise<void>;
  resetFailedLogins(): Promise<void>;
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
    emailVerificationToken: { type: String, select: false },
    emailVerificationExpires: { type: Date, select: false },
    accountStatus: {
      type: String,
      enum: ["active", "suspended", "pending_verification"],
      default: "pending_verification",
    },
    failedLoginAttempts: { type: Number, default: 0 },
    accountLockedUntil: { type: Date, select: false },
    lastLoginAt: { type: Date },
    lastLoginIp: { type: String },
    passwordChangedAt: { type: Date, select: false },
    // 2FA fields
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: { type: String, select: false },
    twoFactorBackupCodes: { type: [String], select: false },
    // Security fields
    loginNotifications: { type: Boolean, default: true },
    trustedDevices: [
      {
        deviceId: String,
        deviceInfo: String,
        lastUsed: Date,
      },
    ],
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

userSchema.methods.isAccountLocked = function (): boolean {
  const user = this as IUser;
  if (!user.accountLockedUntil) {
    return false;
  }
  return user.accountLockedUntil > new Date();
};

userSchema.methods.incrementFailedLogins = async function (): Promise<void> {
  const user = this as IUser;
  const MAX_FAILED_ATTEMPTS = 5;
  const LOCK_TIME = 15 * 60 * 1000; // 15 minutes

  user.failedLoginAttempts += 1;

  if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
    user.accountLockedUntil = new Date(Date.now() + LOCK_TIME);
  }

  await user.save();
};

userSchema.methods.resetFailedLogins = async function (): Promise<void> {
  const user = this as IUser;

  if (user.failedLoginAttempts > 0 || user.accountLockedUntil) {
    user.failedLoginAttempts = 0;
    user.accountLockedUntil = undefined;
    await user.save();
  }
};

export default mongoose.model<IUser>("User", userSchema);
