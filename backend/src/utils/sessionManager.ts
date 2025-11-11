import UserSession from "../models/UserSession.js";
import { getTokenExpiry } from "./tokenUtils.js";
import { getDeviceInfo } from "./deviceFingerprint.js";
import { Request } from "express";

export const createSession = async (
  userId: string,
  refreshToken: string,
  req: Request
): Promise<void> => {
  const deviceInfo = getDeviceInfo(req);
  const ipAddress = req.ip || req.socket.remoteAddress || "unknown";
  const expiresAt = getTokenExpiry(refreshToken);

  if (!expiresAt) {
    throw new Error("Invalid token: no expiration");
  }

  await UserSession.create({
    userId,
    refreshToken,
    deviceInfo,
    ipAddress,
    expiresAt,
    lastActivity: new Date(),
    isActive: true,
  });
};

export const updateSessionActivity = async (refreshToken: string): Promise<void> => {
  await UserSession.findOneAndUpdate(
    { refreshToken, isActive: true },
    { lastActivity: new Date() }
  );
};

export const invalidateSession = async (refreshToken: string): Promise<void> => {
  await UserSession.findOneAndUpdate({ refreshToken }, { isActive: false });
};

export const invalidateAllUserSessions = async (userId: string): Promise<void> => {
  await UserSession.updateMany({ userId, isActive: true }, { isActive: false });
};

export const getUserActiveSessions = async (userId: string) => {
  return await UserSession.find({ userId, isActive: true }).sort({ lastActivity: -1 });
};

export const cleanupExpiredSessions = async (): Promise<void> => {
  await UserSession.deleteMany({ expiresAt: { $lt: new Date() } });
};
