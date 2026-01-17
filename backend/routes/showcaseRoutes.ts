import express, { Request, Response } from "express";
import mongoose from "mongoose";
import ShowcaseProject from "../models/ShowcaseProject.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { adminMiddleware } from "../middleware/adminMiddleware.js";
import Activity from "../models/Activity.js";

const router = express.Router();

// Simple in-memory cache (3 minute TTL for showcase)
// IMPORTANT: Cache is user-specific to prevent data leakage
const cache = new Map<string, { data: unknown; expires: number }>();
const CACHE_TTL = 3 * 60 * 1000; // 3 minutes

// Function to clear all showcase cache (useful for debugging)
export function clearShowcaseCache(): void {
  cache.clear();
  console.log("[Showcase] Cache cleared");
}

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
    // CRITICAL: This must work correctly to prevent showing other users' pending proposals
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
          // User authenticated via JWT (reduced logging)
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
                // User authenticated via Supabase (reduced logging)
              } else {
                console.warn(
                  `[Showcase] Supabase user found but no matching User record: ${supabaseUser.email}`
                );
              }
            } else {
              console.warn(`[Showcase] Supabase auth failed:`, error?.message);
            }
          }
        }
      } else {
        console.log(`[Showcase] No auth header - returning only approved projects`);
      }
    } catch (error) {
      // Auth failed, continue without user - this is safe, we'll only return approved projects
      console.error(`[Showcase] Auth error (safe to continue):`, error);
    }

    // PRIVACY FIX: If view="mine" is requested, enforce strict privacy
    // This ensures dashboard only shows the user's own projects
    if (req.query.view === "mine") {
      if (!userId) {
        return res
          .status(401)
          .json({ error: "Unauthorized", projects: [], pendingCount: 0 });
      }

      const myProjects = await ShowcaseProject.find({ submittedBy: userId })
        .sort({ updatedAt: -1 })
        .populate("submittedBy", "username avatar")
        .lean();

      return res.json({
        projects: myProjects,
        pendingCount: myProjects.filter((p: any) => p.status === "pending").length,
      });
    }

    // Create cache key (include userId for pending projects)
    const cacheKey = `showcase:${program || "all"}:${year || "all"}:${organization || "all"}:${limit}:${userId || "public"}`;
    const cached = getCached<{ projects: unknown[]; pendingCount: number }>(cacheKey);
    if (cached) {
      console.log(`[Showcase] Returning cached data for userId: ${userId || "public"}`);
      // Safety check: Even cached data should be filtered
      // CRITICAL: For authenticated users, only show their own projects (all statuses)
      const cachedProjects = cached.projects as any[];
      const safeCachedProjects = cachedProjects.filter((project: any) => {
        if (!userId) {
          // Unauthenticated: only show approved projects (but this shouldn't happen in cache for authenticated users)
          return project.status === "approved";
        }

        // Authenticated: ONLY show projects that belong to this user (all statuses)
        let submittedById: string | null = null;
        if (project.submittedBy) {
          if (typeof project.submittedBy === "object" && project.submittedBy._id) {
            submittedById =
              project.submittedBy._id instanceof mongoose.Types.ObjectId
                ? project.submittedBy._id.toString()
                : String(project.submittedBy._id);
          } else {
            submittedById =
              project.submittedBy instanceof mongoose.Types.ObjectId
                ? project.submittedBy.toString()
                : String(project.submittedBy);
          }
        }

        const belongsToUser = submittedById === userId;
        if (!belongsToUser) {
          console.warn(
            `[Showcase] CACHE SECURITY: Filtering out project ${project._id} - submittedBy ${submittedById} doesn't match userId ${userId}`
          );
        }
        return belongsToUser;
      });
      console.log(
        `[Showcase] Cached: ${cachedProjects.length} -> ${safeCachedProjects.length} projects for userId: ${userId}`
      );
      return res.json({ ...cached, projects: safeCachedProjects });
    }

    // CRITICAL: Only get APPROVED projects for public viewing
    // All other statuses (pending, draft, changes_requested, rejected) should NOT be included here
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

    // Get approved projects ONLY - these are visible to everyone
    const approvedProjects = await ShowcaseProject.find(query)
      .select(
        "projectName studentName organization organizationName program year description proposalUrl projectUrl codeUrl tags status submittedBy createdAt"
      )
      .sort({ year: -1, createdAt: -1 })
      .limit(parseInt(limit as string))
      .populate("submittedBy", "username avatar")
      .lean();

    // Safety check: Filter out any non-approved projects (defensive programming)
    const filteredApprovedProjects = approvedProjects.filter(
      (project: any) => project.status === "approved"
    );

    // If user is authenticated, also get their pending projects
    // IMPORTANT: Pending/draft/changes_requested projects should ONLY be visible to:
    // 1. The user who submitted them
    // 2. Admins (via admin route)
    // 3. Mentors (if mentor system is implemented)
    let userPendingProjects: any[] = [];
    if (userId) {
      try {
        // Validate userId is a valid ObjectId string
        if (!mongoose.Types.ObjectId.isValid(userId)) {
          console.warn(`Invalid userId format: ${userId}`);
          userId = undefined; // Don't fetch pending projects if userId is invalid
        } else {
          // Convert userId to ObjectId for proper comparison
          const userObjectId = new mongoose.Types.ObjectId(userId);

          const pendingQuery: any = {
            status: { $in: ["draft", "pending", "changes_requested"] },
            submittedBy: userObjectId, // Use ObjectId for proper matching - CRITICAL: Only this user's projects
          };
          if (program) {
            pendingQuery.program = program;
          }
          if (year) {
            pendingQuery.year = parseInt(year as string);
          }

          userPendingProjects = await ShowcaseProject.find(pendingQuery)
            .select(
              "projectName studentName organization organizationName program year description proposalUrl projectUrl codeUrl tags status reviewNotes revisionCount submittedBy createdAt"
            )
            .sort({ createdAt: -1 })
            .populate("submittedBy", "username avatar")
            .lean();

          console.log(
            `[Showcase] Found ${userPendingProjects.length} pending projects for userId: ${userId}`
          );

          // TRIPLE-CHECK: Filter out any projects that don't match the userId (critical safety check)
          userPendingProjects = userPendingProjects.filter((project: any) => {
            // Handle both populated and non-populated submittedBy
            let submittedById: string | null = null;
            if (project.submittedBy) {
              if (typeof project.submittedBy === "object" && project.submittedBy._id) {
                // Populated object
                submittedById =
                  project.submittedBy._id instanceof mongoose.Types.ObjectId
                    ? project.submittedBy._id.toString()
                    : String(project.submittedBy._id);
              } else {
                // Direct ObjectId or string
                submittedById =
                  project.submittedBy instanceof mongoose.Types.ObjectId
                    ? project.submittedBy.toString()
                    : String(project.submittedBy);
              }
            }

            const matches = submittedById === userId;
            if (!matches) {
              console.warn(
                `[Showcase] SECURITY: Filtered out project ${project._id} - submittedBy ${submittedById} doesn't match userId ${userId}`
              );
            }
            return matches;
          });

          console.log(
            `[Showcase] After filtering: ${userPendingProjects.length} pending projects for userId: ${userId}`
          );
        }
      } catch (error) {
        console.error("Error fetching user pending projects:", error);
        // On error, don't return any pending projects (fail secure)
        userPendingProjects = [];
      }
    }

    // CRITICAL SECURITY: For authenticated users, filter approved projects to ONLY show their own
    // This ensures complete privacy - students only see their own proposals
    let finalApprovedProjects = filteredApprovedProjects;
    if (userId) {
      // Filter approved projects to only show projects submitted by this user
      finalApprovedProjects = filteredApprovedProjects.filter((project: any) => {
        // Extract submittedBy ID
        let submittedById: string | null = null;
        if (project.submittedBy) {
          if (typeof project.submittedBy === "object" && project.submittedBy._id) {
            // Populated object
            submittedById =
              project.submittedBy._id instanceof mongoose.Types.ObjectId
                ? project.submittedBy._id.toString()
                : String(project.submittedBy._id);
          } else {
            // Direct ObjectId or string
            submittedById =
              project.submittedBy instanceof mongoose.Types.ObjectId
                ? project.submittedBy.toString()
                : String(project.submittedBy);
          }
        }

        // Only show approved projects that belong to this user
        const belongsToUser = submittedById === userId;
        if (!belongsToUser) {
          console.log(
            `[Showcase] Filtering out approved project ${project._id} - belongs to ${submittedById}, not ${userId}`
          );
        }
        return belongsToUser;
      });
      console.log(
        `[Showcase] Filtered approved projects: ${filteredApprovedProjects.length} -> ${finalApprovedProjects.length} (only user's own)`
      );
    }

    // Final security check: Ensure no pending/draft/changes_requested projects from other users
    // This is a defensive measure to prevent any data leakage
    const finalProjects = [
      ...finalApprovedProjects,
      ...userPendingProjects.filter((project: any) => {
        // Double-check that pending projects belong to the requesting user
        if (!userId) return false; // Shouldn't happen, but be safe

        // Handle both populated (object with _id) and non-populated (ObjectId/string) submittedBy
        let submittedById: string | null = null;
        if (project.submittedBy) {
          if (typeof project.submittedBy === "object" && project.submittedBy._id) {
            // Populated object
            submittedById =
              project.submittedBy._id instanceof mongoose.Types.ObjectId
                ? project.submittedBy._id.toString()
                : String(project.submittedBy._id);
          } else {
            // Direct ObjectId or string
            submittedById =
              project.submittedBy instanceof mongoose.Types.ObjectId
                ? project.submittedBy.toString()
                : String(project.submittedBy);
          }
        }

        const matches =
          submittedById === userId &&
          ["draft", "pending", "changes_requested"].includes(project.status);
        if (!matches) {
          console.warn(
            `[Showcase] SECURITY: Filtering out pending project ${project._id} - submittedBy ${submittedById} doesn't match userId ${userId}`
          );
        }
        return matches;
      }),
    ];

    // Final validation: Log what we're returning for debugging
    const approvedCount = finalProjects.filter((p: any) => p.status === "approved").length;
    const pendingCount = finalProjects.filter((p: any) => p.status !== "approved").length;
    console.log(
      `[Showcase] Returning ${finalProjects.length} projects (${approvedCount} approved, ${pendingCount} pending) for userId: ${userId || "public"}`
    );

    const result = {
      projects: finalProjects,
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
    // Try to get user ID if authenticated
    let userId: string | undefined;
    try {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith("Bearer ")) {
        const token = authHeader.split(" ")[1];
        const { verifyAccessToken } = await import("../utils/tokenUtils.js");
        const decoded = verifyAccessToken(token);
        userId = decoded.id;
      }
    } catch {
      // Auth failed, treat as public user
    }

    const project = await ShowcaseProject.findById(req.params.id)
      .populate("submittedBy", "username avatar")
      .lean();

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Access Control Logic
    const isApproved = project.status === "approved";
    const isOwner = userId && (
      (project.submittedBy as any)._id?.toString() === userId ||
      (project.submittedBy as any).toString() === userId
    );
    // Admin check could be added here if we had full user context, 
    // but admin usually uses specific admin routes. 
    // For now, owner access is the priority fix.

    if (!isApproved && !isOwner) {
      return res.status(404).json({ error: "Project not found" }); // Return 404 to hide existence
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
    if (
      !projectName ||
      !studentName ||
      !organizationName ||
      !program ||
      !year ||
      !description ||
      !proposalUrl ||
      !projectUrl ||
      !codeUrl
    ) {
      return res.status(400).json({
        error: "Missing required fields",
        details: {
          projectName: !projectName,
          studentName: !studentName,
          organizationName: !organizationName,
          program: !program,
          year: !year,
          description: !description,
          proposalUrl: !proposalUrl,
          projectUrl: !projectUrl,
          codeUrl: !codeUrl,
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
      status: "draft",
      submittedBy: userId,
    });

    // Log activity
    await Activity.create({
      user: userId,
      action: "project_submitted",
      details: `Submitted project: ${projectName}`,
      ipAddress: req.ip,
    });

    // Invalidate cache
    cache.clear();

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

// GET pending projects (admin only)
router.get("/admin/pending", adminMiddleware, async (req: Request, res: Response) => {
  try {
    const projects = await ShowcaseProject.find({
      status: { $in: ["pending", "changes_requested", "approved"] },
    })
      .sort({ createdAt: -1 })
      .populate("submittedBy", "username email")
      .populate("assignedMentor", "username email")
      .lean();

    res.json({ projects });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching pending projects:", error);
    res.status(500).json({ error: "Failed to fetch pending projects", message: errorMessage });
  }
});

// PATCH approve/reject project (admin only)
router.patch("/:id/status", adminMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id || (req as any).admin?.id;
    const { status, reviewNotes } = req.body;

    if (!["approved", "rejected", "changes_requested"].includes(status)) {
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

    // Add history entry
    if (!project.history) project.history = [];
    project.history.push({
      status,
      reviewNotes,
      updatedBy: userId as any,
      updatedAt: new Date(),
    });

    await project.save();

    // Invalidate cache
    cache.clear();

    res.json({ project, message: `Project ${status} successfully` });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error updating project status:", error);
    res.status(500).json({ error: "Failed to update project", message: errorMessage });
  }
});

// GET single project for mentor (assigned only)
router.get("/mentor/project/:id", authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const project = await ShowcaseProject.findOne({
      _id: req.params.id,
      assignedMentor: userId,
    })
      .populate("submittedBy", "username avatar")
      .populate("assignedMentor", "username avatar")
      .populate("history.updatedBy", "username avatar")
      .lean();

    if (!project) {
      // Also check if admin, maybe admins want to view it via this route? 
      // But admins usually use the public or list view. 
      // Let's keep it strict for now or allow admins too.
      return res.status(404).json({ error: "Project not found or not assigned to you" });
    }

    res.json({ project });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching mentor project:", error);
    res.status(500).json({ error: "Failed to fetch project", message: errorMessage });
  }
});

// PATCH update status by Mentor
router.patch("/mentor/project/:id/status", authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const { status, reviewNotes } = req.body;

    if (!["approved", "rejected", "changes_requested"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const project = await ShowcaseProject.findOne({
      _id: req.params.id,
      assignedMentor: userId,
    });

    if (!project) {
      return res.status(404).json({ error: "Project not found or not assigned to you" });
    }

    project.status = status;
    if (status === "approved") {
      // For mentors, maybe we track who approved it? 
      // Reuse approvedBy for simplicity, even if it refs User instead of Admin
      // The schema allows it (ref: "User" or just ObjectId)
      project.approvedBy = userId as any;
      project.approvedAt = new Date();
    }
    if (reviewNotes) {
      (project as any).reviewNotes = reviewNotes;
    }

    // Add history entry
    if (!project.history) project.history = [];
    project.history.push({
      status,
      reviewNotes,
      updatedBy: userId as any,
      updatedAt: new Date(),
    });

    await project.save();
    cache.clear();

    res.json({ project, message: `Project ${status} successfully` });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error updating project status by mentor:", error);
    res.status(500).json({ error: "Failed to update project", message: errorMessage });
  }
});

// PUT update project (user only, for changes requested)
router.put("/:id", authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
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
      status,
    } = req.body;

    const project = await ShowcaseProject.findOne({
      _id: req.params.id,
      submittedBy: userId,
    });

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    if (
      project.status !== "changes_requested" &&
      project.status !== "pending" &&
      project.status !== "draft"
    ) {
      return res.status(400).json({ error: "Cannot update project in current status" });
    }

    // Validate status if provided - users can only set status to "pending" to request review
    if (status !== undefined && status !== "pending") {
      return res.status(400).json({
        error: "Invalid status",
        message:
          "Users can only set status to 'pending' to request review. Other status values are not allowed.",
      });
    }

    // Update fields
    if (projectName) project.projectName = projectName;
    if (studentName) project.studentName = studentName;
    if (studentEmail !== undefined) project.studentEmail = studentEmail;
    if (organizationName) {
      project.organizationName = organizationName;
      project.organization = organization || organizationName;
    }
    if (program) project.program = program;
    if (year) project.year = parseInt(year);
    if (description) project.description = description;
    if (proposalUrl !== undefined) project.proposalUrl = proposalUrl;
    if (projectUrl !== undefined) project.projectUrl = projectUrl;
    if (codeUrl !== undefined) project.codeUrl = codeUrl;
    // Allow clearing tags by checking for undefined instead of truthy
    if (tags !== undefined) project.tags = tags;

    // Status handling: Users can set status to "pending" to request review
    // If status is not provided, the current status is preserved
    if (status === "pending") {
      // Increment revision count if this is a resubmission (was previously changes_requested)
      if (project.status === "changes_requested") {
        project.revisionCount = (project.revisionCount || 0) + 1;
      }
      project.status = "pending";
    }
    // If status is undefined, the project status remains unchanged (allows saving draft edits)

    await project.save();

    // Invalidate cache
    cache.clear();

    res.json({ project, message: "Project updated successfully" });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error updating showcase project:", error);
    res.status(500).json({ error: "Failed to update project", message: errorMessage });
  }
});

// DELETE project (user only, can only delete draft or changes_requested)
router.delete("/:id", authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const project = await ShowcaseProject.findOne({
      _id: req.params.id,
      submittedBy: userId,
    });

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Only allow deletion of draft or changes_requested projects
    if (project.status !== "draft" && project.status !== "changes_requested") {
      return res.status(400).json({
        error: "Cannot delete project",
        message: "Only draft or changes_requested projects can be deleted",
      });
    }

    await ShowcaseProject.findByIdAndDelete(req.params.id);

    // Log activity
    await Activity.create({
      user: userId,
      action: "project_deleted",
      details: `Deleted project: ${project.projectName}`,
      ipAddress: req.ip,
    });

    // Invalidate cache
    cache.clear();

    res.json({ message: "Project deleted successfully" });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error deleting showcase project:", error);
    res.status(500).json({ error: "Failed to delete project", message: errorMessage });
  }
});


// PATCH assign mentor (admin only)
router.patch("/:id/assign-mentor", adminMiddleware, async (req: Request, res: Response) => {
  try {
    const { mentorId } = req.body;

    const project = await ShowcaseProject.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Verify mentor exists (optional but recommended)
    // const User = (await import("../models/User.js")).default;
    // const mentor = await User.findById(mentorId);
    // if (!mentor) return res.status(404).json({ error: "Mentor not found" });

    project.assignedMentor = mentorId;
    project.assignedAt = new Date(); // Use current date
    project.status = "pending"; // Ensure status is pending for review

    await project.save();

    // Log activity (optional)
    // await Activity.create({ ... });

    // Invalidate cache
    cache.clear();

    res.json({ project, message: "Mentor assigned successfully" });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error assigning mentor:", error);
    res.status(500).json({ error: "Failed to assign mentor", message: errorMessage });
  }
});

// GET assigned projects (mentor only)
router.get("/mentor/assigned", authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;

    const projects = await ShowcaseProject.find({
      assignedMentor: userId,
      status: { $in: ["pending", "changes_requested"] }, // Only pending/active reviews
    })
      .sort({ createdAt: -1 })
      .populate("submittedBy", "username avatar")
      .populate("assignedMentor", "username avatar")
      .lean();

    res.json({ projects });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching assigned projects:", error);
    res.status(500).json({ error: "Failed to fetch assigned projects", message: errorMessage });
  }
});

export default router;

