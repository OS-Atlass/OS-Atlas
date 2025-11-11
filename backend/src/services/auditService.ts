import mongoose, { Document, Schema } from "mongoose";

export enum AuditEventType {
  USER_SIGNUP = "USER_SIGNUP",
  USER_LOGIN = "USER_LOGIN",
  USER_LOGOUT = "USER_LOGOUT",
  PASSWORD_CHANGE = "PASSWORD_CHANGE",
  PASSWORD_RESET_REQUEST = "PASSWORD_RESET_REQUEST",
  PASSWORD_RESET = "PASSWORD_RESET",
  EMAIL_VERIFICATION_SENT = "EMAIL_VERIFICATION_SENT",
  EMAIL_VERIFIED = "EMAIL_VERIFIED",
  FAILED_LOGIN = "FAILED_LOGIN",
  ACCOUNT_LOCKED = "ACCOUNT_LOCKED",
  ACCOUNT_UNLOCKED = "ACCOUNT_UNLOCKED",
  TOKEN_REFRESH = "TOKEN_REFRESH",
  OAUTH_LOGIN = "OAUTH_LOGIN",
}

export interface IAuditLog extends Document {
  eventType: AuditEventType;
  userId?: mongoose.Types.ObjectId;
  email?: string;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
  success: boolean;
  errorMessage?: string;
  createdAt: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    eventType: {
      type: String,
      enum: Object.values(AuditEventType),
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    email: {
      type: String,
      index: true,
    },
    ipAddress: {
      type: String,
    },
    userAgent: {
      type: String,
    },
    metadata: {
      type: Schema.Types.Mixed,
    },
    success: {
      type: Boolean,
      required: true,
      default: true,
    },
    errorMessage: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Create indexes for better query performance
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ userId: 1, createdAt: -1 });
auditLogSchema.index({ eventType: 1, createdAt: -1 });

// TTL index - automatically delete logs older than 90 days
auditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 }); // 90 days

const AuditLog = mongoose.model<IAuditLog>("AuditLog", auditLogSchema);

export interface AuditLogData {
  eventType: AuditEventType;
  userId?: string;
  email?: string;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
  success?: boolean;
  errorMessage?: string;
}

class AuditService {
  async log(data: AuditLogData): Promise<void> {
    try {
      await AuditLog.create({
        eventType: data.eventType,
        userId: data.userId ? new mongoose.Types.ObjectId(data.userId) : undefined,
        email: data.email,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        metadata: data.metadata,
        success: data.success !== undefined ? data.success : true,
        errorMessage: data.errorMessage,
      });
    } catch (error) {
      // Log to console but don't throw - audit logging shouldn't break the main flow
      console.error("Failed to create audit log:", error);
    }
  }

  async getUserLogs(userId: string, limit: number = 50, offset: number = 0): Promise<any[]> {
    return AuditLog.find({ userId: new mongoose.Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(offset)
      .lean();
  }

  async getRecentFailedLogins(
    email: string,
    timeWindow: number = 3600000 // 1 hour
  ): Promise<number> {
    const count = await AuditLog.countDocuments({
      email: email.toLowerCase(),
      eventType: AuditEventType.FAILED_LOGIN,
      success: false,
      createdAt: { $gte: new Date(Date.now() - timeWindow) },
    });

    return count;
  }

  async getLoginHistory(userId: string, limit: number = 10): Promise<any[]> {
    return AuditLog.find({
      userId: new mongoose.Types.ObjectId(userId),
      eventType: { $in: [AuditEventType.USER_LOGIN, AuditEventType.OAUTH_LOGIN] },
      success: true,
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
  }

  async logSignup(data: {
    userId: string;
    email: string;
    ipAddress?: string;
    userAgent?: string;
    provider: string;
  }): Promise<void> {
    await this.log({
      eventType: AuditEventType.USER_SIGNUP,
      userId: data.userId,
      email: data.email,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      metadata: { provider: data.provider },
      success: true,
    });
  }

  async logLogin(data: {
    userId: string;
    email: string;
    ipAddress?: string;
    userAgent?: string;
    success: boolean;
    errorMessage?: string;
  }): Promise<void> {
    await this.log({
      eventType: AuditEventType.USER_LOGIN,
      userId: data.success ? data.userId : undefined,
      email: data.email,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      success: data.success,
      errorMessage: data.errorMessage,
    });
  }

  async logFailedLogin(data: {
    email: string;
    ipAddress?: string;
    userAgent?: string;
    reason: string;
  }): Promise<void> {
    await this.log({
      eventType: AuditEventType.FAILED_LOGIN,
      email: data.email,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      success: false,
      errorMessage: data.reason,
    });
  }

  async logPasswordChange(data: {
    userId: string;
    email: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<void> {
    await this.log({
      eventType: AuditEventType.PASSWORD_CHANGE,
      userId: data.userId,
      email: data.email,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      success: true,
    });
  }

  async logEmailVerification(data: {
    userId: string;
    email: string;
    ipAddress?: string;
  }): Promise<void> {
    await this.log({
      eventType: AuditEventType.EMAIL_VERIFIED,
      userId: data.userId,
      email: data.email,
      ipAddress: data.ipAddress,
      success: true,
    });
  }
}

export default new AuditService();
