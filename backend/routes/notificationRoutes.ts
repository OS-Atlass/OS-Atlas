import express, { Response } from "express";
import mongoose from "mongoose";
import { verifyToken, AuthRequest } from "../middleware/authMiddleware.js";
import Notification from "../models/Notification.js";
import Activity from "../models/Activity.js";

const router = express.Router();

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
