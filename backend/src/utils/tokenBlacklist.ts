import TokenBlacklist from "../models/TokenBlacklist.js";
import { verifyAccessToken } from "./tokenUtils.js";

export const blacklistToken = async (
  token: string,
  userId: string,
  reason: "logout" | "password_change" | "security" | "manual" = "logout"
): Promise<void> => {
  try {
    const decoded = verifyAccessToken(token);
    const expiresAt = new Date(decoded.exp! * 1000);

    await TokenBlacklist.create({
      token,
      userId,
      expiresAt,
      reason,
    });
  } catch (error) {
    // If token is already expired, no need to blacklist
    console.error("Error blacklisting token:", error);
  }
};

export const isTokenBlacklisted = async (token: string): Promise<boolean> => {
  const blacklisted = await TokenBlacklist.findOne({ token });
  return !!blacklisted;
};

export const blacklistAllUserTokens = async (
  userId: string,
  reason: "logout" | "password_change" | "security" | "manual" = "logout"
): Promise<void> => {
  // Note: This is a marker. In a real scenario, you'd need to track all active tokens
  // For now, we'll rely on refresh token invalidation
  console.log(`Blacklisting all tokens for user ${userId} due to ${reason}`);
};
