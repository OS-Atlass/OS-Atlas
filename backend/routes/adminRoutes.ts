import express, { Request, Response } from "express";
import mongoose from "mongoose";
import { adminMiddleware } from "../middleware/adminMiddleware.js";
import User from "../models/User.js";
import Organization from "../models/Organization.js";
import Wishlist from "../models/Wishlist.js";
import EmailAlert from "../models/EmailAlert.js";
import DailyStat from "../models/DailyStat.js";
import Activity from "../models/Activity.js";
import { sendEmail, emailTemplates } from "../utils/emailService.js";

const router = express.Router();

// Session model loader - will be loaded at runtime if it exists
let Session: any = null;
const loadSessionModel = async () => {
  if (Session !== null) return Session; // Already loaded or confirmed missing
  try {
    const sessionModule = await import("../models/Session.js");
    Session = sessionModule.default;
  } catch {
    Session = false; // Mark as not available
  }
  return Session;
};

// All admin routes require admin authentication
router.use(adminMiddleware);

/**
 * GET /api/admin/stats
 * Get overall statistics for admin dashboard
 */
router.get("/stats", async (req: Request, res: Response) => {
  try {
    await loadSessionModel();
    const [
      totalUsers,
      totalSessions,
      totalOrganizations,
      totalWishlists,
      totalEmailAlerts,
      activeSessions,
      completedSessions,
      cancelledSessions,
    ] = await Promise.all([
      User.countDocuments(),
      Session ? Session.countDocuments() : Promise.resolve(0),
      Organization.countDocuments(),
      Wishlist.countDocuments(),
      EmailAlert.countDocuments(),
      Session ? Session.countDocuments({ status: "Confirmed" }) : Promise.resolve(0),
      Session ? Session.countDocuments({ status: "Completed" }) : Promise.resolve(0),
      Session ? Session.countDocuments({ status: "Cancelled" }) : Promise.resolve(0),
    ]);

    // Get users by provider
    const usersByProvider = await User.aggregate([
      {
        $group: {
          _id: "$provider",
          count: { $sum: 1 },
        },
      },
    ]);

    // Get recent users (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentUsers = await User.countDocuments({
      createdAt: { $gte: sevenDaysAgo },
    });

    // Get recent sessions (last 7 days)
    await loadSessionModel();
    const recentSessions = Session
      ? await Session.countDocuments({
          createdAt: { $gte: sevenDaysAgo },
        })
      : 0;

    // Get chart data (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Fetch DailyStats
    const dailyStats = await DailyStat.find({
      date: { $gte: thirtyDaysAgo.toISOString().split("T")[0] },
    }).sort({ date: 1 });

    // Fetch User Growth (fallback/validation)
    const userGrowth = await User.aggregate([
      {
        $match: {
          createdAt: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Get session activity (last 30 days)
    const sessionActivity = Session
      ? await Session.aggregate([
          {
            $match: {
              createdAt: { $gte: thirtyDaysAgo },
            },
          },
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ])
      : [];

    // Merge data
    const chartDataMap = new Map();

    // Initialize with last 30 days
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      chartDataMap.set(dateStr, { date: dateStr, users: 0, activeTime: 0 });
    }

    // Fill with User Growth data
    userGrowth.forEach((item) => {
      if (chartDataMap.has(item._id)) {
        const entry = chartDataMap.get(item._id);
        entry.users = item.count;
      }
    });

    // Fill with DailyStat data (overrides users if present, adds activeTime)
    dailyStats.forEach((stat) => {
      if (chartDataMap.has(stat.date)) {
        const entry = chartDataMap.get(stat.date);
        // entry.users = stat.newUsers; // Optional: Use DailyStat for users too if we trust it more
        entry.activeTime = Math.round(stat.activeTimeSeconds / 60); // Convert to minutes
      }
    });

    const combinedChartData = Array.from(chartDataMap.values());

    // Calculate average active time
    const totalActiveTimeResult = await User.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: "$totalActiveTime" },
          count: { $sum: 1 },
        },
      },
    ]);

    const totalActiveSeconds = totalActiveTimeResult[0]?.total || 0;
    const avgActiveSeconds = totalUsers > 0 ? totalActiveSeconds / totalUsers : 0;

    // Format as "Xh Ym"
    const formatDuration = (seconds: number) => {
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      if (hours > 0) return `${hours}h ${minutes}m`;
      return `${minutes}m`;
    };

    // Fetch recent activity
    const activities = await Activity.find()
      .sort({ createdAt: -1 })
      .limit(15)
      .populate("user", "username avatar email")
      .lean();

    const recentActivity = activities.map((activity: any) => {
      const user = activity.user || { username: "System", avatar: "", email: "" };
      return {
        type: activity.action,
        user: {
          name: user.username,
          avatar: user.avatar,
          initials: user.username.substring(0, 2).toUpperCase(),
        },
        action: activity.details || activity.action,
        amount: "", // Not used for general activities
        date: new Date(activity.createdAt).toLocaleDateString(),
      };
    });

    // Fill in missing dates for the last 30 days (helper for sessions)
    const fillDates = (data: any[]) => {
      const filled = [];
      const map = new Map(data.map((item) => [item._id, item.count]));

      for (let i = 29; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split("T")[0];
        filled.push({
          date: dateStr,
          value: map.get(dateStr) || 0,
        });
      }
      return filled;
    };

    res.json({
      overview: {
        totalUsers,
        totalSessions,
        totalOrganizations,
        totalWishlists,
        totalEmailAlerts,
        recentUsers,
        recentSessions,
        avgActiveTime: formatDuration(avgActiveSeconds),
      },
      sessions: {
        total: totalSessions,
        active: activeSessions,
        completed: completedSessions,
        cancelled: cancelledSessions,
      },
      users: {
        total: totalUsers,
        byProvider: usersByProvider.reduce(
          (acc, item) => {
            acc[item._id || "unknown"] = item.count;
            return acc;
          },
          {} as Record<string, number>
        ),
      },
      charts: {
        userGrowth: combinedChartData,
        sessionActivity: fillDates(sessionActivity),
      },
      recentActivity,
    });
  } catch (error: any) {
    console.error("Error fetching admin stats:", error);
    res.status(500).json({
      error: "Error fetching statistics",
      message: error.message,
    });
  }
});

/**
 * GET /api/admin/users
 * Get all users with pagination and filtering
 */
router.get("/users", async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const search = (req.query.search as string) || "";
    const provider = req.query.provider as string;

    const skip = (page - 1) * limit;

    // Build query
    const query: any = {};
    if (search) {
      query.$or = [
        { username: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }
    if (provider) {
      query.provider = provider;
    }

    const [users, total] = await Promise.all([
      User.find(query)
        .select("-password -refreshToken -passwordResetToken -passwordResetOTP -githubAccessToken")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(query),
    ]);

    res.json({
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("Error fetching users:", error);
    res.status(500).json({
      error: "Error fetching users",
      message: error.message,
    });
  }
});

/**
 * GET /api/admin/users/:id
 * Get a specific user by ID
 */
router.get("/users/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).select(
      "-password -refreshToken -passwordResetToken -passwordResetOTP -githubAccessToken"
    );

    if (!user) {
      return res.status(404).json({
        error: "User not found",
      });
    }

    // Get user's sessions
    await loadSessionModel();
    const sessions = Session
      ? await Session.find({
          $or: [
            { mentorId: new mongoose.Types.ObjectId(id) },
            { menteeId: new mongoose.Types.ObjectId(id) },
          ],
        })
          .populate("mentorId", "username email")
          .populate("menteeId", "username email")
          .sort({ createdAt: -1 })
          .limit(10)
      : [];

    // Get user's wishlist
    const wishlist = await Wishlist.findOne({ user_id: new mongoose.Types.ObjectId(id) });

    // Get user's email alerts
    const emailAlerts = await EmailAlert.find({ user: new mongoose.Types.ObjectId(id) });

    // Get sessions count
    const sessionsCount = Session
      ? await Session.countDocuments({
          $or: [
            { mentorId: new mongoose.Types.ObjectId(id) },
            { menteeId: new mongoose.Types.ObjectId(id) },
          ],
        })
      : 0;

    res.json({
      user,
      stats: {
        sessionsCount,
        wishlistCount: wishlist?.items?.length || 0,
        emailAlertsCount: emailAlerts.length,
      },
      recentSessions: sessions,
      wishlist,
      emailAlerts,
    });
  } catch (error: any) {
    console.error("Error fetching user:", error);
    res.status(500).json({
      error: "Error fetching user",
      message: error.message,
    });
  }
});

/**
 * GET /api/admin/sessions
 * Get all sessions with pagination and filtering
 */
router.get("/sessions", async (req: Request, res: Response) => {
  try {
    await loadSessionModel();
    if (!Session) {
      return res.json({
        sessions: [],
        pagination: {
          page: 1,
          limit: 50,
          total: 0,
          pages: 0,
        },
        message: "Session model not available",
      });
    }

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const status = req.query.status as string;
    const skip = (page - 1) * limit;

    const query: any = {};
    if (status) {
      query.status = status;
    }

    const [sessions, total] = await Promise.all([
      Session.find(query)
        .populate("mentorId", "username email avatar")
        .populate("menteeId", "username email avatar")
        .sort({ startTime: -1 })
        .skip(skip)
        .limit(limit),
      Session.countDocuments(query),
    ]);

    res.json({
      sessions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("Error fetching sessions:", error);
    res.status(500).json({
      error: "Error fetching sessions",
      message: error.message,
    });
  }
});

/**
 * GET /api/admin/organizations
 * Get all organizations with pagination
 */
router.get("/organizations", async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const search = (req.query.search as string) || "";
    const skip = (page - 1) * limit;

    const query: any = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    const [organizations, total] = await Promise.all([
      Organization.find(query).sort({ name: 1 }).skip(skip).limit(limit),
      Organization.countDocuments(query),
    ]);

    res.json({
      organizations,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("Error fetching organizations:", error);
    res.status(500).json({
      error: "Error fetching organizations",
      message: error.message,
    });
  }
});

/**
 * DELETE /api/admin/users/:id
 * Delete a user (soft delete or hard delete)
 */
router.delete("/users/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { hardDelete } = req.query;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        error: "User not found",
      });
    }

    if (hardDelete === "true") {
      // Hard delete: Remove user and all associated data
      const deletePromises = [
        User.findByIdAndDelete(id),
        Wishlist.deleteMany({ user_id: new mongoose.Types.ObjectId(id) }),
        EmailAlert.deleteMany({ user: new mongoose.Types.ObjectId(id) }),
      ];

      await loadSessionModel();
      if (Session) {
        deletePromises.push(
          Session.deleteMany({
            $or: [
              { mentorId: new mongoose.Types.ObjectId(id) },
              { menteeId: new mongoose.Types.ObjectId(id) },
            ],
          })
        );
      }

      await Promise.all(deletePromises);

      res.json({
        message: "User and all associated data deleted permanently",
      });
    } else {
      // Soft delete: Mark user as deleted (you can add a deletedAt field to User model)
      // For now, just delete the user
      await User.findByIdAndDelete(id);
      res.json({
        message: "User deleted",
      });
    }
  } catch (error: any) {
    console.error("Error deleting user:", error);
    res.status(500).json({
      error: "Error deleting user",
      message: error.message,
    });
  }
});

/**
 * PUT /api/admin/users/:id
 * Update a user
 */
router.put("/users/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { username, email, isEmailVerified } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        error: "User not found",
      });
    }

    // Update allowed fields
    if (username !== undefined) user.username = username;
    if (email !== undefined) user.email = email.toLowerCase();
    if (isEmailVerified !== undefined) user.isEmailVerified = isEmailVerified;

    await user.save();

    const updatedUser = await User.findById(id).select(
      "-password -refreshToken -passwordResetToken -passwordResetOTP -githubAccessToken"
    );

    res.json({
      message: "User updated successfully",
      user: updatedUser,
    });
  } catch (error: any) {
    console.error("Error updating user:", error);
    res.status(500).json({
      error: "Error updating user",
      message: error.message,
    });
  }
});

/**
 * PATCH /api/admin/users/:id/subscription
 * Update user subscription (cancel, change plan)
 */
router.patch("/users/:id/subscription", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { action, planType } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        error: "User not found",
      });
    }

    if (action === "cancel") {
      // Cancel subscription - set to null
      const previousPlan = user.subscriptionPlan;
      user.subscriptionPlan = null;
      user.subscriptionExpiresAt = null;
      await user.save();

      // Log activity
      await Activity.create({
        action: "subscription_cancelled",
        details: `Admin cancelled subscription for user ${user.username} (${user.email})`,
        userId: user._id,
      });

      // Send cancellation email
      if (user.email) {
        const emailTemplate = emailTemplates.subscriptionCancelled(previousPlan ?? null);
        await sendEmail({
          to: user.email,
          subject: emailTemplate.subject,
          html: emailTemplate.html,
        }).catch((err) => {
          console.error("Failed to send cancellation email:", err);
        });
      }

      const updatedUser = await User.findById(id).select(
        "-password -refreshToken -passwordResetToken -passwordResetOTP -githubAccessToken"
      );

      return res.json({
        message: "Subscription cancelled successfully",
        user: updatedUser,
      });
    } else if (action === "change_plan") {
      // Change subscription plan
      if (!planType || !["pro", "premium", "free"].includes(planType)) {
        return res.status(400).json({
          error: "Invalid plan type. Must be 'pro', 'premium', or 'free'",
        });
      }

      const previousPlan = user.subscriptionPlan;
      
      if (planType === "free") {
        // Set to free (no subscription)
        user.subscriptionPlan = null;
        user.subscriptionExpiresAt = null;
      } else {
        // Set to pro or premium
        user.subscriptionPlan = planType as "pro" | "premium";
        
        // If user already has an active subscription, keep the expiry date
        // Otherwise, set expiry to 1 month from now
        if (!user.subscriptionExpiresAt || new Date(user.subscriptionExpiresAt) <= new Date()) {
          const expiryDate = new Date();
          expiryDate.setMonth(expiryDate.getMonth() + 1);
          user.subscriptionExpiresAt = expiryDate;
        }
      }

      await user.save();

      // Log activity
      await Activity.create({
        action: "subscription_changed",
        details: `Admin changed subscription for user ${user.username} (${user.email}) from ${previousPlan || "free"} to ${planType}`,
        userId: user._id,
      });

      // Send plan change email
      if (user.email) {
        const emailTemplate = emailTemplates.subscriptionChangedByAdmin(
          planType as "pro" | "premium" | "free",
          previousPlan ?? null
        );
        await sendEmail({
          to: user.email,
          subject: emailTemplate.subject,
          html: emailTemplate.html,
        }).catch((err) => {
          console.error("Failed to send plan change email:", err);
        });
      }

      const updatedUser = await User.findById(id).select(
        "-password -refreshToken -passwordResetToken -passwordResetOTP -githubAccessToken"
      );

      return res.json({
        message: `Subscription changed to ${planType} successfully`,
        user: updatedUser,
      });
    } else {
      return res.status(400).json({
        error: "Invalid action. Must be 'cancel' or 'change_plan'",
      });
    }
  } catch (error: any) {
    console.error("Error updating subscription:", error);
    res.status(500).json({
      error: "Error updating subscription",
      message: error.message,
    });
  }
});

export default router;
