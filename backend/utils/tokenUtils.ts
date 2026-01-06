import jwt from "jsonwebtoken";
import crypto from "crypto";

export interface TokenPayload {
  id: string;
  type: "access" | "refresh";
}

export function generateAccessToken(userId: string): string {
  return jwt.sign({ id: userId, type: "access" }, process.env.JWT_SECRET!, {
    expiresIn: "15d",
  });
}

export function generateRefreshToken(userId: string): string {
  const token = jwt.sign(
    {
      id: userId,
      type: "refresh",
      jti: crypto.randomBytes(32).toString("hex"),
    },
    process.env.JWT_SECRET!,
    {
      expiresIn: "15d",
    }
  );
  return token;
}

export function verifyAccessToken(token: string): TokenPayload {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as TokenPayload;
    if (decoded.type !== "access") {
      throw new Error("Invalid token type");
    }
    return decoded;
  } catch {
    throw new Error("Invalid or expired access token");
  }
}

export function verifyRefreshToken(token: string): TokenPayload {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as TokenPayload;
    if (decoded.type !== "refresh") {
      throw new Error("Invalid token type");
    }
    return decoded;
  } catch {
    throw new Error("Invalid or expired refresh token");
  }
}

export function generateTokenPair(userId: string): {
  accessToken: string;
  refreshToken: string;
} {
  return {
    accessToken: generateAccessToken(userId),
    refreshToken: generateRefreshToken(userId),
  };
}
