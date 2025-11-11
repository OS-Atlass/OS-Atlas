import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { TokenPayload, TokenPair } from "../types/index.js";
import { TOKEN_CONFIG } from "../constants/index.js";

export const generateTokenPair = (userId: string): TokenPair => {
  const accessToken = jwt.sign({ id: userId }, env.JWT_SECRET, {
    expiresIn: TOKEN_CONFIG.ACCESS_TOKEN_EXPIRY,
  });

  const refreshToken = jwt.sign({ id: userId }, env.JWT_SECRET, {
    expiresIn: TOKEN_CONFIG.REFRESH_TOKEN_EXPIRY,
  });

  return { accessToken, refreshToken };
};

export const verifyAccessToken = (token: string): TokenPayload => {
  try {
    return jwt.verify(token, env.JWT_SECRET) as TokenPayload;
  } catch (error) {
    throw new Error("Invalid or expired token");
  }
};

export const verifyRefreshToken = (token: string): TokenPayload => {
  try {
    return jwt.verify(token, env.JWT_SECRET) as TokenPayload;
  } catch (error) {
    throw new Error("Invalid or expired refresh token");
  }
};
