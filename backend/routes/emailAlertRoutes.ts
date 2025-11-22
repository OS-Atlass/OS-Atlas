import express, { Request, Response } from "express";
import EmailAlert from "../models/EmailAlert.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import Activity from "../models/Activity.js";

const router = express.Router();

// Simple in-memory cache (2 minute TTL for alerts - user-specific)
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
    if (key.startsWith(`alerts:${userId}:`)) {
      cache.delete(key);
    }
  }
}

// GET all alerts for current user
router.get("/", authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Check cache
    const cacheKey = `alerts:${userId}:all`;
    const cached = getCached<{ alerts: unknown[] }>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const alerts = await EmailAlert.find({ user: userId, isActive: true })
      .select("alertType program technology year reminderDaysBefore isActive lastSent createdAt")
      .sort({ createdAt: -1 })
      .lean();

    const result = { alerts };
    setCache(cacheKey, result);
    res.json(result);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching email alerts:", error);
    res.status(500).json({ error: "Failed to fetch alerts", message: errorMessage });
  }
});

// POST create new alert
router.post("/", authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Get user from database to get email
    const User = (await import("../models/User.js")).default;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const { alertType, program, technology, year, reminderDaysBefore, email } = req.body;

    // Validate required fields based on alert type
    if (alertType === "program_announcement" && !program) {
      return res.status(400).json({ error: "Program is required for program announcement alerts" });
    }
    if (alertType === "new_mentorship" && !technology) {
      return res.status(400).json({ error: "Technology is required for mentorship alerts" });
    }
    if (alertType === "application_reminder" && (!program || !reminderDaysBefore)) {
      return res
        .status(400)
        .json({ error: "Program and reminder days are required for application reminders" });
    }

    // Check for duplicate alert
    const existingAlert = await EmailAlert.findOne({
      user: userId,
      alertType,
      program: program || null,
      technology: technology || null,
      year: year || null,
      reminderDaysBefore: reminderDaysBefore || null,
      isActive: true,
    });

    if (existingAlert) {
      return res.status(409).json({ error: "Alert already exists" });
    }

    const alert = await EmailAlert.create({
      user: userId,
      email: email || user.email,
      alertType,
      program,
      technology,
      year,
      reminderDaysBefore,
      isActive: true,
    });

    // Clear cache for this user
    clearUserCache(userId);

    // Send response immediately
    res.status(201).json({ alert });

    // Log activity (fire-and-forget)
    Activity.create({
      user: userId,
      action: "alert_created",
      details: `Created alert for ${alertType}`,
      ipAddress: req.ip,
    }).catch((error) => {
      console.error("Failed to log activity for alert creation:", error);
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error creating email alert:", error);
    res.status(500).json({ error: "Failed to create alert", message: errorMessage });
  }
});

// DELETE deactivate alert
router.delete("/:id", authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const alert = await EmailAlert.findOne({ _id: req.params.id, user: userId });

    if (!alert) {
      return res.status(404).json({ error: "Alert not found" });
    }

    alert.isActive = false;
    await alert.save();

    // Clear cache for this user
    clearUserCache(userId);

    // Log activity (before sending response so errors propagate to try/catch)
    await Activity.create({
      user: userId,
      action: "alert_deleted",
      details: `Deactivated alert ${req.params.id}`,
      ipAddress: req.ip,
    });

    res.json({ message: "Alert deactivated successfully" });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error deactivating alert:", error);
    res.status(500).json({ error: "Failed to deactivate alert", message: errorMessage });
  }
});

export default router;
