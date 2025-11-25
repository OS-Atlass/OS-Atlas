import express, { Response } from "express";
import mongoose from "mongoose";
import { verifyToken, AuthRequest } from "../middleware/authMiddleware.js";
import User from "../models/User.js";
import Activity from "../models/Activity.js";
import { validateEmail, validateUsername } from "../utils/passwordValidator.js";
import { sendEmail, emailTemplates } from "../utils/emailService.js";
import crypto from "crypto";

const router = express.Router();

router.get(
  "/profile",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      const user = await User.findById(authReq.user.id);
      if (!user) return res.status(404).json({ message: "User Not Found" });
      res.json(user);
    } catch (error: any) {
      res.status(500).json({
        message: "Error Fetching profile",
        error: error.message,
      });
    }
  }
);

router.put(
  "/profile",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { username, email, avatar } = req.body;
      const user = await User.findById(authReq.user.id);
      if (!user) {
        return res.status(404).json({ message: "User Not Found" });
      }

      const updates: any = {};
      let needsEmailVerification = false;

      // Update username
      if (username !== undefined && username !== user.username) {
        const usernameValidation = validateUsername(username);
        if (!usernameValidation.isValid) {
          return res.status(400).json({
            error: "Invalid username",
            details: usernameValidation.errors,
          });
        }

        // Check uniqueness
        const existingUsername = await User.findOne({
          username,
          _id: { $ne: user._id },
        });
        if (existingUsername) {
          return res.status(409).json({
            error: "Username is already taken",
          });
        }

        updates.username = username;
      }

      // Update email
      if (email !== undefined && email.toLowerCase() !== user.email) {
        if (!validateEmail(email)) {
          return res.status(400).json({
            error: "Invalid email format",
          });
        }

        // Check uniqueness
        const existingEmail = await User.findOne({
          email: email.toLowerCase(),
          _id: { $ne: user._id },
        });
        if (existingEmail) {
          return res.status(409).json({
            error: "Email is already in use",
          });
        }

        // Generate new OTP for email verification
        const otp = crypto.randomInt(100000, 999999).toString();
        const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
        const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        // Development logging
        if (process.env.NODE_ENV !== "production") {
          console.log("🔒 DEVELOPMENT ONLY - Email change OTP:", otp);
        }

        // Send verification email
        const emailSent = await sendEmail({
          to: email.toLowerCase(),
          ...emailTemplates.emailVerificationOTP(otp),
        });

        if (!emailSent) {
          return res.status(500).json({
            error: "Failed to send verification email. Please try again later.",
          });
        }

        updates.email = email.toLowerCase();
        updates.isEmailVerified = false;
        updates.emailVerificationOTP = otpHash;
        updates.emailVerificationOTPExpires = otpExpires;
        needsEmailVerification = true;
      }

      // Update avatar
      if (avatar !== undefined) {
        updates.avatar = avatar;
      }

      // Apply updates
      Object.assign(user, updates);
      await user.save();

      const userResponse = user.toObject();
      delete userResponse.password;
      delete userResponse.refreshToken;
      delete userResponse.emailVerificationOTP;
      delete userResponse.emailVerificationOTPExpires;

      // Log activity
      await Activity.create({
        user: user._id,
        action: "profile_updated",
        details: "User profile updated",
        ipAddress: req.ip,
      });

      res.json({
        message: needsEmailVerification
          ? "Profile updated. Please verify your new email address."
          : "Profile updated successfully",
        user: userResponse,
      });
    } catch (error: any) {
      console.error("Profile update error:", error);
      if (error.code === 11000) {
        // MongoDB duplicate key error
        const field = Object.keys(error.keyPattern)[0];
        return res.status(409).json({
          error: `${field} is already taken`,
        });
      }
      res.status(500).json({
        message: "Error updating profile",
        error: error.message,
      });
    }
  }
);

import DailyStat from "../models/DailyStat.js";

// ...

router.post(
  "/heartbeat",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      // Increment active time by 60 seconds (assuming heartbeat is sent every minute)
      await User.findByIdAndUpdate(authReq.user.id, {
        $inc: { totalActiveTime: 60 },
      });

      // Update DailyStat
      const today = new Date().toISOString().split("T")[0];
      await DailyStat.findOneAndUpdate(
        { date: today },
        { $inc: { activeTimeSeconds: 60 } },
        { upsert: true, new: true }
      );

      res.json({ message: "Heartbeat received" });
    } catch (error: any) {
      console.error("Heartbeat error:", error);
      res.status(500).json({
        message: "Error processing heartbeat",
        error: error.message,
      });
    }
  }
);

// GET user activities
router.get(
  "/activities",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      console.log("📥 GET /activities endpoint hit");
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        console.log("❌ No user in request");
        return res.status(401).json({ message: "Unauthorized" });
      }

      const userId = authReq.user.id || authReq.user._id;
      if (!userId) {
        console.log("❌ No user ID found");
        return res.status(401).json({ message: "User ID not found" });
      }

      console.log("✅ User ID:", userId);
      const limit = parseInt(req.query.limit as string) || 50;
      const activities = await Activity.find({
        user: new mongoose.Types.ObjectId(userId),
      })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();

      console.log(`✅ Found ${activities.length} activities`);
      res.json({ activities });
    } catch (error: any) {
      console.error("❌ Error fetching user activities:", error);
      res.status(500).json({
        message: "Error fetching activities",
        error: error.message,
      });
    }
  }
);

export default router;
