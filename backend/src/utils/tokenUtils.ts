import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { TokenPayload, TokenPair } from "../types/index.js";
import { TOKEN_CONFIG } from "../constants/index.js";

export const generateTokenPair = (userId: string, rememberMe: boolean = false): TokenPair => {
  const accessToken = jwt.sign({ id: userId }, env.JWT_ACCESS_SECRET, {
    expiresIn: TOKEN_CONFIG.ACCESS_TOKEN_EXPIRY,
  });

  const refreshTokenExpiry = rememberMe
    ? TOKEN_CONFIG.REFRESH_TOKEN_EXPIRY_EXTENDED
    : TOKEN_CONFIG.REFRESH_TOKEN_EXPIRY;

  const refreshToken = jwt.sign({ id: userId }, env.JWT_REFRESH_SECRET, {
    expiresIn: refreshTokenExpiry,
  });

  return { accessToken, refreshToken };
};

export const verifyAccessToken = (token: string): TokenPayload => {
  try {
    return jwt.verify(token, env.JWT_ACCESS_SECRET) as TokenPayload;
  } catch (error) {
    throw new Error("Invalid or expired token");
  }
};

export const verifyRefreshToken = (token: string): TokenPayload => {
  try {
    return jwt.verify(token, env.JWT_REFRESH_SECRET) as TokenPayload;
  } catch (error) {
    throw new Error("Invalid or expired refresh token");
  }
};

export const getTokenExpiry = (token: string): Date | null => {
  try {
    const decoded = jwt.decode(token) as TokenPayload;
    return decoded.exp ? new Date(decoded.exp * 1000) : null;
  } catch {
    return null;
  }
};
