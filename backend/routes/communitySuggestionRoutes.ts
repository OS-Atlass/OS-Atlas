import express, { Request, Response } from "express";
import CommunitySuggestion from "../models/CommunitySuggestion.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import Organization from "../models/Organization.js";
import Activity from "../models/Activity.js";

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

    // Log activity
    await Activity.create({
      user: userId,
      action: "suggestion_created",
      details: `New suggestion for ${organizationName}`,
      ipAddress: req.ip,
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

import { adminMiddleware } from "../middleware/adminMiddleware.js";

// GET suggestions (admin only)
router.get("/admin/suggestions", adminMiddleware, async (req: Request, res: Response) => {
  try {
    const { status } = req.query;
    const query: any = {};

    if (status && status !== "all") {
      query.status = status;
    }

    const suggestions = await CommunitySuggestion.find(query)
      .sort({ createdAt: -1 })
      .populate("submittedBy", "username email")
      .lean();

    res.json({ suggestions });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching suggestions:", error);
    res.status(500).json({ error: "Failed to fetch suggestions", message: errorMessage });
  }
});

// PATCH approve/reject suggestion (admin only)
// PATCH approve/reject suggestion (admin only)
router.patch("/:id/status", adminMiddleware, async (req: Request, res: Response) => {
  try {
    // Admin ID from adminMiddleware
    const adminId = (req as any).admin?.id;

    // Defensive check: verify adminId is present
    if (!adminId) {
      return res.status(500).json({
        error: "Internal server error",
        message: "Admin ID is missing from request context",
      });
    }

    const { status, reviewNotes, suggestedValue, additionalInfo, links } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const suggestion = await CommunitySuggestion.findById(req.params.id);

    if (!suggestion) {
      return res.status(404).json({ error: "Suggestion not found" });
    }

    // If approving, update the organization
    if (status === "approved") {
      const organization = await Organization.findOne({
        slug: suggestion.organization,
      });

      if (!organization) {
        return res.status(404).json({ error: "Organization not found" });
      }

      // Use provided values (Edit & Approve) or original suggestion values
      const finalValue = suggestedValue || suggestion.suggestedValue;
      const finalLinks = links || suggestion.links;

      // Apply changes based on suggestion type
      switch (suggestion.suggestionType) {
        case "add_technology":
          // Guard: initialize technologies array if undefined (for older docs)
          if (!organization.technologies) {
            organization.technologies = [];
          }
          if (!organization.technologies.includes(finalValue)) {
            organization.technologies.push(finalValue);
          }
          break;

        case "add_mentor_link":
          // Assuming mentor_profile.availability is used for generic links for now
          // or we could add a new field. For now, let's append to description or a specific field if it existed.
          // Since there isn't a direct "mentor links" array, we'll add it to communication_channels for visibility
          // or create a new field if we could. Let's stick to communication_channels for now as a safe fallback
          // OR better, let's add it to a new field if we modify the model.
          // Given the constraints, let's add to communication_channels with a prefix if it's a link
          // Actually, let's look at the model. `mentor_profile` has `availability` and `languages`.
          // Let's add it to `communication_channels` for now.
          if (finalLinks && finalLinks.length > 0) {
            const linkStr = `${finalLinks[0].label}: ${finalLinks[0].url}`;
            if (!organization.communication_channels?.includes(linkStr)) {
              if (!organization.communication_channels) organization.communication_channels = [];
              organization.communication_channels.push(linkStr);
            }
          }
          break;

        case "add_community_chat":
          if (finalLinks && finalLinks.length > 0) {
            const linkStr = finalLinks[0].url;
            if (!organization.communication_channels?.includes(linkStr)) {
              if (!organization.communication_channels) organization.communication_channels = [];
              organization.communication_channels.push(linkStr);
            }
          }
          break;

        case "update_description":
          organization.description = finalValue;
          break;

        case "add_logo":
          organization.image_url = finalValue;
          break;

        case "update_github_link":
          organization.github_url = finalValue;
          break;

        case "add_other":
          // No automatic update for "other", just mark as approved
          break;
      }

      await organization.save();

      // Update suggestion with final values used
      if (suggestedValue) suggestion.suggestedValue = suggestedValue;
      if (additionalInfo) suggestion.additionalInfo = additionalInfo;
      if (links) suggestion.links = links;
    }

    suggestion.status = status;
    suggestion.reviewedBy = adminId; // Store admin ID
    suggestion.reviewedAt = new Date();
    if (reviewNotes) {
      suggestion.reviewNotes = reviewNotes;
    }

    await suggestion.save();

    // Log activity
    await Activity.create({
      user: adminId,
      action: status === "approved" ? "suggestion_approved" : "suggestion_rejected",
      details: `Suggestion for ${suggestion.organizationName} was ${status}`,
      ipAddress: req.ip,
    });

    res.json({ suggestion, message: `Suggestion ${status} successfully` });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error updating suggestion status:", error);
    res.status(500).json({ error: "Failed to update suggestion", message: errorMessage });
  }
});

export default router;
