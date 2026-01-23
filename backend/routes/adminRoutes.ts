import express, { Request, Response } from "express";
import mongoose from "mongoose";
import { adminMiddleware } from "../middleware/adminMiddleware.js";
import User from "../models/User.js";
import Organization from "../models/Organization.js";
import Wishlist from "../models/Wishlist.js";
import EmailAlert from "../models/EmailAlert.js";
import DailyStat from "../models/DailyStat.js";
import Activity from "../models/Activity.js";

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
      totalMentors,
    ] = await Promise.all([
      User.countDocuments(),
      Session ? Session.countDocuments() : Promise.resolve(0),
      Organization.countDocuments(),
      Wishlist.countDocuments(),
      EmailAlert.countDocuments(),
      Session ? Session.countDocuments({ status: "Confirmed" }) : Promise.resolve(0),
      Session ? Session.countDocuments({ status: "Completed" }) : Promise.resolve(0),
      Session ? Session.countDocuments({ status: "Cancelled" }) : Promise.resolve(0),
      User.countDocuments({ isMentor: true }),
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

    // Get users by subscription (Github only, not mentors)
    const usersBySubscription = await User.aggregate([
      {
        $match: {
          provider: "github",
          isMentor: { $ne: true },
        },
      },
      {
        $group: {
          _id: "$subscriptionPlan",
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

    // Get recent mentors (last 7 days)
    const recentMentors = await User.countDocuments({
      isMentor: true,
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

        totalMentors,
        recentMentors,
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
        bySubscription: usersBySubscription.reduce(
          (acc, item) => {
            acc[item._id || "free"] = item.count;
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
 * GET /api/admin/sessions/:id
 * Get a specific session by ID
 */
router.get("/sessions/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await loadSessionModel();
    if (!Session) {
      return res.status(503).json({ error: "Session model not available" });
    }

    const session = await Session.findById(id)
      .populate("mentorId", "username email avatar")
      .populate("menteeId", "username email avatar");

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    res.json(session);
  } catch (error: any) {
    console.error("Error fetching session details:", error);
    res.status(500).json({
      error: "Error fetching session details",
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
 * GET /api/admin/subscriptions
 * Get all users with subscription details
 */
router.get("/subscriptions", async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const search = (req.query.search as string) || "";
    const plan = req.query.plan as string;
    const status = req.query.status as string;

    const skip = (page - 1) * limit;

    const query: any = {
      provider: "github",
      isMentor: { $ne: true },
    };

    // Search by username or email
    if (search) {
      query.$or = [
        { username: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    // Filter by plan
    if (plan && plan !== "all") {
      query.subscriptionPlan = plan;
    }

    // Filter by status
    if (status && status !== "all") {
      query.subscriptionStatus = status;
    }

    // Include users who have a specific plan/status OR have ever had a trial
    // This makes the view focused on "subscribers" or "potential subscribers"
    // If no filters are applied, maybe we want to show everyone?
    // For "Subscriptions" page, usually we want to see everyone so we can Upgrade them manually too.
    // So we'll keep the base query open but respect filters.

    const [users, total] = await Promise.all([
      User.find(query)
        .select(
          "username email avatar subscriptionPlan subscriptionStatus subscriptionExpiry trialUsed trialEndDate createdAt totalActiveTime"
        )
        .sort({ subscriptionExpiry: -1, createdAt: -1 }) // Sort by expiry first (active ones top)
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
    console.error("Error fetching subscriptions:", error);
    res.status(500).json({
      error: "Error fetching subscriptions",
      message: error.message,
    });
  }
});

/**
 * PUT /api/admin/users/:id/subscription
 * Update a user's subscription plan and status
 */
router.put("/users/:id/subscription", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { plan, status, expiryDate } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (plan) user.subscriptionPlan = plan;
    if (status) user.subscriptionStatus = status;

    // Handle expiry date
    if (expiryDate) {
      user.subscriptionExpiry = new Date(expiryDate);
    } else if (expiryDate === null) {
      // Allow clearing expiry date (e.g. for lifetime access)
      user.subscriptionExpiry = undefined;
    }

    await user.save();

    res.json({
      message: "Subscription updated successfully",
      user: {
        _id: user._id,
        subscriptionPlan: user.subscriptionPlan,
        subscriptionStatus: user.subscriptionStatus,
        subscriptionExpiry: user.subscriptionExpiry,
      },
    });
  } catch (error: any) {
    console.error("Error updating subscription:", error);
    res.status(500).json({
      error: "Error updating subscription",
      message: error.message,
    });
  }
});

/**
 * POST /api/admin/users/:id/cancel-subscription
 * Cancel a user's subscription immediately
 */
router.post("/users/:id/cancel-subscription", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Set to cancelled/expired
    user.subscriptionStatus = "cancelled";
    // We might want to keep the expiry date effectively "now" or keep it as is until it runs out?
    // Usually canceling means "cancel auto-renew", but if forcing cancel, maybe we want to expire it now.
    // Let's expire it immediately for this admin action.
    user.subscriptionExpiry = new Date(); // Expire now

    await user.save();

    res.json({
      message: "Subscription cancelled successfully",
      user: {
        _id: user._id,
        subscriptionPlan: user.subscriptionPlan,
        subscriptionStatus: user.subscriptionStatus,
        subscriptionExpiry: user.subscriptionExpiry,
      },
    });
  } catch (error: any) {
    console.error("Error cancelling subscription:", error);
    res.status(500).json({
      error: "Error cancelling subscription",
      message: error.message,
    });
  }
});

export default router;
