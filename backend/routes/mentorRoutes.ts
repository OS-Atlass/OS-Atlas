import express, { Request, Response } from "express";
import MentorApplication from "../models/MentorApplication.js";
import User from "../models/User.js";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * POST /api/mentor/apply
 * Submit a mentor application (public route)
 */
router.post("/apply", async (req: Request, res: Response) => {
  try {
    const {
      email,
      fullName,
      type,
      details,
      techStack,
      resumeUrl,
      proposalUrl,
      proofOfWorkUrl,
      githubUrl,
      linkedinUrl,
    } = req.body;

    // Validation
    if (!email || !fullName || !type) {
      return res.status(400).json({
        error: "Missing required fields",
        message: "Email, full name, and type are required",
      });
    }

    // Validate type-specific fields
    if (type === "STUDENT" && (!details?.college || !details?.year)) {
      return res.status(400).json({
        error: "Missing student details",
        message: "College and year are required for students",
      });
    }

    if (type === "PROFESSIONAL" && (!details?.company || !details?.role)) {
      return res.status(400).json({
        error: "Missing professional details",
        message: "Company and role are required for professionals",
      });
    }

    // Check if application already exists
    const existingApplication = await MentorApplication.findOne({ email });

    if (existingApplication) {
      return res.status(400).json({
        error: "Application already exists",
        message: "An application with this email already exists",
      });
    }

    // Create new application
    const application = new MentorApplication({
      email,
      fullName,
      type,
      details: details || {},
      techStack: techStack || [],
      resumeUrl,
      proposalUrl,
      proofOfWorkUrl,
      githubUrl,
      linkedinUrl,
      status: "PENDING",
    });

    await application.save();

    res.status(201).json({
      message: "Application submitted successfully",
      applicationId: application._id,
    });
  } catch (error: any) {
    console.error("Error submitting mentor application:", error);
    res.status(500).json({
      error: "Failed to submit application",
      message: error.message,
    });
  }
});

/**
 * GET /api/mentor/list
 * Get list of all approved mentors (public route for students)
 */
router.get("/list", async (req: Request, res: Response) => {
  try {
    const mentors = await User.find({ isMentor: true })
      .select("username email avatar")
      .lean();

    res.json({
      mentors,
      count: mentors.length,
    });
  } catch (error: any) {
    console.error("Error fetching mentors:", error);
    res.status(500).json({
      error: "Failed to fetch mentors",
      message: error.message,
    });
  }
});

/**
 * GET /api/mentor/check-status
 * Check if current user is a mentor (authenticated route)
 */
router.get("/check-status", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        error: "Unauthorized",
        message: "You must be logged in",
      });
    }

    const user = await User.findById(userId).select("isMentor email");
    
    if (!user) {
      return res.status(404).json({
        error: "User not found",
      });
    }

    res.json({
      isMentor: user.isMentor || false,
      email: user.email,
    });
  } catch (error: any) {
    console.error("Error checking mentor status:", error);
    res.status(500).json({
      error: "Failed to check mentor status",
      message: error.message,
    });
  }
});

export default router;
