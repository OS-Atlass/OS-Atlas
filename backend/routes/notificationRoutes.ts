import express, { Request, Response } from "express";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";
import Notification from "../models/Notification.js";
import EmailAlert from "../models/EmailAlert.js";
import ProgramTimeline from "../models/ProgramTimeline.js";
import Activity from "../models/Activity.js";
import mongoose from "mongoose";

const router = express.Router();

// Simple in-memory cache (2 minute TTL for notifications - user-specific)
const cache = new Map<string, { data: unknown; expires: number }>();
const CACHE_TTL = 2 * 60 * 1000; // 2 minutes

function getCached<T>(key: string): T | null {
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) {
    return cached.data as T;
  }
  cache.delete(key);
  return null;
}

function setCache(key: string, data: unknown): void {
  cache.set(key, { data, expires: Date.now() + CACHE_TTL });
}

function clearUserCache(userId: string): void {
  // Clear all cache entries for this user
  for (const [key] of cache.entries()) {
    if (key.startsWith(`notifications:${userId}:`)) {
      cache.delete(key);
    }
  }
}

/**
 * GET /api/notifications
 * Get all notifications for the authenticated user
 * Query params:
 * - type: filter by notification type
 * - unread: true/false to filter by read status
 * - limit: number of notifications to return (default: 50)
 * - offset: pagination offset (default: 0)
 */
router.get("/", authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const userId = authReq.user?.id || authReq.user?._id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { type, unread, limit = "50", offset = "0" } = req.query;
    const limitNum = parseInt(limit as string, 10);
    const offsetNum = parseInt(offset as string, 10);

    // Create cache key
    const cacheKey = `notifications:${userId}:${type || "all"}:${unread || "all"}:${limitNum}:${offsetNum}`;
    const cached = getCached<{ notifications: unknown[]; total: number; unreadCount: number }>(
      cacheKey
    );
    if (cached) {
      return res.json(cached);
    }

    // Build query
    const query: any = { user: new mongoose.Types.ObjectId(userId) };
    if (type) {
      query.type = type;
    }
    if (unread === "true") {
      query.isRead = false;
    } else if (unread === "false") {
      query.isRead = true;
    }

    // Get notifications
    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(limitNum)
      .skip(offsetNum)
      .lean();

    // Get total count
    const total = await Notification.countDocuments(query);

    // Get unread count
    const unreadCount = await Notification.countDocuments({
      user: new mongoose.Types.ObjectId(userId),
      isRead: false,
    });

    const result = {
      notifications,
      total,
      unreadCount,
      limit: limitNum,
      offset: offsetNum,
    };

    setCache(cacheKey, result);
    res.json(result);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching notifications:", error);
    res.status(500).json({ error: "Failed to fetch notifications", message: errorMessage });
  }
});

/**
 * GET /api/notifications/unread
 * Get unread notifications count and recent unread notifications
 */
router.get("/unread", authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const userId = authReq.user?.id || authReq.user?._id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const cacheKey = `notifications:${userId}:unread`;
    const cached = getCached<{ count: number; recent: unknown[] }>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const count = await Notification.countDocuments({
      user: new mongoose.Types.ObjectId(userId),
      isRead: false,
    });

    const recent = await Notification.find({
      user: new mongoose.Types.ObjectId(userId),
      isRead: false,
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    const result = { count, recent };
    setCache(cacheKey, result);
    res.json(result);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching unread notifications:", error);
    res.status(500).json({ error: "Failed to fetch unread notifications", message: errorMessage });
  }
});

/**
 * GET /api/notifications/alerts
 * Get email alerts for the user
 */
router.get("/alerts", authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const userId = authReq.user?.id || authReq.user?._id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const cacheKey = `notifications:${userId}:alerts`;
    const cached = getCached<{ alerts: unknown[] }>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const alerts = await EmailAlert.find({
      user: new mongoose.Types.ObjectId(userId),
      isActive: true,
    })
      .select("alertType program technology year reminderDaysBefore isActive lastSent createdAt")
      .sort({ createdAt: -1 })
      .lean();

    const result = { alerts };
    setCache(cacheKey, result);
    res.json(result);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching alerts:", error);
    res.status(500).json({ error: "Failed to fetch alerts", message: errorMessage });
  }
});

/**
 * GET /api/notifications/upcoming-programs
 * Get upcoming program deadlines and announcements
 */
router.get("/upcoming-programs", authMiddleware, async (req: Request, res: Response) => {
  try {
    const currentDate = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(currentDate.getDate() + 30);

    const cacheKey = `notifications:upcoming-programs:${currentDate.toISOString().split("T")[0]}`;
    const cached = getCached<{ upcomingPrograms: unknown[] }>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const timelines = await ProgramTimeline.find({
      year: { $gte: currentDate.getFullYear() },
    }).lean();

    const upcomingPrograms: Array<{
      program: string;
      year: number;
      phase: {
        name: string;
        start_date: Date;
        end_date: Date;
        description?: string;
      };
      days_remaining: number;
      is_upcoming: boolean; // true if starting soon, false if ending soon
      application_url?: string;
      official_url?: string;
    }> = [];

    timelines.forEach((timeline) => {
      timeline.phases.forEach((phase) => {
        const startDate = new Date(phase.start_date);
        const endDate = new Date(phase.end_date);
        const now = new Date();

        // Check if phase is starting soon (within 30 days)
        if (startDate >= now && startDate <= thirtyDaysFromNow) {
          const daysRemaining = Math.ceil(
            (startDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
          );
          upcomingPrograms.push({
            program: timeline.program,
            year: timeline.year,
            phase: {
              name: phase.name,
              start_date: startDate,
              end_date: endDate,
              description: phase.description,
            },
            days_remaining: daysRemaining,
            is_upcoming: true,
            application_url: timeline.application_url,
            official_url: timeline.official_url,
          });
        }

        // Check if phase is ending soon (within 30 days)
        if (endDate >= now && endDate <= thirtyDaysFromNow && endDate > startDate) {
          const daysRemaining = Math.ceil(
            (endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
          );
          upcomingPrograms.push({
            program: timeline.program,
            year: timeline.year,
            phase: {
              name: phase.name,
              start_date: startDate,
              end_date: endDate,
              description: phase.description,
            },
            days_remaining: daysRemaining,
            is_upcoming: false,
            application_url: timeline.application_url,
            official_url: timeline.official_url,
          });
        }
      });
    });

    // Sort by days remaining (soonest first)
    upcomingPrograms.sort((a, b) => a.days_remaining - b.days_remaining);

    const result = { upcomingPrograms };
    setCache(cacheKey, result);
    res.json(result);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching upcoming programs:", error);
    res.status(500).json({ error: "Failed to fetch upcoming programs", message: errorMessage });
  }
});

/**
 * GET /api/notifications/pr-merges
 * Get recent PR merge notifications from activities
 */
router.get("/pr-merges", authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const userId = authReq.user?.id || authReq.user?._id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { limit = "20" } = req.query;
    const limitNum = parseInt(limit as string, 10);

    const cacheKey = `notifications:${userId}:pr-merges:${limitNum}`;
    const cached = getCached<{ prMerges: unknown[] }>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    // Get PR merge activities
    const prMerges = await Activity.find({
      user: new mongoose.Types.ObjectId(userId),
      action: "pr_merged",
    })
      .sort({ createdAt: -1 })
      .limit(limitNum)
      .lean();

    const result = { prMerges };
    setCache(cacheKey, result);
    res.json(result);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching PR merges:", error);
    res.status(500).json({ error: "Failed to fetch PR merges", message: errorMessage });
  }
});

/**
 * GET /api/notifications/assigned-issues
 * Get assigned issues for the user (from GitHub API via analytics endpoint)
 */
router.get("/assigned-issues", authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const userId = authReq.user?.id || authReq.user?._id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { limit = "50", refresh } = req.query;
    const limitNum = parseInt(limit as string, 10);
    const forceRefresh = refresh === "true" || refresh === "1";

    const cacheKey = `notifications:${userId}:assigned-issues:${limitNum}:${forceRefresh}`;
    if (!forceRefresh) {
      const cached = getCached<{ assignedIssues: unknown[]; total: number }>(cacheKey);
      if (cached) {
        return res.json(cached);
      }
    }

    // Get user to fetch GitHub token
    const User = (await import("../models/User.js")).default;
    const user = await User.findById(userId).select("+githubAccessToken");
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Get GitHub username
    let githubUsername = user.username;
    if (user.githubId) {
      // Try to get username from GitHub ID
      const GITHUB_API_BASE = process.env.GITHUB_API_BASE || "https://api.github.com";
      const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

      try {
        const axios = (await import("axios")).default;
        const response = await axios.get(`${GITHUB_API_BASE}/user/${user.githubId}`, {
          headers: GITHUB_TOKEN ? { Authorization: `token ${GITHUB_TOKEN}` } : {},
        });
        if (response.data?.login) {
          githubUsername = response.data.login;
        }
      } catch (error) {
        console.warn("Could not fetch GitHub username from ID, using stored username");
      }
    }

    if (!githubUsername || githubUsername.trim() === "") {
      return res.status(400).json({
        error: "GitHub username not found",
        message: "Please connect your GitHub account to view assigned issues.",
      });
    }

    // Use user's GitHub access token if available
    const userAccessToken = user.decryptGitHubToken();

    if (!userAccessToken && !user.githubId) {
      return res.status(400).json({
        error: "GitHub account not connected",
        message: "Please connect your GitHub account to view assigned issues.",
      });
    }

    // Get verified username
    let verifiedUsername = githubUsername;
    if (userAccessToken) {
      try {
        const GITHUB_API_BASE = process.env.GITHUB_API_BASE || "https://api.github.com";
        const axios = (await import("axios")).default;
        const response = await axios.get(`${GITHUB_API_BASE}/user`, {
          headers: { Authorization: `Bearer ${userAccessToken}` },
        });
        if (response.data?.login) {
          verifiedUsername = response.data.login;
        }
      } catch (error) {
        console.warn("Could not fetch authenticated user info, using stored username");
      }
    }

    // Fetch assigned issues from GitHub
    const GITHUB_API_BASE = process.env.GITHUB_API_BASE || "https://api.github.com";
    const axios = (await import("axios")).default;
    const issuesUrl = `${GITHUB_API_BASE}/search/issues?q=assignee:${verifiedUsername}+type:issue+state:open&sort=updated&order=desc&per_page=${limitNum}`;

    const headers: Record<string, string> = {
      Accept: "application/vnd.github.v3+json",
    };
    if (userAccessToken) {
      headers.Authorization = `Bearer ${userAccessToken}`;
    } else if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `token ${process.env.GITHUB_TOKEN}`;
    }

    const response = await axios.get(issuesUrl, { headers });
    const issuesData = response.data;

    if (!issuesData || !issuesData.items) {
      const result = { assignedIssues: [], total: 0 };
      setCache(cacheKey, result);
      return res.json(result);
    }

    // Format issues
    const assignedIssues = issuesData.items.map((item: any) => {
      let repoFullName = "";
      let repoName = "";
      let repoUrl = "";

      if (item.repository_url) {
        const match = item.repository_url.match(/\/repos\/([^\/]+)\/([^\/]+)/);
        if (match) {
          repoFullName = `${match[1]}/${match[2]}`;
          repoName = match[2];
          repoUrl = `https://github.com/${repoFullName}`;
        }
      }

      return {
        id: item.id,
        number: item.number,
        title: item.title,
        state: item.state,
        url: item.html_url,
        createdAt: item.created_at,
        updatedAt: item.updated_at,
        repository: {
          fullName: repoFullName,
          name: repoName,
          url: repoUrl,
        },
        author: {
          login: item.user?.login || "",
          avatarUrl: item.user?.avatar_url || "",
        },
        assignees:
          item.assignees?.map((assignee: any) => ({
            login: assignee.login,
            avatarUrl: assignee.avatar_url,
          })) || [],
        labels:
          item.labels?.map((label: any) => ({
            name: label.name,
            color: label.color,
          })) || [],
      };
    });

    const result = {
      assignedIssues,
      total: issuesData.total_count || assignedIssues.length,
    };

    setCache(cacheKey, result);
    res.json(result);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching assigned issues:", error);
    res.status(500).json({
      error: "Failed to fetch assigned issues",
      message: errorMessage,
    });
  }
});

/**
 * GET /api/notifications/recent-activity
 * Get recent activities (PRs, issues, etc.) for the user
 */
router.get("/recent-activity", authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const userId = authReq.user?.id || authReq.user?._id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { limit = "30", types } = req.query;
    const limitNum = parseInt(limit as string, 10);

    // Parse types if provided (comma-separated)
    const activityTypes = types
      ? (types as string).split(",").map((t) => t.trim())
      : ["pr_merged", "pr_opened", "pr_closed", "issue_opened", "issue_closed", "issue_assigned"];

    const cacheKey = `notifications:${userId}:recent-activity:${limitNum}:${activityTypes.join(",")}`;
    const cached = getCached<{ activities: unknown[] }>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const activities = await Activity.find({
      user: new mongoose.Types.ObjectId(userId),
      action: { $in: activityTypes },
    })
      .sort({ createdAt: -1 })
      .limit(limitNum)
      .lean();

    const result = { activities };
    setCache(cacheKey, result);
    res.json(result);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching recent activity:", error);
    res.status(500).json({ error: "Failed to fetch recent activity", message: errorMessage });
  }
});

/**
 * PATCH /api/notifications/:id/read
 * Mark a notification as read
 */
router.patch("/:id/read", authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const userId = authReq.user?.id || authReq.user?._id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const notification = await Notification.findOne({
      _id: req.params.id,
      user: new mongoose.Types.ObjectId(userId),
    });

    if (!notification) {
      return res.status(404).json({ error: "Notification not found" });
    }

    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();

    // Clear cache for this user
    clearUserCache(userId);

    res.json({ message: "Notification marked as read", notification });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error marking notification as read:", error);
    res.status(500).json({ error: "Failed to mark notification as read", message: errorMessage });
  }
});

/**
 * PATCH /api/notifications/read-all
 * Mark all notifications as read for the user
 */
router.patch("/read-all", authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const userId = authReq.user?.id || authReq.user?._id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const result = await Notification.updateMany(
      {
        user: new mongoose.Types.ObjectId(userId),
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      }
    );

    // Clear cache for this user
    clearUserCache(userId);

    res.json({
      message: "All notifications marked as read",
      updatedCount: result.modifiedCount,
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error marking all notifications as read:", error);
    res
      .status(500)
      .json({ error: "Failed to mark all notifications as read", message: errorMessage });
  }
});

/**
 * DELETE /api/notifications/:id
 * Delete a notification
 */
router.delete("/:id", authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const userId = authReq.user?.id || authReq.user?._id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      user: new mongoose.Types.ObjectId(userId),
    });

    if (!notification) {
      return res.status(404).json({ error: "Notification not found" });
    }

    // Clear cache for this user
    clearUserCache(userId);

    res.json({ message: "Notification deleted successfully" });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error deleting notification:", error);
    res.status(500).json({ error: "Failed to delete notification", message: errorMessage });
  }
});

/**
 * POST /api/notifications
 * Create a custom notification (for system/admin use)
 */
router.post("/", authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const userId = authReq.user?.id || authReq.user?._id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { type, title, message, link, metadata } = req.body;

    if (!type || !title || !message) {
      return res.status(400).json({ error: "Type, title, and message are required" });
    }

    const notification = await Notification.create({
      user: new mongoose.Types.ObjectId(userId),
      type,
      title,
      message,
      link,
      metadata: metadata || {},
      isRead: false,
    });

    // Clear cache for this user
    clearUserCache(userId);

    res.status(201).json({ notification });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error creating notification:", error);
    res.status(500).json({ error: "Failed to create notification", message: errorMessage });
  }
});

export default router;
