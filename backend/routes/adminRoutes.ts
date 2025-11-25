import express, { Request, Response } from "express";
import mongoose from "mongoose";
import { adminMiddleware } from "../middleware/adminMiddleware.js";
import User from "../models/User.js";
import Organization from "../models/Organization.js";
import Wishlist from "../models/Wishlist.js";
import EmailAlert from "../models/EmailAlert.js";
import DailyStat from "../models/DailyStat.js";
import Activity from "../models/Activity.js";
import MentorApplication from "../models/MentorApplication.js";
import { supabaseAdmin } from "../config/supabase.js";
import { sendEmail } from "../utils/emailService.js";
import crypto from "crypto";

const router = express.Router();

// Session model loader - will be loaded at runtime if it exists
let Session: any = null;
const loadSessionModel = async () => {
  if (Session !== null) return Session; // Already loaded or confirmed missing
  try {
    // @ts-expect-error - Session model may not exist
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
 * GET /api/admin/mentors/applications
 * Get all mentor applications (admin only)
 */
router.get("/mentors/applications", async (req: Request, res: Response) => {
  try {
    const { status } = req.query;

    const filter: any = {};
    if (status) {
      filter.status = status;
    }

    const applications = await MentorApplication.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      applications,
      count: applications.length,
    });
  } catch (error: any) {
    console.error("Error fetching mentor applications:", error);
    res.status(500).json({
      error: "Failed to fetch applications",
      message: error.message,
    });
  }
});

/**
 * POST /api/admin/mentors/approve
 * Approve a mentor application and create user account (admin only)
 */
router.post("/mentors/approve", async (req: Request, res: Response) => {
  try {
    const { applicationId } = req.body;

    if (!applicationId) {
      return res.status(400).json({
        error: "Missing application ID",
        message: "Application ID is required",
      });
    }

    // Fetch the application
    const application = await MentorApplication.findById(applicationId);

    if (!application) {
      return res.status(404).json({
        error: "Application not found",
        message: "The specified application does not exist",
      });
    }

    if (application.status !== "PENDING") {
      return res.status(400).json({
        error: "Invalid application status",
        message: `Application is already ${application.status.toLowerCase()}`,
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: application.email });

    if (existingUser) {
      return res.status(400).json({
        error: "User already exists",
        message: "A user with this email already exists",
      });
    }

    // Generate random password (12 characters, alphanumeric only)
    // Use crypto for secure random generation
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let randomPassword = "";
    for (let i = 0; i < 12; i++) {
      randomPassword += chars.charAt(Math.floor(crypto.randomBytes(1)[0] % chars.length));
    }

    // Create Supabase user
    if (!supabaseAdmin) {
      return res.status(500).json({
        error: "Supabase not configured",
        message: "Supabase admin client is not available",
      });
    }

    const { data: supabaseUser, error: supabaseError } =
      await supabaseAdmin.auth.admin.createUser({
        email: application.email,
        password: randomPassword,
        email_confirm: true, // Skip email verification since admin approves
        user_metadata: {
          fullName: application.fullName,
          type: application.type,
        },
      });

    if (supabaseError || !supabaseUser?.user) {
      console.error("Error creating Supabase user:", supabaseError);
      return res.status(500).json({
        error: "Failed to create user account",
        message: supabaseError?.message || "Unknown error creating Supabase user",
      });
    }

    // Create MongoDB user document
    const newUser = new User({
      supabaseId: supabaseUser.user.id,
      email: application.email,
      username: application.email.split("@")[0] + "_" + Date.now().toString().slice(-6), // Generate unique username
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${application.email}`,
      provider: "local",
      isEmailVerified: true,
      isMentor: true, // Mark as mentor
    });

    await newUser.save();

    // Update application status
    application.status = "APPROVED";
    await application.save();

    // Send welcome email with password
    const emailSent = await sendEmail({
      to: application.email,
      subject: "Welcome to OS Atlas - Your Mentor Application is Approved!",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #333;">Welcome to OS Atlas, ${application.fullName}!</h2>
          <p style="color: #666; font-size: 16px;">Great news! Your mentor application has been approved.</p>
          <p style="color: #666; font-size: 16px;">You can now log in to your account using the following credentials:</p>
          <div style="background-color: #f5f5f5; border-radius: 8px; padding: 20px; margin: 30px 0;">
            <p style="margin: 10px 0;"><strong>Email:</strong> ${application.email}</p>
            <p style="margin: 10px 0;"><strong>Password:</strong> <code style="background-color: #e0e0e0; padding: 4px 8px; border-radius: 4px; font-family: monospace;">${randomPassword}</code></p>
          </div>
          <p style="color: #666; font-size: 14px;"><strong>⚠️ Important:</strong> Please change your password after your first login for security.</p>
          <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/login" 
             style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin-top: 16px;">
            Log In to OS Atlas
          </a>
          <p style="color: #999; font-size: 12px; margin-top: 30px;">If you didn't apply to be a mentor, please ignore this email.</p>
        </div>
      `,
    });

    if (!emailSent) {
      console.warn(
        `⚠️  Email not sent to ${application.email}. Password: ${randomPassword}`
      );
      // Still return success, but log the password for manual sharing
    }

    res.json({
      message: "Application approved successfully",
      userId: newUser._id,
      emailSent,
      // In development, return password for testing (remove in production)
      ...(process.env.NODE_ENV !== "production" && { password: randomPassword }),
    });
  } catch (error: any) {
    console.error("Error approving mentor application:", error);
    res.status(500).json({
      error: "Failed to approve application",
      message: error.message,
    });
  }
});

/**
 * POST /api/admin/mentors/reject
 * Reject a mentor application (admin only)
 */
router.post("/mentors/reject", async (req: Request, res: Response) => {
  try {
    const { applicationId, reason } = req.body;

    if (!applicationId) {
      return res.status(400).json({
        error: "Missing application ID",
        message: "Application ID is required",
      });
    }

    // Fetch the application
    const application = await MentorApplication.findById(applicationId);

    if (!application) {
      return res.status(404).json({
        error: "Application not found",
        message: "The specified application does not exist",
      });
    }

    if (application.status !== "PENDING") {
      return res.status(400).json({
        error: "Invalid application status",
        message: `Application is already ${application.status.toLowerCase()}`,
      });
    }

    // Update application status
    application.status = "REJECTED";
    await application.save();

    // Send rejection email
    const emailSent = await sendEmail({
      to: application.email,
      subject: "OS Atlas - Mentor Application Update",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #333;">Thank You for Your Interest</h2>
          <p style="color: #666; font-size: 16px;">Dear ${application.fullName},</p>
          <p style="color: #666; font-size: 16px;">Thank you for applying to become a mentor on OS Atlas. After careful review, we regret to inform you that we are unable to approve your application at this time.</p>
          ${reason ? `<p style="color: #666; font-size: 16px;"><strong>Reason:</strong> ${reason}</p>` : ""}
          <p style="color: #666; font-size: 16px;">We appreciate your interest and encourage you to apply again in the future as our program grows.</p>
          <p style="color: #999; font-size: 12px; margin-top: 30px;">If you have any questions, please feel free to reach out to our support team.</p>
        </div>
      `,
    });

    res.json({
      message: "Application rejected successfully",
      emailSent,
    });
  } catch (error: any) {
    console.error("Error rejecting mentor application:", error);
    res.status(500).json({
      error: "Failed to reject application",
      message: error.message,
    });
  }
});

export default router;
