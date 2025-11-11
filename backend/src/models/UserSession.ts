import mongoose, { Document, Schema } from "mongoose";

export interface IUserSession extends Document {
  userId: string;
  refreshToken: string;
  deviceInfo: {
    userAgent: string;
    browser?: string;
    os?: string;
    device?: string;
  };
  ipAddress: string;
  location?: {
    country?: string;
    city?: string;
  };
  lastActivity: Date;
  expiresAt: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSessionSchema = new Schema<IUserSession>(
  {
    userId: { type: String, required: true, index: true },
    refreshToken: { type: String, required: true, unique: true, index: true },
    deviceInfo: {
      userAgent: { type: String, required: true },
      browser: String,
      os: String,
      device: String,
    },
    ipAddress: { type: String, required: true },
    location: {
      country: String,
      city: String,
    },
    lastActivity: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient queries
userSessionSchema.index({ userId: 1, isActive: 1 });

export default mongoose.model<IUserSession>("UserSession", userSessionSchema);
