import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/AppError.js";
import { HTTP_STATUS, ERROR_MESSAGES } from "../constants/index.js";

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      ...(err.details && { details: err.details }),
    });
    return;
  }

  // Log unexpected errors
  console.error("Unexpected error:", err);

  res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
    error: ERROR_MESSAGES.SERVER_ERROR,
    message: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
};

export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(HTTP_STATUS.NOT_FOUND).json({
    error: "Route not found",
    path: req.originalUrl,
  });
};

