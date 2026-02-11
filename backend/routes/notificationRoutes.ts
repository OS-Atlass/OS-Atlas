import express, { Response } from "express";
import mongoose from "mongoose";
import { verifyToken, AuthRequest } from "../middleware/authMiddleware.js";
import Notification from "../models/Notification.js";
import Activity from "../models/Activity.js";
import ProgramTimeline from "../models/ProgramTimeline.js";

const router = express.Router();

// 30 days lookahead for deadline notifications
const DEADLINE_NOTIFICATION_WINDOW_DAYS = 30;

// Helper to check and create deadline notifications
async function checkAndCreateDeadlineNotifications(userId: string) {
  try {
    const currentDate = new Date();
    const lookaheadDate = new Date();
    lookaheadDate.setDate(currentDate.getDate() + DEADLINE_NOTIFICATION_WINDOW_DAYS);

    const timelines = await ProgramTimeline.find({
      year: { $gte: currentDate.getFullYear() },
    }).lean();

    for (const timeline of timelines) {
      for (const phase of timeline.phases) {
        const startDate = new Date(phase.start_date);
        const endDate = new Date(phase.end_date);

        // --- 1. Announcement (Start Date) ---
        // Notify if starting soon (within window) OR if it started recently (e.g., last 3 days) to ensure users don't miss "just started" events
        const recentStartWindow = new Date(currentDate);
        recentStartWindow.setDate(currentDate.getDate() - 3);

        if (startDate >= recentStartWindow && startDate <= lookaheadDate) {
          const exists = await Notification.findOne({
            user: new mongoose.Types.ObjectId(userId),
            type: "program_update",
            "data.programName": timeline.program,
            "data.phaseName": phase.name,
            "data.year": timeline.year,
            "data.timelineEventType": "start", // Distinct from deadline
          });

          if (!exists) {
            const daysDiff = Math.ceil(
              (startDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24)
            );
            let titlePrefix = "📢 Announcement:";
            let bodyText = "";

            if (daysDiff > 0) {
              titlePrefix = "⏳ Coming Soon:";
              bodyText = `starts in ${daysDiff} days`;
            } else if (daysDiff === 0) {
              titlePrefix = "🚀 Happening Now:";
              bodyText = `starts today`;
            } else {
              titlePrefix = "✅ Just Started:";
              bodyText = `started recently`;
            }

            await Notification.create({
              user: new mongoose.Types.ObjectId(userId),
              type: "program_update",
              title: `${titlePrefix} ${timeline.program} - ${phase.name}`,
              message: `The ${phase.name} phase for ${timeline.program} ${bodyText} (${startDate.toLocaleDateString()}). ${phase.description || ""}`,
              data: {
                programName: timeline.program,
                phaseName: phase.name,
                year: timeline.year,
                organizationName: timeline.program,
                timelineEventType: "start",
              },
            });
            console.log(
              `✅ Created announcement notification for user ${userId}: ${timeline.program} ${phase.name}`
            );
          }
        }

        // --- 2. Deadline (End Date) ---
        // Check if deadline is approaching (within window)
        if (endDate >= currentDate && endDate <= lookaheadDate) {
          // Check if notification already exists
          const exists = await Notification.findOne({
            user: new mongoose.Types.ObjectId(userId),
            type: "program_update",
            "data.programName": timeline.program,
            "data.phaseName": phase.name,
            "data.year": timeline.year,
            "data.timelineEventType": "end", // Distinct from announcement
          });

          if (!exists) {
            const daysRemaining = Math.max(
              0,
              Math.ceil((endDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24))
            );

            const baseMessage = `The ${phase.name} phase for ${timeline.program} ends in ${daysRemaining} days (${endDate.toLocaleDateString()}).`;
            const description = phase.description
              ? ` ${phase.description}`
              : " Make sure to complete your tasks!";

            await Notification.create({
              user: new mongoose.Types.ObjectId(userId),
              type: "program_update",
              title: `📅 Deadline Approaching: ${timeline.program} - ${phase.name}`,
              message: `${baseMessage}${description}`,
              data: {
                programName: timeline.program,
                phaseName: phase.name,
                year: timeline.year,
                organizationName: timeline.program,
                timelineEventType: "end",
              },
            });
            console.log(
              `✅ Created deadline notification for user ${userId}: ${timeline.program} ${phase.name}`
            );
          }
        }
      }
    }
  } catch (error) {
    console.error("Error creating deadline notifications:", error);
  }
}

// Get user's notifications with pagination
router.get(
  "/",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const userId = authReq.user.id || authReq.user._id;

      // Check for deadline notifications (lazy creation)
      if (userId) {
        await checkAndCreateDeadlineNotifications(userId.toString());
      }

      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const skip = (page - 1) * limit;

      // Get filter parameters
      const type = req.query.type as string;
      const unreadOnly = req.query.unread === "true";

      // Build query
      const query: any = { user: new mongoose.Types.ObjectId(userId) };
      if (type) query.type = type;
      if (unreadOnly) query.isRead = false;

      // Get notifications with pagination
      const notifications = await Notification.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("data.organizationId", "name slug image_url")
        .populate("data.senderId", "username avatar")
        .lean();

      // Get total count for pagination
      const totalCount = await Notification.countDocuments(query);
      const unreadCount = await Notification.countDocuments({
        user: new mongoose.Types.ObjectId(userId),
        isRead: false,
      });

      res.json({
        notifications,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit),
          hasNextPage: page * limit < totalCount,
          hasPrevPage: page > 1,
        },
        unreadCount,
      });
    } catch (error: any) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({
        message: "Error fetching notifications",
        error: error.message,
      });
    }
  }
);

// Get unread notifications count
router.get(
  "/unread-count",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const userId = authReq.user.id || authReq.user._id;
      const unreadCount = await Notification.countDocuments({
        user: new mongoose.Types.ObjectId(userId),
        isRead: false,
      });

      res.json({ unreadCount });
    } catch (error: any) {
      console.error("Error fetching unread count:", error);
      res.status(500).json({
        message: "Error fetching unread count",
        error: error.message,
      });
    }
  }
);

// Mark notification as read
router.patch(
  "/:id/read",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const userId = authReq.user.id || authReq.user._id;
      const notificationId = req.params.id;

      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(notificationId)) {
        return res.status(400).json({ message: "Invalid notification ID" });
      }

      // Update notification - only if it belongs to the user
      const notification = await Notification.findOneAndUpdate(
        {
          _id: new mongoose.Types.ObjectId(notificationId),
          user: new mongoose.Types.ObjectId(userId),
        },
        { isRead: true },
        { new: true }
      );

      if (!notification) {
        return res.status(404).json({ message: "Notification not found" });
      }

      res.json({ message: "Notification marked as read", notification });
    } catch (error: any) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({
        message: "Error marking notification as read",
        error: error.message,
      });
    }
  }
);

// Mark all notifications as read
router.patch(
  "/mark-all-read",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const userId = authReq.user.id || authReq.user._id;

      // Update all unread notifications for the user
      const result = await Notification.updateMany(
        {
          user: new mongoose.Types.ObjectId(userId),
          isRead: false,
        },
        { isRead: true }
      );

      res.json({
        message: "All notifications marked as read",
        modifiedCount: result.modifiedCount,
      });
    } catch (error: any) {
      console.error("Error marking all notifications as read:", error);
      res.status(500).json({
        message: "Error marking all notifications as read",
        error: error.message,
      });
    }
  }
);

// Delete notification
router.delete(
  "/:id",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const userId = authReq.user.id || authReq.user._id;
      const notificationId = req.params.id;

      // Validate ObjectId
      if (!mongoose.Types.ObjectId.isValid(notificationId)) {
        return res.status(400).json({ message: "Invalid notification ID" });
      }

      // Delete notification - only if it belongs to the user
      const notification = await Notification.findOneAndDelete({
        _id: new mongoose.Types.ObjectId(notificationId),
        user: new mongoose.Types.ObjectId(userId),
      });

      if (!notification) {
        return res.status(404).json({ message: "Notification not found" });
      }

      res.json({ message: "Notification deleted successfully" });
    } catch (error: any) {
      console.error("Error deleting notification:", error);
      res.status(500).json({
        message: "Error deleting notification",
        error: error.message,
      });
    }
  }
);

// Create notification (for testing or admin use)
router.post(
  "/",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { type, title, message, data } = req.body;

      // Validate required fields
      if (!type || !title || !message) {
        return res.status(400).json({
          message: "Missing required fields: type, title, message",
        });
      }

      // Validate type
      const validTypes = [
        "pr_merged",
        "pr_closed",
        "issue_assigned",
        "message",
        "program_update",
        "organization_update",
      ];
      if (!validTypes.includes(type)) {
        return res.status(400).json({
          message: "Invalid notification type",
          validTypes,
        });
      }

      const userId = authReq.user.id || authReq.user._id;

      const notification = new Notification({
        user: new mongoose.Types.ObjectId(userId),
        type,
        title,
        message,
        data: data || {},
      });

      await notification.save();

      // Log activity
      await Activity.create({
        user: new mongoose.Types.ObjectId(userId),
        action: "notification_created",
        details: `Created notification: ${title}`,
      });

      res.status(201).json({
        message: "Notification created successfully",
        notification,
      });
    } catch (error: any) {
      console.error("Error creating notification:", error);
      res.status(500).json({
        message: "Error creating notification",
        error: error.message,
      });
    }
  }
);

export default router;
