import crypto from "crypto";
import { Request } from "express";

export interface DeviceInfo {
  userAgent: string;
  browser?: string;
  os?: string;
  device?: string;
}

export const parseUserAgent = (userAgent: string): DeviceInfo => {
  const deviceInfo: DeviceInfo = { userAgent };

  // Simple browser detection
  if (userAgent.includes("Chrome")) deviceInfo.browser = "Chrome";
  else if (userAgent.includes("Firefox")) deviceInfo.browser = "Firefox";
  else if (userAgent.includes("Safari")) deviceInfo.browser = "Safari";
  else if (userAgent.includes("Edge")) deviceInfo.browser = "Edge";
  else deviceInfo.browser = "Unknown";

  // Simple OS detection
  if (userAgent.includes("Windows")) deviceInfo.os = "Windows";
  else if (userAgent.includes("Mac")) deviceInfo.os = "macOS";
  else if (userAgent.includes("Linux")) deviceInfo.os = "Linux";
  else if (userAgent.includes("Android")) deviceInfo.os = "Android";
  else if (userAgent.includes("iOS")) deviceInfo.os = "iOS";
  else deviceInfo.os = "Unknown";

  // Simple device detection
  if (userAgent.includes("Mobile")) deviceInfo.device = "Mobile";
  else if (userAgent.includes("Tablet")) deviceInfo.device = "Tablet";
  else deviceInfo.device = "Desktop";

  return deviceInfo;
};

export const generateDeviceId = (req: Request): string => {
  const userAgent = req.headers["user-agent"] || "";
  const acceptLanguage = req.headers["accept-language"] || "";
  const acceptEncoding = req.headers["accept-encoding"] || "";
  const ip = req.ip || req.socket.remoteAddress || "";

  const fingerprint = `${userAgent}:${acceptLanguage}:${acceptEncoding}:${ip}`;
  return crypto.createHash("sha256").update(fingerprint).digest("hex");
};

export const getDeviceInfo = (req: Request): DeviceInfo => {
  const userAgent = req.headers["user-agent"] || "Unknown";
  return parseUserAgent(userAgent);
};
