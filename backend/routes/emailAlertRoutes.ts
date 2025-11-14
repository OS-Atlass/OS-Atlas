import express, { Request, Response } from "express";
import EmailAlert from "../models/EmailAlert.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

// GET all alerts for current user
router.get("/", authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const alerts = await EmailAlert.find({ user: userId, isActive: true })
      .sort({ createdAt: -1 })
      .lean();

    res.json({ alerts });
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

    res.status(201).json({ alert });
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

    res.json({ message: "Alert deactivated successfully" });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error deactivating alert:", error);
    res.status(500).json({ error: "Failed to deactivate alert", message: errorMessage });
  }
});

export default router;

