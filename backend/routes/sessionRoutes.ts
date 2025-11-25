import express, { Request, Response } from "express";
import MentorshipSession from "../models/MentorshipSession.js";
import User from "../models/User.js";
import { sendEmail } from "../utils/emailService.js";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * POST /api/sessions/book
 * Book a mentorship session (student only)
 */
router.post("/book", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { mentorId, requestedDate, requestedTime, duration, topic } = req.body;
    const studentId = req.user?.id;

    if (!studentId) {
      return res.status(401).json({
        error: "Unauthorized",
        message: "You must be logged in to book a session",
      });
    }

    if (!mentorId || !requestedDate || !requestedTime) {
      return res.status(400).json({
        error: "Missing required fields",
        message: "Mentor ID, date, and time are required",
      });
    }

    // Verify mentor exists
    const mentor = await User.findById(mentorId);
    if (!mentor) {
      return res.status(404).json({
        error: "Mentor not found",
        message: "The specified mentor does not exist",
      });
    }

    // Check if student is trying to book with themselves
    if (studentId === mentorId) {
      return res.status(400).json({
        error: "Invalid booking",
        message: "You cannot book a session with yourself",
      });
    }

    // Create session
    const session = new MentorshipSession({
      studentId,
      mentorId,
      requestedDate: new Date(requestedDate),
      requestedTime,
      duration: duration || 60,
      topic: topic || "",
      status: "PENDING",
    });

    await session.save();

    // Populate user details for response
    await session.populate("studentId", "username email avatar");
    await session.populate("mentorId", "username email avatar");

    res.status(201).json({
      message: "Session booked successfully",
      session,
    });
  } catch (error: any) {
    console.error("Error booking session:", error);
    res.status(500).json({
      error: "Failed to book session",
      message: error.message,
    });
  }
});

/**
 * GET /api/sessions/my-sessions
 * Get all sessions for the authenticated user (student or mentor)
 */
router.get("/my-sessions", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const { role, status } = req.query; // role: 'student' | 'mentor'

    if (!userId) {
      return res.status(401).json({
        error: "Unauthorized",
        message: "You must be logged in",
      });
    }

    const filter: any = {};
    if (role === "mentor") {
      filter.mentorId = userId;
    } else {
      filter.studentId = userId;
    }

    if (status) {
      filter.status = status;
    }

    const sessions = await MentorshipSession.find(filter)
      .populate("studentId", "username email avatar")
      .populate("mentorId", "username email avatar")
      .sort({ requestedDate: -1, createdAt: -1 })
      .lean();

    res.json({
      sessions,
      count: sessions.length,
    });
  } catch (error: any) {
    console.error("Error fetching sessions:", error);
    res.status(500).json({
      error: "Failed to fetch sessions",
      message: error.message,
    });
  }
});

/**
 * GET /api/sessions/mentors
 * Get all available mentors
 */
router.get("/mentors", async (req: Request, res: Response) => {
  try {
    // For now, we'll return all users. In the future, you might want to add a 'isMentor' field
    // or check if they have an approved mentor application
    const mentors = await User.find({})
      .select("username email avatar")
      .limit(100)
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
 * PATCH /api/sessions/:sessionId/accept
 * Accept a session request (mentor only)
 */
router.patch(
  "/:sessionId/accept",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const { sessionId } = req.params;
      const { meetingLink } = req.body;
      const mentorId = req.user?.id;

      if (!mentorId) {
        return res.status(401).json({
          error: "Unauthorized",
          message: "You must be logged in",
        });
      }

      if (!meetingLink) {
        return res.status(400).json({
          error: "Missing meeting link",
          message: "Meeting link is required to accept a session",
        });
      }

      const session = await MentorshipSession.findById(sessionId);

      if (!session) {
        return res.status(404).json({
          error: "Session not found",
          message: "The specified session does not exist",
        });
      }

      // Verify the user is the mentor for this session
      if (session.mentorId.toString() !== mentorId) {
        return res.status(403).json({
          error: "Forbidden",
          message: "You can only accept sessions where you are the mentor",
        });
      }

      if (session.status !== "PENDING") {
        return res.status(400).json({
          error: "Invalid session status",
          message: `Session is already ${session.status.toLowerCase()}`,
        });
      }

      // Update session
      session.status = "ACCEPTED";
      session.meetingLink = meetingLink;
      await session.save();

      // Populate user details
      await session.populate("studentId", "username email avatar");
      await session.populate("mentorId", "username email avatar");

      // Send emails to both student and mentor
      const student = session.studentId as any;
      const mentor = session.mentorId as any;

      // Email to student
      await sendEmail({
        to: student.email,
        subject: "Your Mentorship Session Has Been Accepted!",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #333;">Great News! Your Session Has Been Accepted</h2>
            <p style="color: #666; font-size: 16px;">Hi ${student.username},</p>
            <p style="color: #666; font-size: 16px;">Your mentorship session with ${mentor.username} has been accepted!</p>
            <div style="background-color: #f5f5f5; border-radius: 8px; padding: 20px; margin: 30px 0;">
              <p style="margin: 10px 0;"><strong>Date:</strong> ${new Date(session.requestedDate).toLocaleDateString()}</p>
              <p style="margin: 10px 0;"><strong>Time:</strong> ${session.requestedTime}</p>
              <p style="margin: 10px 0;"><strong>Duration:</strong> ${session.duration} minutes</p>
              <p style="margin: 10px 0;"><strong>Meeting Link:</strong> <a href="${meetingLink}" style="color: #4F46E5;">${meetingLink}</a></p>
            </div>
            <a href="${meetingLink}" 
               style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin-top: 16px;">
              Join Meeting
            </a>
          </div>
        `,
      });

      // Email to mentor
      await sendEmail({
        to: mentor.email,
        subject: "Mentorship Session Confirmed",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #333;">Session Confirmed</h2>
            <p style="color: #666; font-size: 16px;">Hi ${mentor.username},</p>
            <p style="color: #666; font-size: 16px;">You have accepted a mentorship session with ${student.username}.</p>
            <div style="background-color: #f5f5f5; border-radius: 8px; padding: 20px; margin: 30px 0;">
              <p style="margin: 10px 0;"><strong>Date:</strong> ${new Date(session.requestedDate).toLocaleDateString()}</p>
              <p style="margin: 10px 0;"><strong>Time:</strong> ${session.requestedTime}</p>
              <p style="margin: 10px 0;"><strong>Duration:</strong> ${session.duration} minutes</p>
              <p style="margin: 10px 0;"><strong>Meeting Link:</strong> <a href="${meetingLink}" style="color: #4F46E5;">${meetingLink}</a></p>
            </div>
            <a href="${meetingLink}" 
               style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin-top: 16px;">
              Join Meeting
            </a>
          </div>
        `,
      });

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
 * PATCH /api/sessions/:sessionId/reject
 * Reject a session request (mentor only)
 */
router.patch(
  "/:sessionId/reject",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const { sessionId } = req.params;
      const { reason } = req.body;
      const mentorId = req.user?.id;

      if (!mentorId) {
        return res.status(401).json({
          error: "Unauthorized",
          message: "You must be logged in",
        });
      }

      const session = await MentorshipSession.findById(sessionId);

      if (!session) {
        return res.status(404).json({
          error: "Session not found",
          message: "The specified session does not exist",
        });
      }

      // Verify the user is the mentor for this session
      if (session.mentorId.toString() !== mentorId) {
        return res.status(403).json({
          error: "Forbidden",
          message: "You can only reject sessions where you are the mentor",
        });
      }

      if (session.status !== "PENDING") {
        return res.status(400).json({
          error: "Invalid session status",
          message: `Session is already ${session.status.toLowerCase()}`,
        });
      }

      // Update session
      session.status = "REJECTED";
      await session.save();

      // Populate user details
      await session.populate("studentId", "username email avatar");
      await session.populate("mentorId", "username email avatar");

      const student = session.studentId as any;

      // Send email to student
      await sendEmail({
        to: student.email,
        subject: "Mentorship Session Update",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #333;">Session Request Update</h2>
            <p style="color: #666; font-size: 16px;">Hi ${student.username},</p>
            <p style="color: #666; font-size: 16px;">Unfortunately, your mentorship session request has been declined.</p>
            ${reason ? `<p style="color: #666; font-size: 16px;"><strong>Reason:</strong> ${reason}</p>` : ""}
            <p style="color: #666; font-size: 16px;">You can try booking with another mentor or request a different time slot.</p>
          </div>
        `,
      });

      res.json({
        message: "Session rejected successfully",
        session,
      });
    } catch (error: any) {
      console.error("Error rejecting session:", error);
      res.status(500).json({
        error: "Failed to reject session",
        message: error.message,
      });
    }
  }
);

export default router;

