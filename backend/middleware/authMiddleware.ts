import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { verifyAccessToken } from "../utils/tokenUtils.js";
import { supabaseAdmin } from "../config/supabase.js";
import User from "../models/User.js";

export interface AuthRequest extends Request {
  user?: {
    _id?: string;
    id?: string;
    [key: string]: any;
  };
}

// Named export for wishlist routes
export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ message: "No Token Provided" });
    return;
  }

  const token = authHeader.split(" ")[1];

  // Try JWT token verification first (backend generates JWT tokens)
  try {
    const decoded = verifyAccessToken(token);
    console.log("✅ JWT token verified, user ID:", decoded.id);
    (req as AuthRequest).user = { _id: decoded.id, id: decoded.id };
    next();
    return;
  } catch (jwtError) {
    // JWT verification failed, try Supabase token verification as fallback
    console.log(
      "⚠️  JWT verification failed, trying Supabase:",
      jwtError instanceof Error ? jwtError.message : String(jwtError)
    );
    console.log("⚠️  Token preview:", token.substring(0, 20) + "...");
  }

  // Fallback to Supabase token verification (for direct Supabase tokens)
  if (supabaseAdmin) {
    try {
      const {
        data: { user: supabaseUser },
        error,
      } = await supabaseAdmin.auth.getUser(token);

      if (!error && supabaseUser) {
        // Find user in MongoDB by supabaseId or email
        const user = await User.findOne({
          $or: [{ supabaseId: supabaseUser.id }, { email: supabaseUser.email?.toLowerCase() }],
        });

        if (user) {
          const userId =
            user._id instanceof mongoose.Types.ObjectId ? user._id.toString() : String(user._id);
          (req as AuthRequest).user = { _id: userId, id: userId };
          next();
          return;
        } else {
          console.log(
            "⚠️  Supabase user found but not in MongoDB:",
            supabaseUser.id,
            supabaseUser.email
          );
        }
      } else {
        console.log("⚠️  Supabase token verification error:", error?.message);
      }
    } catch (supabaseError) {
      console.log(
        "⚠️  Supabase verification exception:",
        supabaseError instanceof Error ? supabaseError.message : String(supabaseError)
      );
    }
  }

  // Both verifications failed
  res.status(401).json({ message: "Invalid or expired token" });
};

// Alias for backward compatibility
export const verifyToken = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ message: "No Token Provided" });
    return;
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = verifyAccessToken(token);
    (req as AuthRequest).user = { id: decoded.id };
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};
