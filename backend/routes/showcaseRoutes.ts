import express, { Request, Response } from "express";
import mongoose from "mongoose";
import ShowcaseProject from "../models/ShowcaseProject.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import Activity from "../models/Activity.js";

const router = express.Router();

// Simple in-memory cache (3 minute TTL for showcase)
const cache = new Map<string, { data: unknown; expires: number }>();
const CACHE_TTL = 3 * 60 * 1000; // 3 minutes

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

// GET all approved showcase projects (public)
// Also includes user's own pending projects if authenticated
router.get("/", async (req: Request, res: Response) => {
  try {
    const { program, year, organization, limit = 50 } = req.query;

    // Try to get user ID if authenticated (optional)
    let userId: string | undefined;
    try {
      // Check if auth header exists
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith("Bearer ")) {
        const token = authHeader.split(" ")[1];

        // Try to verify token and get user
        const { verifyAccessToken } = await import("../utils/tokenUtils.js");
        try {
          const decoded = verifyAccessToken(token);
          userId = decoded.id;
        } catch {
          // JWT failed, try Supabase
          const { supabaseAdmin } = await import("../config/supabase.js");
          if (supabaseAdmin) {
            const {
              data: { user: supabaseUser },
              error,
            } = await supabaseAdmin.auth.getUser(token);
            if (!error && supabaseUser) {
              const User = (await import("../models/User.js")).default;
              const user = await User.findOne({
                $or: [
                  { supabaseId: supabaseUser.id },
                  { email: supabaseUser.email?.toLowerCase() },
                ],
              });
              if (user) {
                userId =
                  user._id instanceof mongoose.Types.ObjectId
                    ? user._id.toString()
                    : String(user._id);
              }
            }
          }
        }
      }
    } catch {
      // Auth failed, continue without user
    }

    // Create cache key (include userId for pending projects)
    const cacheKey = `showcase:${program || "all"}:${year || "all"}:${organization || "all"}:${limit}:${userId || "public"}`;
    const cached = getCached<{ projects: unknown[]; pendingCount: number }>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const query: any = { status: "approved" };

    if (program) {
      query.program = program;
    }
    if (year) {
      query.year = parseInt(year as string);
    }
    if (organization) {
      query.organization = organization;
    }

    // Get approved projects
    const approvedProjects = await ShowcaseProject.find(query)
      .select(
        "projectName studentName organization organizationName program year description proposalUrl projectUrl codeUrl tags status submittedBy createdAt"
      )
      .sort({ year: -1, createdAt: -1 })
      .limit(parseInt(limit as string))
      .populate("submittedBy", "username avatar")
      .lean();

    // If user is authenticated, also get their pending projects
    let userPendingProjects: any[] = [];
    if (userId) {
      const pendingQuery: any = {
        status: "pending",
        submittedBy: userId,
      };
      if (program) {
        pendingQuery.program = program;
      }
      if (year) {
        pendingQuery.year = parseInt(year as string);
      }

      userPendingProjects = await ShowcaseProject.find(pendingQuery)
        .select(
          "projectName studentName organization organizationName program year description proposalUrl projectUrl codeUrl tags status submittedBy createdAt"
        )
        .sort({ createdAt: -1 })
        .populate("submittedBy", "username avatar")
        .lean();
    }

    const result = {
      projects: [...approvedProjects, ...userPendingProjects],
      pendingCount: userPendingProjects.length,
    };
    setCache(cacheKey, result);
    res.json(result);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching showcase projects:", error);
    res.status(500).json({ error: "Failed to fetch projects", message: errorMessage });
  }
});

// GET single project
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const project = await ShowcaseProject.findOne({
      _id: req.params.id,
      status: "approved",
    })
      .populate("submittedBy", "username avatar")
      .lean();

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    res.json({ project });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching showcase project:", error);
    res.status(500).json({ error: "Failed to fetch project", message: errorMessage });
  }
});

// POST submit new showcase project
router.post("/", authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const {
      projectName,
      studentName,
      studentEmail,
      organization,
      organizationName,
      program,
      year,
      description,
      proposalUrl,
      projectUrl,
      codeUrl,
      tags,
    } = req.body;

    // Validate required fields
    if (!projectName || !studentName || !organizationName || !program || !year || !description) {
      return res.status(400).json({
        error: "Missing required fields",
        details: {
          projectName: !projectName,
          studentName: !studentName,
          organizationName: !organizationName,
          program: !program,
          year: !year,
          description: !description,
        },
      });
    }

    const project = await ShowcaseProject.create({
      projectName,
      studentName,
      studentEmail,
      organization: organization || organizationName, // Use organizationName as fallback
      organizationName,
      program,
      year: parseInt(year),
      description,
      proposalUrl,
      projectUrl,
      codeUrl,
      tags: tags || [],
      status: "pending",
      submittedBy: userId,
    });

    // Log activity
    await Activity.create({
      user: userId,
      action: "project_submitted",
      details: `Submitted project: ${projectName}`,
      ipAddress: req.ip,
    });

    res.status(201).json({
      project,
      message: "Project submitted successfully. It will be reviewed by moderators.",
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error submitting showcase project:", error);
    res.status(500).json({ error: "Failed to submit project", message: errorMessage });
  }
});

// GET pending projects (admin only - TODO: add admin middleware)
router.get("/admin/pending", authMiddleware, async (req: Request, res: Response) => {
  try {
    const projects = await ShowcaseProject.find({ status: "pending" })
      .sort({ createdAt: -1 })
      .populate("submittedBy", "username email")
      .lean();

    res.json({ projects });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching pending projects:", error);
    res.status(500).json({ error: "Failed to fetch pending projects", message: errorMessage });
  }
});

// PATCH approve/reject project (admin only)
router.patch("/:id/status", authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const { status, reviewNotes } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const project = await ShowcaseProject.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    project.status = status;
    if (status === "approved") {
      project.approvedBy = userId as any;
      project.approvedAt = new Date();
    }
    if (reviewNotes) {
      (project as any).reviewNotes = reviewNotes;
    }

    await project.save();

    res.json({ project, message: `Project ${status} successfully` });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error updating project status:", error);
    res.status(500).json({ error: "Failed to update project", message: errorMessage });
  }
});

export default router;
