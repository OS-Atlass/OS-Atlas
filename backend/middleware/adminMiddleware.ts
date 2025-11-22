import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";

export interface AdminRequest extends Request {
  admin?: {
    _id?: string;
    id?: string;
    email?: string;
    username?: string;
    [key: string]: any;
  };
}

// JWT secret for admin tokens (should match adminAuthRoutes)
const ADMIN_JWT_SECRET =
  process.env.ADMIN_JWT_SECRET || process.env.JWT_SECRET || "admin-secret-key-change-in-production";

/**
 * Admin Middleware
 * Verifies that the user is authenticated with an admin token
 */
export const adminMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      message: "No Token Provided",
      error: "Authorization token is required",
    });
    return;
  }

  const token = authHeader.split(" ")[1];

  try {
    // Verify admin JWT token
    const decoded = jwt.verify(token, ADMIN_JWT_SECRET) as any;

    if (decoded.type !== "admin") {
      res.status(403).json({
        message: "Access denied. Admin privileges required.",
        error: "Invalid token type. Admin token required.",
      });
      return;
    }

    // Find admin to ensure still active
    const admin = await Admin.findById(decoded.id);

    if (!admin || !admin.isActive) {
      res.status(403).json({
        message: "Access denied. Admin account not found or disabled.",
        error: "Admin account does not exist or has been disabled",
      });
      return;
    }

    // Attach admin info to request
    const adminId = (admin._id as any).toString();
    (req as AdminRequest).admin = {
      _id: adminId,
      id: adminId,
      email: admin.email,
      username: admin.username,
    };

    next();
  } catch (jwtError: any) {
    // Token verification failed
    res.status(401).json({
      message: "Invalid or expired token",
      error: jwtError.message || "Token verification failed",
    });
  }
};
