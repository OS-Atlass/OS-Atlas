import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/tokenUtils.js";
import { isTokenBlacklisted } from "../utils/tokenBlacklist.js";
import { AuthRequest } from "../types/index.js";
import { UnauthorizedError } from "../errors/AppError.js";
import { ERROR_MESSAGES } from "../constants/index.js";

export const verifyToken = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new UnauthorizedError(ERROR_MESSAGES.NO_TOKEN);
  }

  const token = authHeader.split(" ")[1];

  try {
    // Check if token is blacklisted
    const blacklisted = await isTokenBlacklisted(token);
    if (blacklisted) {
      throw new UnauthorizedError(ERROR_MESSAGES.TOKEN_BLACKLISTED);
    }

    const decoded = verifyAccessToken(token);
    (req as AuthRequest).user = { id: decoded.id };
    next();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    throw new UnauthorizedError(ERROR_MESSAGES.INVALID_TOKEN);
  }
};
