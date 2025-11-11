import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/tokenUtils.js";
import { AuthRequest } from "../types/index.js";
import { UnauthorizedError } from "../errors/AppError.js";
import { ERROR_MESSAGES } from "../constants/index.js";

export const verifyToken = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new UnauthorizedError(ERROR_MESSAGES.NO_TOKEN);
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = verifyAccessToken(token);
    (req as AuthRequest).user = { id: decoded.id };
    next();
  } catch {
    throw new UnauthorizedError(ERROR_MESSAGES.INVALID_TOKEN);
  }
};
