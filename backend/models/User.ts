import mongoose, { Document, Schema } from "mongoose";
import bcrypt from "bcrypt";
import crypto from "crypto";

export interface IUser extends Document {
  supabaseId?: string; // Supabase user ID for syncing
  githubId?: string;
  githubAccessToken?: string; // GitHub OAuth access token (encrypted in DB)
  githubRefreshToken?: string; // GitHub OAuth refresh token (encrypted in DB)
  googleId?: string;
  username: string;
  fullName?: string; // Full name from OAuth provider
  avatar: string;
  email: string;
  password?: string;
  provider: "github" | "google" | "local";
  refreshToken?: string;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  passwordResetOTP?: string;
  passwordResetOTPExpires?: Date;
  passwordResetOTPVerified?: boolean;
  isEmailVerified?: boolean;
  emailVerificationOTP?: string;
  emailVerificationOTPExpires?: Date;
  totalActiveTime?: number; // in seconds
  isMentor?: boolean;
  mentorApplicationId?: mongoose.Types.ObjectId; // Reference to mentor application
  googleCalendarAccessToken?: string; // Encrypted Google Calendar OAuth token
  googleCalendarRefreshToken?: string; // Encrypted Google Calendar refresh token
  googleCalendarConnected?: boolean;
  firstLogin?: boolean;
  trialUsed?: boolean;
  trialStartDate?: Date;
  trialEndDate?: Date;
  subscriptionPlan?: "free" | "pro" | "premium";
  subscriptionStatus?:
    | "active"
    | "pending"
    | "cancelled"
    | "expired"
    | "halted"
    | "authenticated"
    | "inactive";
  subscriptionExpiry?: Date;
  razorpayCustomerId?: string;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
  decryptGitHubToken(): string | null; // Decrypt GitHub access token
  decryptGitHubRefreshToken(): string | null; // Decrypt GitHub refresh token
}

const userSchema = new Schema<IUser>(
  {
    supabaseId: {
      type: String,
      sparse: true,
      unique: true,
    },
    githubId: {
      type: String,
      sparse: true,
      unique: true,
    },
    githubAccessToken: {
      type: String,
      select: false, // Don't return in queries by default for security
    },
    githubRefreshToken: {
      type: String,
      select: false, // Don't return in queries by default for security
    },
    googleId: {
      type: String,
      sparse: true,
      unique: true,
    },
    username: { type: String, required: true, unique: true },
    fullName: { type: String }, // Full name from OAuth provider
    avatar: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: {
      type: String,
      select: false,
    },
    provider: {
      type: String,
      enum: ["github", "google", "local"],
      default: "github",
    },
    refreshToken: {
      type: String,
      select: false,
    },
    passwordResetToken: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },
    passwordResetOTP: {
      type: String,
      select: false,
    },
    passwordResetOTPExpires: {
      type: Date,
      select: false,
    },
    passwordResetOTPVerified: {
      type: Boolean,
      default: false,
      select: false,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationOTP: {
      type: String,
      select: false,
    },
    emailVerificationOTPExpires: {
      type: Date,
      select: false,
    },
    totalActiveTime: {
      type: Number,
      default: 0, // in seconds
    },
    isMentor: {
      type: Boolean,
      default: false,
    },
    mentorApplicationId: {
      type: Schema.Types.ObjectId,
      ref: "MentorApplication",
      sparse: true,
    },
    googleCalendarAccessToken: {
      type: String,
      select: false, // Don't return in queries by default for security
    },
    googleCalendarRefreshToken: {
      type: String,
      select: false, // Don't return in queries by default for security
    },
    googleCalendarConnected: {
      type: Boolean,
      default: false,
    },
    firstLogin: { type: Boolean, default: true },
    trialUsed: {
      type: Boolean,
      default: false,
    },
    trialStartDate: { type: Date },
    trialEndDate: { type: Date },
    subscriptionPlan: {
      type: String,
      enum: ["free", "pro", "premium"],
      default: "free",
    },
    subscriptionStatus: {
      type: String,
      enum: ["active", "pending", "cancelled", "expired", "halted", "authenticated", "inactive"],
      default: "active",
    },
    subscriptionExpiry: {
      type: Date,
    },
    razorpayCustomerId: {
      type: String,
      sparse: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes are automatically created by the unique: true option in the schema definition above

// Encryption/Decryption helpers for GitHub access token
const ENCRYPTION_ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // GCM standard IV length
const KEY_LENGTH = 32; // 256 bits

/**
 * Get encryption key from environment variable
 * Falls back to a default key in development (NOT for production)
 */
function getEncryptionKey(): Buffer {
  const key = process.env.GITHUB_TOKEN_ENC_KEY;

  if (!key) {
    // In production, this should be an error
    if (process.env.NODE_ENV === "production") {
      console.error("❌ CRITICAL: GITHUB_TOKEN_ENC_KEY environment variable is not set!");
      console.error(
        "   GitHub token encryption will fail. Please set GITHUB_TOKEN_ENC_KEY in production."
      );
      throw new Error("GITHUB_TOKEN_ENC_KEY is required in production");
    }

    // Development fallback (warn but allow)
    console.warn("⚠️  WARNING: GITHUB_TOKEN_ENC_KEY not set. Using default development key.");
    console.warn("   This is INSECURE and should only be used in development!");
    return crypto.scryptSync("default-dev-key-change-in-production", "salt", KEY_LENGTH);
  }

  // Use the key directly if it's 32 bytes, otherwise derive it
  if (key.length === KEY_LENGTH) {
    return Buffer.from(key, "utf8");
  }

  // Derive a 32-byte key from the provided key
  return crypto.scryptSync(key, "github-token-enc-salt", KEY_LENGTH);
}

/**
 * Encrypt GitHub access token
 */
function encryptToken(plaintext: string): string {
  if (!plaintext || plaintext.trim() === "") {
    return "";
  }

  try {
    const key = getEncryptionKey();
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, key, iv);

    let encrypted = cipher.update(plaintext, "utf8", "hex");
    encrypted += cipher.final("hex");
    const authTag = cipher.getAuthTag();

    // Return format: iv:authTag:encrypted (all hex-encoded)
    return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted}`;
  } catch (error) {
    console.error("Error encrypting GitHub token:", error);
    throw new Error("Failed to encrypt GitHub access token");
  }
}

/**
 * Decrypt GitHub access token
 */
function decryptToken(encrypted: string): string | null {
  if (!encrypted || encrypted.trim() === "") {
    return null;
  }

  try {
    const key = getEncryptionKey();
    const parts = encrypted.split(":");

    if (parts.length !== 3) {
      // Legacy format or invalid - try to return as-is (for migration)
      console.warn("Invalid encrypted token format, attempting legacy handling");
      return encrypted;
    }

    const [ivHex, authTagHex, encryptedHex] = parts;
    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");

    const decipher = crypto.createDecipheriv(ENCRYPTION_ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encryptedHex, "hex", "utf8");
    decrypted += decipher.final("utf8");

    return decrypted;
  } catch (error) {
    console.error("Error decrypting GitHub token:", error);
    // If decryption fails, it might be a legacy unencrypted token
    // Return null to indicate failure, caller should handle gracefully
    return null;
  }
}

// Hash password before saving
userSchema.pre("save", async function (this: IUser, next) {
  if (!this.isModified("password")) return next();

  if (this.password) {
    try {
      const salt = await bcrypt.genSalt(12);
      this.password = await bcrypt.hash(this.password, salt);
    } catch (error) {
      return next(error as Error);
    }
  }

  next();
});

// Encrypt GitHub access token before saving (both create and update)
userSchema.pre("save", async function (this: IUser, next) {
  // Only encrypt if githubAccessToken is modified
  if (!this.isModified("githubAccessToken")) return next();

  // Skip if token is null/undefined/empty
  if (!this.githubAccessToken || this.githubAccessToken.trim() === "") {
    return next();
  }

  // Check if already encrypted (format: iv:authTag:encrypted)
  // If it's in encrypted format, try to decrypt and re-encrypt with current key
  // This handles key rotation and ensures consistency
  let plaintext: string;

  if (this.githubAccessToken.includes(":") && this.githubAccessToken.split(":").length === 3) {
    // Looks like encrypted format - try to decrypt
    const decrypted = decryptToken(this.githubAccessToken);
    if (decrypted) {
      // Successfully decrypted - re-encrypt with current key
      plaintext = decrypted;
    } else {
      // Decryption failed - might be legacy format or wrong key
      // For migration: treat as plaintext and encrypt
      console.warn(
        `Failed to decrypt GitHub token for user ${this._id}, treating as plaintext (migration?)`
      );
      plaintext = this.githubAccessToken;
    }
  } else {
    // Not in encrypted format - treat as plaintext
    plaintext = this.githubAccessToken;
  }

  // Encrypt the token
  try {
    this.githubAccessToken = encryptToken(plaintext);
  } catch (error) {
    console.error("Error encrypting GitHub token in pre-save hook:", error);
    return next(error as Error);
  }

  next();
});

// Encrypt GitHub refresh token before saving
userSchema.pre("save", async function (this: IUser, next) {
  // Only encrypt if githubRefreshToken is modified
  if (!this.isModified("githubRefreshToken")) return next();

  // Skip if token is null/undefined/empty
  if (!this.githubRefreshToken || this.githubRefreshToken.trim() === "") {
    return next();
  }

  let plaintext: string;

  if (this.githubRefreshToken.includes(":") && this.githubRefreshToken.split(":").length === 3) {
    const decrypted = decryptToken(this.githubRefreshToken);
    if (decrypted) {
      plaintext = decrypted;
    } else {
      console.warn(
        `Failed to decrypt GitHub refresh token for user ${this._id}, treating as plaintext`
      );
      plaintext = this.githubRefreshToken;
    }
  } else {
    plaintext = this.githubRefreshToken;
  }

  try {
    this.githubRefreshToken = encryptToken(plaintext);
  } catch (error) {
    console.error("Error encrypting GitHub refresh token:", error);
    return next(error as Error);
  }

  next();
});

// Method to compare password
userSchema.methods.comparePassword = async function (
  this: IUser,
  candidatePassword: string
): Promise<boolean> {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

// Method to decrypt GitHub access token
userSchema.methods.decryptGitHubToken = function (this: IUser): string | null {
  if (!this.githubAccessToken || this.githubAccessToken.trim() === "") {
    return null;
  }

  try {
    const decrypted = decryptToken(this.githubAccessToken);
    if (!decrypted) {
      // Decryption failed - might be legacy unencrypted token
      // Try returning as-is (for backward compatibility during migration)
      console.warn(
        `Failed to decrypt GitHub token for user ${this._id}, returning as-is (legacy token?)`
      );
      return this.githubAccessToken;
    }
    return decrypted;
  } catch (error) {
    console.error(`Error decrypting GitHub token for user ${this._id}:`, error);
    return null;
  }
};

// Method to decrypt GitHub refresh token
userSchema.methods.decryptGitHubRefreshToken = function (this: IUser): string | null {
  if (!this.githubRefreshToken || this.githubRefreshToken.trim() === "") {
    return null;
  }

  try {
    const decrypted = decryptToken(this.githubRefreshToken);
    if (!decrypted) {
      console.warn(`Failed to decrypt GitHub refresh token for user ${this._id}, returning as-is`);
      return this.githubRefreshToken;
    }
    return decrypted;
  } catch (error) {
    console.error(`Error decrypting GitHub refresh token for user ${this._id}:`, error);
    return null;
  }
};

export default mongoose.model<IUser>("User", userSchema);
