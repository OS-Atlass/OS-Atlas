import express, { Response } from "express";
import mongoose from "mongoose";
import { verifyToken, AuthRequest } from "../middleware/authMiddleware.js";
import User from "../models/User.js";
import Lead from "../models/Lead.js";
import Activity from "../models/Activity.js";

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
      // GET /activities endpoint (reduced logging)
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

// PUT /user/profile - Update user profile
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
      const userId = authReq.user.id;

      // Find the user
      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Check if username is already taken by another user
      if (username && username !== user.username) {
        const existingUser = await User.findOne({
          username,
          _id: { $ne: userId },
        });
        if (existingUser) {
          return res.status(400).json({
            message: "Username already taken",
          });
        }
      }

      // Check if email is already taken by another user
      if (email && email !== user.email) {
        const existingUser = await User.findOne({
          email: email.toLowerCase(),
          _id: { $ne: userId },
        });
        if (existingUser) {
          return res.status(400).json({
            message: "Email already taken",
          });
        }
      }

      // Update allowed fields
      if (username !== undefined) user.username = username;
      if (email !== undefined) user.email = email.toLowerCase();
      if (avatar !== undefined) user.avatar = avatar;

      await user.save();

      // Return updated user without sensitive fields
      const updatedUser = await User.findById(userId).select(
        "-password -refreshToken -passwordResetToken -passwordResetOTP -githubAccessToken -googleCalendarAccessToken -googleCalendarRefreshToken"
      );

      res.json({
        message: "Profile updated successfully",
        user: updatedUser,
      });
    } catch (error: any) {
      console.error("Error updating profile:", error);
      res.status(500).json({
        message: "Error updating profile",
        error: error.message,
      });
    }
  }
);

// GET /user/account-settings - Get account settings
router.get(
  "/account-settings",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const user = await User.findById(authReq.user.id).select(
        "username fullName email avatar provider isEmailVerified isMentor googleCalendarConnected createdAt updatedAt totalActiveTime trialStartDate trialEndDate trialUsed subscriptionPlan subscriptionStatus subscriptionExpiry"
      );

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json({
        user: {
          ...user.toObject(),
          totalActiveTimeFormatted: formatActiveTime(user.totalActiveTime || 0),
        },
      });
    } catch (error: any) {
      console.error("Error fetching account settings:", error);
      res.status(500).json({
        message: "Error fetching account settings",
        error: error.message,
      });
    }
  }
);

// GET /user/github-profile - Fetch GitHub profile data
router.get(
  "/github-profile",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const user = await User.findById(authReq.user.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      if (user.provider !== "github" || !user.githubAccessToken) {
        return res.status(400).json({
          message: "GitHub profile data not available for this user",
        });
      }

      // Decrypt GitHub token
      const githubToken = user.decryptGitHubToken();
      if (!githubToken) {
        return res.status(400).json({
          message: "GitHub access token not available",
        });
      }

      // Fetch GitHub user data
      const githubResponse = await fetch("https://api.github.com/user", {
        headers: {
          Authorization: `token ${githubToken}`,
          Accept: "application/vnd.github.v3+json",
          "User-Agent": "OS-Atlas",
        },
      });

      if (!githubResponse.ok) {
        throw new Error("Failed to fetch GitHub profile");
      }

      const githubData = (await githubResponse.json()) as {
        name?: string;
        bio?: string;
        location?: string;
        company?: string;
        blog?: string;
        public_repos: number;
        followers: number;
        following: number;
        created_at: string;
      };

      // Update user with GitHub data if available
      if (githubData.name && githubData.name !== user.fullName) {
        user.fullName = githubData.name;
        await user.save();
      }

      res.json({
        fullName: githubData.name,
        bio: githubData.bio,
        location: githubData.location,
        company: githubData.company,
        blog: githubData.blog,
        publicRepos: githubData.public_repos,
        followers: githubData.followers,
        following: githubData.following,
        createdAt: githubData.created_at,
      });
    } catch (error: any) {
      console.error("Error fetching GitHub profile:", error);
      res.status(500).json({
        message: "Error fetching GitHub profile",
        error: error.message,
      });
    }
  }
);

// PUT /user/oauth-profile - Update profile for OAuth users (limited fields)
router.put(
  "/oauth-profile",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { avatar, fullName } = req.body;
      const userId = authReq.user.id;

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // For OAuth users, only allow updating avatar and fullName
      if (user.provider !== "local") {
        if (avatar !== undefined) user.avatar = avatar;
        if (fullName !== undefined) user.fullName = fullName;

        await user.save();

        const updatedUser = await User.findById(userId).select(
          "-password -refreshToken -passwordResetToken -passwordResetOTP -githubAccessToken -googleCalendarAccessToken -googleCalendarRefreshToken"
        );

        res.json({
          message: "Profile updated successfully",
          user: updatedUser,
        });
      } else {
        res.status(400).json({
          message: "Use /user/profile endpoint for local users",
        });
      }
    } catch (error: any) {
      console.error("Error updating OAuth profile:", error);
      res.status(500).json({
        message: "Error updating OAuth profile",
        error: error.message,
      });
    }
  }
);

// PUT /user/change-password - Change password for local users
router.put(
  "/change-password",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { currentPassword, newPassword } = req.body;
      const userId = authReq.user.id;

      // Validate required fields
      if (!currentPassword || !newPassword) {
        return res.status(400).json({
          message: "Current password and new password are required",
        });
      }

      // Find the user with password field
      const user = await User.findById(userId).select("+password");
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Only allow password change for local users
      if (user.provider !== "local") {
        return res.status(400).json({
          message: "Password change is only available for email signup users",
        });
      }

      // Check if user has a password (should have for local users)
      if (!user.password) {
        return res.status(400).json({
          message: "No password set for this account",
        });
      }

      // Verify current password
      const isCurrentPasswordValid = await user.comparePassword(currentPassword);
      if (!isCurrentPasswordValid) {
        return res.status(400).json({
          message: "Current password is incorrect",
        });
      }

      // Validate new password strength
      if (newPassword.length < 8) {
        return res.status(400).json({
          message: "New password must be at least 8 characters long",
        });
      }

      // Check if new password is different from current
      const isSamePassword = await user.comparePassword(newPassword);
      if (isSamePassword) {
        return res.status(400).json({
          message: "New password must be different from current password",
        });
      }

      // Update password (will be hashed in pre-save hook)
      user.password = newPassword;
      await user.save();

      res.json({
        message: "Password changed successfully",
      });
    } catch (error: any) {
      console.error("Error changing password:", error);
      res.status(500).json({
        message: "Error changing password",
        error: error.message,
      });
    }
  }
);

// Helper function to format active time
function formatActiveTime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400)
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  return `${days}d ${hours}h`;
}

// POST /user/activate-trial - Activate 7-day Pro trial
router.post(
  "/activate-trial",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const user = await User.findById(authReq.user.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Check if trial already used
      if (user.trialUsed) {
        return res.status(400).json({
          message: "Trial already used",
          trialUsed: true,
        });
      }

      // Check if user email exists in leads collection for extended trial
      const isLead = await Lead.findOne({ email: user.email.toLowerCase() });
      const trialDays = isLead ? 14 : 7; // 14 days for leads, 7 days for others

      // Activate Pro trial
      const trialStartDate = new Date();
      const trialEndDate = new Date();
      trialEndDate.setDate(trialEndDate.getDate() + trialDays);

      user.trialUsed = true;
      user.trialStartDate = trialStartDate;
      user.trialEndDate = trialEndDate;
      user.firstLogin = false;

      await user.save();

      res.json({
        message: `${trialDays}-day Pro trial activated successfully`,
        trialStartDate,
        trialEndDate,
        isExtendedTrial: !!isLead,
      });
    } catch (error: any) {
      console.error("Error activating trial:", error);
      res.status(500).json({
        message: "Error activating trial",
        error: error.message,
      });
    }
  }
);

// POST /user/activate-trial-payment - Activate trial after payment check
router.post(
  "/activate-trial-payment",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      const { razorpayPaymentId } = req.body;

      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      if (!razorpayPaymentId) {
        return res.status(400).json({ message: "Payment ID required" });
      }

      const user = await User.findById(authReq.user.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Activate 7-day Pro trial
      const expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + 7);

      user.subscriptionPlan = "pro"; // Graded as Pro for trial
      user.subscriptionStatus = "active";
      user.subscriptionExpiry = expiryDate;
      user.trialUsed = true; // Mark trial as used
      user.firstLogin = false;

      await user.save();

      res.json({
        message: "Trial activated successfully via payment",
        subscriptionPlan: user.subscriptionPlan,
        subscriptionExpiry: user.subscriptionExpiry,
      });
    } catch (error: any) {
      console.error("Error activating paid trial:", error);
      res.status(500).json({
        message: "Error activating trial",
        error: error.message,
      });
    }
  }
);

router.post(
  "/continue-free",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const user = await User.findById(authReq.user.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Mark firstLogin as false so popup won't show again
      user.firstLogin = false;
      await user.save();

      res.json({
        message: "Continuing with free plan",
      });
    } catch (error: any) {
      console.error("Error continuing with free:", error);
      res.status(500).json({
        message: "Error continuing with free plan",
        error: error.message,
      });
    }
  }
);

export default router;
