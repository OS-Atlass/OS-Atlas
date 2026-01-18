import express, { Request, Response } from "express";
import mongoose from "mongoose";
import multer from "multer";
import path from "path";
import fs from "fs";
import { verifyToken, AuthRequest } from "../middleware/authMiddleware.js";
import { adminMiddleware, AdminRequest } from "../middleware/adminMiddleware.js";
import User from "../models/User.js";
import MentorApplication from "../models/MentorApplication.js";
import Slot from "../models/Slot.js";
import Session from "../models/Session.js";
import { sendEmail, emailTemplates } from "../utils/emailService.js";
import { generateJitsiMeetLink } from "../utils/jitsiMeetService.js";
import ShowcaseProject from "../models/ShowcaseProject.js";

// Configure multer for resume uploads
const uploadsDir = path.join(process.cwd(), "uploads", "resumes");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `resume-${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [".pdf", ".doc", ".docx"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Only PDF, DOC, and DOCX files are allowed."));
    }
  },
});

const router = express.Router();

// ==================== MENTOR APPLICATION ROUTES ====================

/**
 * POST /api/mentor/register
 * Public route to submit mentor registration (no auth required)
 * This is the initial registration before account creation
 */
router.post("/register", upload.single("resume"), async (req: Request, res: Response) => {
  try {
    const {
      email,
      fullName,
      collegeName,
      degree,
      year,
      major,
      experience,
      openSourceContributions,
      githubUrl,
      linkedinUrl,
      bio,
      expertise,
      whyMentor,
      weeklyAvailability,
      additionalInfo,
    } = req.body;

    // Required fields
    if (!email || !fullName || !experience) {
      return res.status(400).json({ error: "Email, full name, and experience are required" });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: "Invalid email format" });
    }

    // Check if email already has an application
    const existingApplication = await MentorApplication.findOne({
      email: email.toLowerCase(),
      status: { $in: ["PENDING", "APPROVED"] },
    });

    if (existingApplication) {
      return res.status(409).json({
        error: "An application with this email already exists",
        message:
          existingApplication.status === "APPROVED"
            ? "This email has already been approved. Please check your email for login credentials."
            : "An application with this email is already pending review.",
      });
    }

    // Check if user account already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({
        error: "An account with this email already exists",
        message: "Please use the login page to sign in.",
      });
    }

    // Handle file upload (resume)
    let resumeUrl: string | undefined;
    if (req.file) {
      resumeUrl = `/uploads/resumes/${req.file.filename}`;
    }

    const application = await MentorApplication.create({
      email: email.toLowerCase(),
      fullName,
      details: {
        college: collegeName,
        degree,
        year,
        major,
      },
      experience,
      openSourceContributions,
      githubUrl,
      linkedinUrl,
      resumeUrl,
      bio,
      techStack: Array.isArray(expertise)
        ? expertise
        : expertise
          ? expertise
              .split(",")
              .map((e: string) => e.trim())
              .filter(Boolean)
          : [],
      whyMentor,
      weeklyAvailability,
      additionalInfo,
      status: "PENDING",
    });

    res.status(201).json({
      message:
        "Mentor registration submitted successfully. Your application will be reviewed by an admin.",
      application: {
        _id: application._id,
        email: application.email,
        fullName: application.fullName,
        status: application.status,
        createdAt: application.createdAt,
      },
    });
  } catch (error: any) {
    console.error("Error submitting mentor registration:", error);
    res.status(500).json({
      error: "Failed to submit registration",
      message: error.message,
    });
  }
});

/**
 * POST /api/mentor/apply
 * Legacy route - kept for backward compatibility
 * Submit a mentor application (requires auth - for existing users)
 */
router.post(
  "/apply",
  verifyToken as express.RequestHandler,
  async (req: Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      const userId = authReq.user?.id;

      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const {
        fullName,
        bio,
        expertise,
        experience,
        githubUrl,
        linkedinUrl,
        whyMentor,
        weeklyAvailability,
      } = req.body;

      if (!fullName || !bio || !expertise || !experience || !whyMentor || !weeklyAvailability) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Check if user already has an application
      const existingApplication = await MentorApplication.findOne({ userId });
      if (existingApplication) {
        return res.status(409).json({ error: "Application already submitted" });
      }

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const application = await MentorApplication.create({
        email: user.email,
        userId,
        fullName,
        bio,
        techStack: Array.isArray(expertise) ? expertise : [expertise],
        experience,
        githubUrl,
        linkedinUrl,
        whyMentor,
        weeklyAvailability,
        status: "PENDING",
      });

      res.status(201).json({
        message: "Application submitted successfully",
        application,
      });
    } catch (error: any) {
      console.error("Error submitting mentor application:", error);
      res.status(500).json({
        error: "Failed to submit application",
        message: error.message,
      });
    }
  }
);

/**
 * GET /api/mentor/application/status
 * Get current user's mentor application status
 */
router.get(
  "/application/status",
  verifyToken as express.RequestHandler,
  async (req: Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      const userId = authReq.user?.id;

      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Try to find by userId first, then by email as fallback
      let application = await MentorApplication.findOne({ userId });

      if (!application) {
        // Fallback: find by email if user exists
        const user = await User.findById(userId);
        if (user && user.email) {
          application = await MentorApplication.findOne({ email: user.email.toLowerCase() });
        }
      }

      if (!application) {
        return res.status(404).json({ error: "No application found" });
      }

      res.json({ application });
    } catch (error: any) {
      console.error("Error fetching application status:", error);
      res.status(500).json({
        error: "Failed to fetch application status",
        message: error.message,
      });
    }
  }
);

/**
 * PATCH /api/mentor/application/update
 * Update current user's mentor application details
 */
router.patch(
  "/application/update",
  verifyToken as express.RequestHandler,
  upload.single("resume"),
  async (req: Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      const userId = authReq.user?.id;

      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Find application by userId or email
      let application = await MentorApplication.findOne({ userId });

      if (!application) {
        const user = await User.findById(userId);
        if (user && user.email) {
          application = await MentorApplication.findOne({ email: user.email.toLowerCase() });
        }
      }

      if (!application) {
        return res.status(404).json({ error: "No application found" });
      }

      // Only allow updates if application is APPROVED (mentors can update their info)
      if (application.status !== "APPROVED") {
        return res.status(403).json({
          error: "Cannot update application",
          message: "You can only update your application details after it has been approved.",
        });
      }

      // Update allowed fields
      const allowedFields = [
        "fullName",
        "experience",
        "openSourceContributions",
        "githubUrl",
        "linkedinUrl",
        "bio",
        "expertise",
        "whyMentor",
        "weeklyAvailability",
        "additionalInfo",
      ];

      // Handle details object fields separately
      if (req.body.collegeName) (application.details as any).college = req.body.collegeName;
      if (req.body.degree) (application.details as any).degree = req.body.degree;
      if (req.body.year) (application.details as any).year = req.body.year;
      if (req.body.major) (application.details as any).major = req.body.major;

      allowedFields.forEach((field) => {
        if (req.body[field] !== undefined && req.body[field] !== null && req.body[field] !== "") {
          if (field === "expertise") {
            // Handle expertise as comma-separated string mapping to techStack
            application.techStack = req.body[field]
              ? req.body[field]
                  .split(",")
                  .map((e: string) => e.trim())
                  .filter(Boolean)
              : [];
          } else {
            (application as any)[field] = req.body[field] || undefined;
          }
        }
      });

      // Handle resume upload
      if (req.file) {
        // Delete old resume if exists
        if (application.resumeUrl) {
          const oldResumePath = path.join(process.cwd(), application.resumeUrl);
          if (fs.existsSync(oldResumePath)) {
            fs.unlinkSync(oldResumePath);
          }
        }
        application.resumeUrl = `/uploads/resumes/${req.file.filename}`;
      }

      await application.save();

      res.json({
        message: "Application updated successfully",
        application,
      });
    } catch (error: any) {
      console.error("Error updating application:", error);
      res.status(500).json({
        error: "Failed to update application",
        message: error.message,
      });
    }
  }
);

/**
 * GET /api/mentor/applications
 * Get all mentor applications (admin only)
 */
router.get("/applications", adminMiddleware, async (req: Request, res: Response) => {
  try {
    const { status } = req.query;

    const query: any = {};
    if (status) {
      query.status = status;
    }

    const applications = await MentorApplication.find(query)
      .populate("userId", "username email avatar")
      .populate("reviewedBy", "username email")
      .sort({ createdAt: -1 });

    res.json({ applications });
  } catch (error: any) {
    console.error("Error fetching applications:", error);
    res.status(500).json({
      error: "Failed to fetch applications",
      message: error.message,
    });
  }
});

/**
 * PATCH /api/mentor/applications/:id/approve
 * Approve a mentor application and create account (admin only)
 */
router.patch("/applications/:id/approve", adminMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const adminReq = req as AdminRequest;
    const adminId = adminReq.admin?.id || adminReq.admin?._id;

    const application = await MentorApplication.findById(id);
    if (!application) {
      return res.status(404).json({ error: "Application not found" });
    }

    if (application.status === "APPROVED") {
      return res.status(400).json({ error: "Application already approved" });
    }

    // Check if user account already exists
    if (application.userId) {
      const existingUser = await User.findById(application.userId);
      if (existingUser) {
        // User already exists, just mark as mentor
        existingUser.isMentor = true;
        await existingUser.save();

        application.status = "APPROVED";
        application.reviewedBy = adminId as any;
        application.reviewedAt = new Date();
        await application.save();

        return res.json({
          message: "Application approved successfully (user account already existed)",
          application,
        });
      }
    }

    // Check if email already has an account
    const existingUserByEmail = await User.findOne({ email: application.email });
    if (existingUserByEmail) {
      return res.status(409).json({
        error: "An account with this email already exists",
        message:
          "Cannot create duplicate account. Please link the application to the existing user manually.",
      });
    }

    // Check if user already exists (might have logged in via OAuth before approval)
    let user = await User.findOne({ email: application.email });

    if (!user) {
      // Generate username from email or full name
      const baseUsername = application.email
        .split("@")[0]
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
      let username = baseUsername;
      let usernameExists = await User.findOne({ username });
      let counter = 1;
      while (usernameExists) {
        username = `${baseUsername}${counter}`;
        usernameExists = await User.findOne({ username });
        counter++;
      }

      // Create user account (no password - they'll use OAuth)
      user = await User.create({
        email: application.email,
        username,
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(username)}`,
        provider: "local", // Will be updated when they log in via OAuth
        isEmailVerified: true, // Auto-verify since admin approved
        isMentor: true,
        mentorApplicationId: application._id,
      });
    } else {
      // User already exists (likely from OAuth), just mark as mentor
      user.isMentor = true;
      user.mentorApplicationId = application._id;
      await user.save();
    }

    // Update application with userId
    application.userId = user._id as mongoose.Types.ObjectId;
    application.status = "APPROVED";
    application.reviewedBy = adminId as any;
    application.reviewedAt = new Date();
    await application.save();

    // Send approval email (no password - they'll use Google OAuth)
    const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";
    await sendEmail({
      to: application.email,
      subject: "Mentor Application Approved - OS Atlas",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #333;">Congratulations!</h2>
          <p>We're excited to inform you that your mentor application has been approved!</p>
          <p>Your mentor account has been created and is ready to use.</p>
          <div style="background-color: #f5f5f5; padding: 16px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 8px 0;"><strong>Email:</strong> ${application.email}</p>
            <p style="margin: 8px 0;"><strong>Login Method:</strong> Use Google OAuth to log in</p>
          </div>
          <p style="color: #4F46E5; font-weight: bold;">✨ Simply log in with Google using the same email address you used in your application.</p>
          <a href="${FRONTEND_URL}/login" 
             style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin-top: 16px;">
            Log In with Google
          </a>
          <p style="margin-top: 24px; color: #666; font-size: 14px;">
            You can now start mentoring students on OS Atlas. After logging in with Google, you'll be automatically redirected to the Mentor Portal.
          </p>
        </div>
      `,
    });

    res.json({
      message: "Application approved successfully. Account created and credentials sent via email.",
      application: {
        _id: application._id,
        email: application.email,
        fullName: application.fullName,
        status: application.status,
        userId: user._id,
        username: user.username,
      },
    });
  } catch (error: any) {
    console.error("Error approving application:", error);
    res.status(500).json({
      error: "Failed to approve application",
      message: error.message,
    });
  }
});

/**
 * PATCH /api/mentor/applications/:id/reject
 * Reject a mentor application (admin only)
 */
router.patch("/applications/:id/reject", adminMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reviewNotes } = req.body;
    const adminReq = req as AdminRequest;
    const adminId = adminReq.admin?.id || adminReq.admin?._id;

    const application = await MentorApplication.findById(id);
    if (!application) {
      return res.status(404).json({ error: "Application not found" });
    }

    if (application.status === "REJECTED") {
      return res.status(400).json({ error: "Application already rejected" });
    }

    application.status = "REJECTED";
    application.reviewedBy = adminId as any;
    application.reviewedAt = new Date();
    if (reviewNotes) {
      application.reviewNotes = reviewNotes;
    }
    await application.save();

    // Send notification email
    // Use user email if linked, otherwise fall back to application email
    const user = application.userId ? await User.findById(application.userId) : null;
    const recipientEmail = user?.email || application.email;

    if (recipientEmail) {
      await sendEmail({
        to: recipientEmail,
        subject: "Mentor Application Update - OS Atlas",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #333;">Mentor Application Update</h2>
            <p>Hello ${application.fullName},</p>
            <p>We regret to inform you that your mentor application has been reviewed and was not approved at this time.</p>
            ${reviewNotes ? `<p><strong>Notes:</strong> ${reviewNotes}</p>` : ""}
            <p>You can reapply in the future if you'd like.</p>
          </div>
        `,
      });
    }

    res.json({
      message: "Application rejected",
      application,
    });
  } catch (error: any) {
    console.error("Error rejecting application:", error);
    res.status(500).json({
      error: "Failed to reject application",
      message: error.message,
    });
  }
});

// ==================== SLOT ROUTES ====================

/**
 * POST /api/mentor/slots
 * Create a new slot (mentor only)
 */
router.post(
  "/slots",
  verifyToken as express.RequestHandler,
  async (req: Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      const userId = authReq.user?.id;

      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const user = await User.findById(userId);
      if (!user || !user.isMentor) {
        return res.status(403).json({ error: "Only mentors can create slots" });
      }

      const { startTime, endTime } = req.body;

      if (!startTime || !endTime) {
        return res.status(400).json({ error: "Start time and end time are required" });
      }

      const start = new Date(startTime);
      const end = new Date(endTime);

      if (end <= start) {
        return res.status(400).json({ error: "End time must be after start time" });
      }

      if (start < new Date()) {
        return res.status(400).json({ error: "Cannot create slots in the past" });
      }

      // Check for overlapping slots
      // Two slots overlap if: (start1 < end2) AND (end1 > start2)
      // This covers all overlap cases: partial, complete containment, etc.
      const overlappingSlot = await Slot.findOne({
        mentorId: userId,
        startTime: { $lt: end }, // Existing slot starts before new slot ends
        endTime: { $gt: start }, // Existing slot ends after new slot starts
      });

      if (overlappingSlot) {
        const existingStart = new Date(overlappingSlot.startTime).toLocaleString();
        const existingEnd = new Date(overlappingSlot.endTime).toLocaleString();
        const slotStatus = overlappingSlot.isBooked ? "booked" : "available";
        return res.status(409).json({
          error: "Slot overlaps with existing slot",
          message: `This time slot overlaps with an existing ${slotStatus} slot from ${existingStart} to ${existingEnd}. Please choose a different time.`,
          overlappingSlot: {
            startTime: overlappingSlot.startTime,
            endTime: overlappingSlot.endTime,
            isBooked: overlappingSlot.isBooked,
          },
        });
      }

      const slot = await Slot.create({
        mentorId: userId,
        startTime: start,
        endTime: end,
        isBooked: false,
      });

      res.status(201).json({
        message: "Slot created successfully",
        slot,
      });
    } catch (error: any) {
      console.error("Error creating slot:", error);
      res.status(500).json({
        error: "Failed to create slot",
        message: error.message,
      });
    }
  }
);

/**
 * GET /api/mentor/slots
 * Get all slots for the current mentor
 */
router.get("/slots", verifyToken as express.RequestHandler, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const userId = authReq.user?.id;

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const user = await User.findById(userId);
    if (!user || !user.isMentor) {
      return res.status(403).json({ error: "Only mentors can view slots" });
    }

    const slots = await Slot.find({ mentorId: userId })
      .populate("sessionId", "status menteeId")
      .sort({ startTime: 1 });

    res.json({ slots });
  } catch (error: any) {
    console.error("Error fetching slots:", error);
    res.status(500).json({
      error: "Failed to fetch slots",
      message: error.message,
    });
  }
});

/**
 * GET /api/mentor/slots/available
 * Get available slots for booking (public, but can filter by mentor)
 */
router.get("/slots/available", async (req: Request, res: Response) => {
  try {
    const { mentorId } = req.query;

    const query: any = {
      isBooked: false,
      startTime: { $gte: new Date() },
    };

    if (mentorId) {
      query.mentorId = mentorId;
    }

    const slots = await Slot.find(query)
      .populate({
        path: "mentorId",
        select: "username email avatar mentorApplicationId",
      })
      .sort({ startTime: 1 });

    // Manually fetch and attach mentor applications to ensure robust data availability
    // This handles cases where User.mentorApplicationId might be missing/broken
    const slotsWithProfile = await Promise.all(
      slots.map(async (slot) => {
        const mentor = slot.mentorId as any;
        if (!mentor) return slot;

        // If populated successfully via ref, use it
        // But we need to verify if the nested population actually worked (which it didn't in debug)
        // So we'll fetch explicitly if we need the full profile
        let applicationData = null;

        if (mentor._id) {
          // Try finding by userId first
          applicationData = await MentorApplication.findOne({ userId: mentor._id }).select(
            "fullName details techStack experience openSourceContributions githubUrl linkedinUrl bio whyMentor additionalInfo weeklyAvailability resumeUrl"
          );

          // Fallback: Try finding by email
          if (!applicationData && mentor.email) {
            applicationData = await MentorApplication.findOne({
              email: mentor.email.toLowerCase(),
            }).select(
              "fullName details techStack experience openSourceContributions githubUrl linkedinUrl bio whyMentor additionalInfo weeklyAvailability resumeUrl"
            );
          }
        }

        // Clone the slot to avoid mutability issues with Mongoose docs
        const slotObj = slot.toObject();
        if (mentor && applicationData) {
          (slotObj.mentorId as any).mentorApplicationId = applicationData;
        }
        return slotObj;
      })
    );

    res.json({ slots: slotsWithProfile });
  } catch (error: any) {
    console.error("Error fetching available slots:", error);
    res.status(500).json({
      error: "Failed to fetch available slots",
      message: error.message,
    });
  }
});

/**
 * DELETE /api/mentor/slots/:id
 * Delete a slot (only if not booked)
 */

/**
 * GET /api/mentor/all
 * Get all approved mentors with their slot counts
 * Public route
 */
router.get("/all", async (req: Request, res: Response) => {
  try {
    const { search } = req.query;

    const query: any = { isMentor: true };
    if (search) {
      const searchRegex = new RegExp(String(search), "i");
      query.$or = [{ username: searchRegex }, { email: searchRegex }];
    }

    // 1. Find all users who are mentors
    const mentors = await User.find(query).select("username email avatar mentorApplicationId");

    // 2. Fetch profile details & slot counts for each mentor
    const mentorsWithDetails = await Promise.all(
      mentors.map(async (mentor) => {
        let applicationData = null;

        // Fetch application data
        if (mentor.mentorApplicationId) {
          applicationData = await MentorApplication.findById(mentor.mentorApplicationId).select(
            "fullName details techStack collegeName degree year major experience openSourceContributions githubUrl linkedinUrl bio whyMentor additionalInfo weeklyAvailability resumeUrl"
          );
        }

        // Fallback fetch if not linked
        if (!applicationData && mentor._id) {
          applicationData = await MentorApplication.findOne({ userId: mentor._id }).select(
            "fullName details techStack collegeName degree year major experience openSourceContributions githubUrl linkedinUrl bio whyMentor additionalInfo weeklyAvailability resumeUrl"
          );
        }

        // Final Fallback: try by email
        if (!applicationData && mentor.email) {
          applicationData = await MentorApplication.findOne({
            email: mentor.email.toLowerCase(),
          }).select(
            "fullName details techStack collegeName degree year major experience openSourceContributions githubUrl linkedinUrl bio whyMentor additionalInfo weeklyAvailability resumeUrl"
          );
        }

        // Count available slots
        const slotCount = await Slot.countDocuments({
          mentorId: mentor._id,
          isBooked: false,
          startTime: { $gte: new Date() },
        });

        // Calculate Average Rating
        const sessions = await Session.find({
          mentorId: mentor._id,
          status: "COMPLETED",
          "studentFeedback.rating": { $exists: true },
        }).select("studentFeedback.rating");

        const ratingCount = sessions.length;
        const totalRating = sessions.reduce(
          (sum, session) => sum + (session.studentFeedback?.rating || 0),
          0
        );
        const averageRating = ratingCount > 0 ? Number((totalRating / ratingCount).toFixed(1)) : 0;

        const mentorObj = mentor.toObject();
        if (applicationData) {
          (mentorObj as any).mentorApplicationId = applicationData;
        }

        return {
          ...mentorObj,
          availableSlots: slotCount,
          averageRating,
          ratingCount,
        };
      })
    );

    res.json({ mentors: mentorsWithDetails });
  } catch (error: any) {
    console.error("Error fetching all mentors:", error);
    res.status(500).json({
      error: "Failed to fetch mentors",
      message: error.message,
    });
  }
});

/**
 * DELETE /api/mentor/slots/:id
 * Delete a slot (only if not booked)
 */
router.delete(
  "/slots/:id",
  verifyToken as express.RequestHandler,
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const authReq = req as AuthRequest;
      const userId = authReq.user?.id;

      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const slot = await Slot.findById(id);
      if (!slot) {
        return res.status(404).json({ error: "Slot not found" });
      }

      if (slot.mentorId.toString() !== userId) {
        return res.status(403).json({ error: "You can only delete your own slots" });
      }

      if (slot.isBooked) {
        return res.status(400).json({ error: "Cannot delete a booked slot" });
      }

      await Slot.findByIdAndDelete(id);

      res.json({ message: "Slot deleted successfully" });
    } catch (error: any) {
      console.error("Error deleting slot:", error);
      res.status(500).json({
        error: "Failed to delete slot",
        message: error.message,
      });
    }
  }
);

// ==================== BOOKING ROUTES ====================

/**
 * POST /api/mentor/book
 * Book a slot (student action)
 */
router.post("/book", verifyToken as express.RequestHandler, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const menteeId = authReq.user?.id;

    if (!menteeId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { slotId } = req.body;

    if (!slotId) {
      return res.status(400).json({ error: "Slot ID is required" });
    }

    // Use transaction to prevent double booking
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const slot = await Slot.findById(slotId).session(session);
      if (!slot) {
        await session.abortTransaction();
        return res.status(404).json({ error: "Slot not found" });
      }

      if (slot.isBooked) {
        await session.abortTransaction();
        return res.status(409).json({ error: "Slot is already booked" });
      }

      if (slot.startTime < new Date()) {
        await session.abortTransaction();
        return res.status(400).json({ error: "Cannot book past slots" });
      }

      // Check if student already has a pending/accepted session with this mentor
      const existingSession = await Session.findOne({
        mentorId: slot.mentorId,
        menteeId,
        status: { $in: ["PENDING", "ACCEPTED"] },
      }).session(session);

      if (existingSession) {
        await session.abortTransaction();
        return res
          .status(409)
          .json({ error: "You already have an active session with this mentor" });
      }

      // Create session
      const newSession = await Session.create(
        [
          {
            mentorId: slot.mentorId,
            menteeId,
            slotId: slot._id,
            startTime: slot.startTime,
            endTime: slot.endTime,
            status: "PENDING",
          },
        ],
        { session }
      );

      // Mark slot as booked
      slot.isBooked = true;
      slot.sessionId = newSession[0]._id as mongoose.Types.ObjectId;
      await slot.save({ session });

      await session.commitTransaction();

      // Populate and send notifications
      const sessionWithDetails = await Session.findById(newSession[0]._id)
        .populate("mentorId", "username email")
        .populate("menteeId", "username email");

      // Notify mentor
      const mentor = await User.findById(slot.mentorId);
      if (mentor) {
        await sendEmail({
          to: mentor.email,
          subject: "New Booking Request - OS Atlas",
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2 style="color: #333;">New Booking Request</h2>
              <p>You have received a new booking request for your mentoring session.</p>
              <p><strong>Time:</strong> ${new Date(slot.startTime).toLocaleString()}</p>
              <p><strong>Student:</strong> ${(sessionWithDetails?.menteeId as any)?.username || "Unknown"}</p>
              <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/mentor-portal/sessions" 
                 style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin-top: 16px;">
                View Session
              </a>
            </div>
          `,
        });
      }

      res.status(201).json({
        message: "Slot booked successfully",
        session: sessionWithDetails,
      });
    } catch (error: any) {
      await session.abortTransaction();
      throw error;
    } finally {
      await session.endSession();
    }
  } catch (error: any) {
    console.error("Error booking slot:", error);
    res.status(500).json({
      error: "Failed to book slot",
      message: error.message,
    });
  }
});

// ==================== SESSION ROUTES ====================

/**
 * GET /api/mentor/sessions
 * Get all sessions for mentor or student
 */
router.get(
  "/sessions",
  verifyToken as express.RequestHandler,
  async (req: Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      const userId = authReq.user?.id;
      const { role, status } = req.query;

      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const user = await User.findById(userId);
      const isMentor = user?.isMentor || role === "mentor";

      const query: any = isMentor ? { mentorId: userId } : { menteeId: userId };

      if (status) {
        query.status = status;
      }

      const sessions = await Session.find(query)
        .populate("mentorId", "username email avatar")
        .populate("menteeId", "username email avatar")
        .populate("slotId", "startTime endTime")
        .sort({ createdAt: -1 });

      res.json({ sessions });
    } catch (error: any) {
      console.error("Error fetching sessions:", error);
      res.status(500).json({
        error: "Failed to fetch sessions",
        message: error.message,
      });
    }
  }
);

/**
 * PATCH /api/mentor/sessions/:id/accept
 * Accept a booking (mentor only)
 */
router.patch(
  "/sessions/:id/accept",
  verifyToken as express.RequestHandler,
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { meetingLink } = req.body;
      const authReq = req as AuthRequest;
      const userId = authReq.user?.id;

      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // First check ownership before populating (for security)
      const session = await Session.findById(id);

      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      // Compare ObjectIds properly
      const mentorIdString =
        session.mentorId instanceof mongoose.Types.ObjectId
          ? session.mentorId.toString()
          : String(session.mentorId);

      if (mentorIdString !== userId) {
        return res.status(403).json({ error: "Only the mentor can accept this session" });
      }

      // Now populate for getting mentor details
      await session.populate("mentorId", "username email");
      await session.populate("menteeId", "username email");

      if (session.status !== "PENDING") {
        return res.status(400).json({ error: "Can only accept pending sessions" });
      }

      let finalMeetingLink = meetingLink;

      // If no meeting link provided, generate a Jitsi Meet link
      if (!finalMeetingLink) {
        const mentor = session.mentorId as any;
        const mentee = session.menteeId as any;

        finalMeetingLink = generateJitsiMeetLink(
          String(session._id),
          mentor?.username,
          mentee?.username
        );
        console.log("✅ Jitsi Meet link generated:", finalMeetingLink);
      }

      session.status = "ACCEPTED";
      session.meetingLink = finalMeetingLink;
      await session.save();

      // Notify student
      const mentee = session.menteeId as any;
      if (mentee) {
        await sendEmail({
          to: mentee.email,
          subject: "Mentoring Session Accepted - OS Atlas",
          html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #333;">Your Mentoring Session Has Been Accepted!</h2>
            <p>Hello ${mentee.username},</p>
            <p>Great news! Your mentoring session has been accepted.</p>
            <p><strong>Time:</strong> ${new Date(session.startTime).toLocaleString()}</p>
            <p><strong>Meeting Link:</strong> <a href="${finalMeetingLink}">${finalMeetingLink}</a></p>
            <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/dashboard/sessions" 
               style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin-top: 16px;">
              View Session
            </a>
          </div>
        `,
        });
      }

      res.json({
        message: "Session accepted successfully",
        session,
      });
    } catch (error: any) {
      console.error("Error accepting session:", error);
      res.status(500).json({
        error: "Failed to accept session",
        message: error.message,
      });
    }
  }
);

/**
 * PATCH /api/mentor/sessions/:id/reject
 * Reject a booking (mentor only)
 */
router.patch(
  "/sessions/:id/reject",
  verifyToken as express.RequestHandler,
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { rejectionReason } = req.body;
      const authReq = req as AuthRequest;
      const userId = authReq.user?.id;

      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const session = await Session.findById(id);

      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      // Compare ObjectIds properly
      const mentorIdString =
        session.mentorId instanceof mongoose.Types.ObjectId
          ? session.mentorId.toString()
          : String(session.mentorId);

      if (mentorIdString !== userId) {
        return res.status(403).json({ error: "Only the mentor can reject this session" });
      }

      // Now populate for getting details
      await session.populate("menteeId", "username email");

      if (session.status !== "PENDING") {
        return res.status(400).json({ error: "Can only reject pending sessions" });
      }

      // Use transaction
      const mongooseSession = await mongoose.startSession();
      mongooseSession.startTransaction();

      try {
        session.status = "REJECTED";
        if (rejectionReason) {
          session.rejectionReason = rejectionReason;
        }
        await session.save({ session: mongooseSession });

        // Free up the slot
        await Slot.findByIdAndUpdate(
          session.slotId,
          { isBooked: false, sessionId: undefined },
          { session: mongooseSession }
        );

        await mongooseSession.commitTransaction();

        // Notify student
        const mentee = session.menteeId as any;
        if (mentee) {
          await sendEmail({
            to: mentee.email,
            subject: "Mentoring Session Update - OS Atlas",
            html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2 style="color: #333;">Mentoring Session Update</h2>
              <p>Hello ${mentee.username},</p>
              <p>We regret to inform you that your mentoring session request has been declined.</p>
              ${rejectionReason ? `<p><strong>Reason:</strong> ${rejectionReason}</p>` : ""}
              <p>You can book another available slot if you'd like.</p>
            </div>
          `,
          });
        }

        res.json({
          message: "Session rejected successfully",
          session,
        });
      } catch (error: any) {
        await mongooseSession.abortTransaction();
        throw error;
      } finally {
        await mongooseSession.endSession();
      }
    } catch (error: any) {
      console.error("Error rejecting session:", error);
      res.status(500).json({
        error: "Failed to reject session",
        message: error.message,
      });
    }
  }
);

/**
 * PATCH /api/mentor/sessions/:id/reschedule
 * Reschedule a session (mentor only)
 */
router.patch(
  "/sessions/:id/reschedule",
  verifyToken as express.RequestHandler,
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { newStartTime, newEndTime, meetingLink } = req.body;
      const authReq = req as AuthRequest;
      const userId = authReq.user?.id;

      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      if (!newStartTime || !newEndTime) {
        return res.status(400).json({ error: "New start time and end time are required" });
      }

      const session = await Session.findById(id);

      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      // Compare ObjectIds properly
      const mentorIdString =
        session.mentorId instanceof mongoose.Types.ObjectId
          ? session.mentorId.toString()
          : String(session.mentorId);

      if (mentorIdString !== userId) {
        return res.status(403).json({ error: "Only the mentor can reschedule this session" });
      }

      // Now populate for getting mentor details
      await session.populate("mentorId", "username email");
      await session.populate("menteeId", "username email");

      if (session.status !== "ACCEPTED" && session.status !== "PENDING") {
        return res.status(400).json({ error: "Can only reschedule accepted or pending sessions" });
      }

      const newStart = new Date(newStartTime);
      const newEnd = new Date(newEndTime);

      if (newEnd <= newStart) {
        return res.status(400).json({ error: "End time must be after start time" });
      }

      if (newStart < new Date()) {
        return res.status(400).json({ error: "Cannot reschedule to a past time" });
      }

      // Use transaction
      const mongooseSession = await mongoose.startSession();
      mongooseSession.startTransaction();

      try {
        // Free up old slot
        const oldSlot = await Slot.findById(session.slotId).session(mongooseSession);
        if (oldSlot) {
          oldSlot.isBooked = false;
          oldSlot.sessionId = undefined;
          await oldSlot.save({ session: mongooseSession });
        }

        // Create or find new slot
        let newSlot = await Slot.findOne({
          mentorId: userId,
          startTime: newStart,
          endTime: newEnd,
          isBooked: false,
        }).session(mongooseSession);

        if (!newSlot) {
          const createdSlots = await Slot.create(
            [
              {
                mentorId: userId,
                startTime: newStart,
                endTime: newEnd,
                isBooked: true,
              },
            ],
            { session: mongooseSession }
          );
          newSlot = createdSlots[0];
        } else {
          newSlot.isBooked = true;
          await newSlot.save({ session: mongooseSession });
        }

        // Update session
        session.startTime = newStart;
        session.endTime = newEnd;
        session.slotId = newSlot._id as mongoose.Types.ObjectId;
        session.status = "ACCEPTED"; // Ensure it's accepted after reschedule

        let finalMeetingLink = meetingLink;
        if (!finalMeetingLink) {
          const mentor = session.mentorId as any;
          const mentee = session.menteeId as any;

          // Generate new Jitsi Meet link for rescheduled session
          finalMeetingLink = generateJitsiMeetLink(
            String(session._id),
            mentor?.username,
            mentee?.username
          );
          console.log("✅ Jitsi Meet link generated for reschedule:", finalMeetingLink);
        }

        session.meetingLink = finalMeetingLink;
        await session.save({ session: mongooseSession });

        await mongooseSession.commitTransaction();

        // Notify student
        const mentee = session.menteeId as any;
        if (mentee) {
          await sendEmail({
            to: mentee.email,
            subject: "Mentoring Session Rescheduled - OS Atlas",
            html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2 style="color: #333;">Your Mentoring Session Has Been Rescheduled</h2>
              <p>Hello ${mentee.username},</p>
              <p>Your mentoring session has been rescheduled to a new time.</p>
              <p><strong>New Time:</strong> ${newStart.toLocaleString()}</p>
              <p><strong>Meeting Link:</strong> <a href="${finalMeetingLink}">${finalMeetingLink}</a></p>
              <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/dashboard/sessions" 
                 style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin-top: 16px;">
                View Session
              </a>
            </div>
          `,
          });
        }

        res.json({
          message: "Session rescheduled successfully",
          session,
        });
      } catch (error: any) {
        await mongooseSession.abortTransaction();
        throw error;
      } finally {
        await mongooseSession.endSession();
      }
    } catch (error: any) {
      console.error("Error rescheduling session:", error);
      res.status(500).json({
        error: "Failed to reschedule session",
        message: error.message,
      });
    }
  }
);

/**
 * PATCH /api/mentor/sessions/:id/cancel
 * Cancel a session (mentor or student)
 */
router.patch(
  "/sessions/:id/cancel",
  verifyToken as express.RequestHandler,
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { cancellationReason } = req.body;
      const authReq = req as AuthRequest;
      const userId = authReq.user?.id;

      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const session = await Session.findById(id);

      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      // Compare ObjectIds properly
      const mentorIdString =
        session.mentorId instanceof mongoose.Types.ObjectId
          ? session.mentorId.toString()
          : String(session.mentorId);
      const menteeIdString =
        session.menteeId instanceof mongoose.Types.ObjectId
          ? session.menteeId.toString()
          : String(session.menteeId);

      const isMentor = mentorIdString === userId;
      const isMentee = menteeIdString === userId;

      // Now populate for getting details
      await session.populate("mentorId", "username email");
      await session.populate("menteeId", "username email");

      if (!isMentor && !isMentee) {
        return res.status(403).json({ error: "You can only cancel your own sessions" });
      }

      if (session.status === "CANCELLED") {
        return res.status(400).json({ error: "Session is already cancelled" });
      }

      if (session.status === "COMPLETED") {
        return res.status(400).json({ error: "Cannot cancel a completed session" });
      }

      // Use transaction
      const mongooseSession = await mongoose.startSession();
      mongooseSession.startTransaction();

      try {
        session.status = "CANCELLED";
        if (cancellationReason) {
          session.cancellationReason = cancellationReason;
        }
        await session.save({ session: mongooseSession });

        // Free up the slot
        await Slot.findByIdAndUpdate(
          session.slotId,
          { isBooked: false, sessionId: undefined },
          { session: mongooseSession }
        );

        await mongooseSession.commitTransaction();

        // Notify the other party
        const mentor = session.mentorId as any;
        const mentee = session.menteeId as any;
        const recipient = isMentor ? mentee : mentor;

        if (recipient) {
          await sendEmail({
            to: recipient.email,
            subject: "Mentoring Session Cancelled - OS Atlas",
            html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2 style="color: #333;">Mentoring Session Cancelled</h2>
              <p>Hello ${recipient.username},</p>
              <p>Your mentoring session has been cancelled.</p>
              ${cancellationReason ? `<p><strong>Reason:</strong> ${cancellationReason}</p>` : ""}
            </div>
          `,
          });
        }

        res.json({
          message: "Session cancelled successfully",
          session,
        });
      } catch (error: any) {
        await mongooseSession.abortTransaction();
        throw error;
      } finally {
        await mongooseSession.endSession();
      }
    } catch (error: any) {
      console.error("Error cancelling session:", error);
      res.status(500).json({
        error: "Failed to cancel session",
        message: error.message,
      });
    }
  }
);

/**
 * PATCH /api/mentor/sessions/:id/feedback
 * Submit feedback for a session (mentor or student)
 */
router.patch(
  "/sessions/:id/feedback",
  verifyToken as express.RequestHandler,
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { rating, status, notes } = req.body;
      const authReq = req as AuthRequest;
      const userId = authReq.user?.id;

      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const session = await Session.findById(id);

      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      // Compare ObjectIds properly
      const mentorIdString =
        session.mentorId instanceof mongoose.Types.ObjectId
          ? session.mentorId.toString()
          : String(session.mentorId);
      const menteeIdString =
        session.menteeId instanceof mongoose.Types.ObjectId
          ? session.menteeId.toString()
          : String(session.menteeId);

      const isMentor = mentorIdString === userId;
      const isMentee = menteeIdString === userId;

      if (!isMentor && !isMentee) {
        return res
          .status(403)
          .json({ error: "You can only submit feedback for your own sessions" });
      }

      // Update feedback based on role
      if (isMentor) {
        session.mentorFeedback = {
          status,
          notes,
          submittedAt: new Date(),
        };
      } else {
        session.studentFeedback = {
          rating: Number(rating),
          status,
          submittedAt: new Date(),
        };
      }

      // If both side has submitted or just one, we can mark session as COMPLETED if not already
      // But user logic implies we just store feedback.
      // We'll mark as COMPLETED if it isn't already, assuming feedback means it's done.
      if (session.status !== "COMPLETED") {
        session.status = "COMPLETED";
      }

      await session.save();

      res.json({
        message: "Feedback submitted successfully",
        session,
      });
    } catch (error: any) {
      console.error("Error submitting feedback:", error);
      res.status(500).json({
        error: "Failed to submit feedback",
        message: error.message,
      });
    }
  }
);

// Admin: Get Detailed Mentor Stats
router.get("/:id/admin-details", adminMiddleware, async (req: AdminRequest, res: Response) => {
  try {
    const mentorId = req.params.id;
    const mentor = await User.findById(mentorId).select("-password");
    if (!mentor) {
      return res.status(404).json({ error: "Mentor not found" });
    }

    const application = await MentorApplication.findOne({ userId: mentorId });

    // Slots
    const totalSlots = await Slot.countDocuments({ mentorId });
    const bookedSlots = await Slot.countDocuments({
      mentorId,
      isBooked: true,
    });
    const availableSlots = await Slot.countDocuments({
      mentorId,
      isBooked: false,
      startTime: { $gte: new Date() },
    });

    // Sessions
    const sessions = await Session.find({ mentorId }).select("status studentFeedback");
    const completedSessions = sessions.filter((s) => s.status === "COMPLETED").length;

    // Ratings
    const ratedSessions = sessions.filter((s) => s.studentFeedback?.rating);
    const ratingCount = ratedSessions.length;
    const totalRating = ratedSessions.reduce((sum, s) => sum + (s.studentFeedback?.rating || 0), 0);
    const averageRating = ratingCount > 0 ? Number((totalRating / ratingCount).toFixed(1)) : 0;

    // Proposals
    const proposalsReviewed = await ShowcaseProject.countDocuments({
      assignedMentor: mentorId,
      status: { $in: ["approved", "rejected", "changes_requested"] },
    });

    // Active Days (simple approximation: days since creation)
    // Use 'createdAt' from Mongoose document. If not present (legacy), default to 0.
    const createdAt = (mentor as any).createdAt || new Date();
    const activeDays = Math.floor(
      (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60 * 24)
    );

    res.json({
      mentor: {
        ...mentor.toObject(),
        mentorApplicationId: application,
      },
      stats: {
        totalSlots,
        bookedSlots,
        availableSlots,
        completedSessions,
        proposalsReviewed,
        activeDays,
        averageRating,
        ratingCount,
      },
    });
  } catch (error: any) {
    console.error("Error fetching mentor admin details:", error);
    res.status(500).json({ error: "Failed to fetch details" });
  }
});

export default router;
