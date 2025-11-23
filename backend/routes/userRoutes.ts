import express, { Response } from "express";
import mongoose from "mongoose";
import { verifyToken, AuthRequest } from "../middleware/authMiddleware.js";
import User from "../models/User.js";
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
        user: new mongoose.Types.ObjectId(userId) 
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
