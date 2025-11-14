import express, { Request, Response } from "express";
import CommunitySuggestion from "../models/CommunitySuggestion.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

// GET all suggestions for an organization (public - approved only)
router.get("/organization/:slug", async (req: Request, res: Response) => {
  try {
    const suggestions = await CommunitySuggestion.find({
      organization: req.params.slug,
      status: "approved",
    })
      .sort({ createdAt: -1 })
      .populate("submittedBy", "username avatar")
      .lean();

    res.json({ suggestions });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching suggestions:", error);
    res.status(500).json({ error: "Failed to fetch suggestions", message: errorMessage });
  }
});

// POST submit new suggestion
router.post("/", authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const {
      organization,
      organizationName,
      suggestionType,
      field,
      currentValue,
      suggestedValue,
      additionalInfo,
      links,
    } = req.body;

    // Validate required fields
    if (!organization || !organizationName || !suggestionType || !suggestedValue) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const suggestion = await CommunitySuggestion.create({
      organization,
      organizationName,
      suggestionType,
      field,
      currentValue,
      suggestedValue,
      additionalInfo,
      links: links || [],
      status: "pending",
      submittedBy: userId,
    });

    res.status(201).json({
      suggestion,
      message: "Suggestion submitted successfully. It will be reviewed by moderators.",
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error submitting suggestion:", error);
    res.status(500).json({ error: "Failed to submit suggestion", message: errorMessage });
  }
});

// GET pending suggestions (admin only)
router.get("/admin/pending", authMiddleware, async (req: Request, res: Response) => {
  try {
    const suggestions = await CommunitySuggestion.find({ status: "pending" })
      .sort({ createdAt: -1 })
      .populate("submittedBy", "username email")
      .lean();

    res.json({ suggestions });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching pending suggestions:", error);
    res.status(500).json({ error: "Failed to fetch pending suggestions", message: errorMessage });
  }
});

// PATCH approve/reject suggestion (admin only)
router.patch("/:id/status", authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const { status, reviewNotes } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const suggestion = await CommunitySuggestion.findById(req.params.id);

    if (!suggestion) {
      return res.status(404).json({ error: "Suggestion not found" });
    }

    suggestion.status = status;
    suggestion.reviewedBy = userId;
    suggestion.reviewedAt = new Date();
    if (reviewNotes) {
      suggestion.reviewNotes = reviewNotes;
    }

    await suggestion.save();

    res.json({ suggestion, message: `Suggestion ${status} successfully` });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error updating suggestion status:", error);
    res.status(500).json({ error: "Failed to update suggestion", message: errorMessage });
  }
});

export default router;

