import express, { Request, Response } from "express";
import MentorSlot from "../models/MentorSlot.js";
import MentorshipSession from "../models/MentorshipSession.js";
import User from "../models/User.js";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";
import { sendEmail } from "../utils/emailService.js";
import { generateMeetingLink, formatMeetingDetails } from "../utils/meetingLinkGenerator.js";

const router = express.Router();

/**
 * GET /api/mentor-slots/available
 * Get available slots for all mentors or a specific mentor
 */
router.get("/available", async (req: Request, res: Response) => {
  try {
    const { mentorId, date } = req.query;

    const filter: any = {
      isAvailable: true,
      date: { $gte: new Date() }, // Only future slots
    };

    if (mentorId) {
      filter.mentorId = mentorId;
    }

    if (date) {
      const startOfDay = new Date(date as string);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date as string);
      endOfDay.setHours(23, 59, 59, 999);
      filter.date = { $gte: startOfDay, $lte: endOfDay };
    }

    const slots = await MentorSlot.find(filter)
      .populate("mentorId", "username email avatar")
      .sort({ date: 1, startTime: 1 })
      .lean();

    res.json({
      slots,
      count: slots.length,
    });
  } catch (error: any) {
    console.error("Error fetching available slots:", error);
    res.status(500).json({
      error: "Failed to fetch slots",
      message: error.message,
    });
  }
});

/**
 * GET /api/mentor-slots/my-slots
 * Get all slots for the authenticated mentor
 */
router.get("/my-slots", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const mentorId = req.user?.id;
    const { date, isAvailable } = req.query;

    if (!mentorId) {
      return res.status(401).json({
        error: "Unauthorized",
        message: "You must be logged in",
      });
    }

    // Verify user is a mentor
    const user = await User.findById(mentorId);
    if (!user || !user.isMentor) {
      return res.status(403).json({
        error: "Forbidden",
        message: "Only mentors can access this endpoint",
      });
    }

    const filter: any = { mentorId };

    if (date) {
      const startOfDay = new Date(date as string);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date as string);
      endOfDay.setHours(23, 59, 59, 999);
      filter.date = { $gte: startOfDay, $lte: endOfDay };
    }

    if (isAvailable !== undefined) {
      filter.isAvailable = isAvailable === "true";
    }

    const slots = await MentorSlot.find(filter)
      .populate("bookedBy", "username email avatar")
      .sort({ date: 1, startTime: 1 })
      .lean();

    res.json({
      slots,
      count: slots.length,
    });
  } catch (error: any) {
    console.error("Error fetching mentor slots:", error);
    res.status(500).json({
      error: "Failed to fetch slots",
      message: error.message,
    });
  }
});

/**
 * POST /api/mentor-slots/create
 * Create available slots for a mentor
 */
router.post("/create", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const mentorId = req.user?.id;
    const { date, startTime, endTime, duration } = req.body;

    if (!mentorId) {
      return res.status(401).json({
        error: "Unauthorized",
        message: "You must be logged in",
      });
    }

    // Verify user is a mentor
    const user = await User.findById(mentorId);
    if (!user || !user.isMentor) {
      return res.status(403).json({
        error: "Forbidden",
        message: "Only mentors can create slots",
      });
    }

    if (!date || !startTime || !endTime) {
      return res.status(400).json({
        error: "Missing required fields",
        message: "Date, start time, and end time are required",
      });
    }

    const slot = new MentorSlot({
      mentorId,
      date: new Date(date),
      startTime,
      endTime,
      duration: duration || 60,
      isAvailable: true,
    });

    await slot.save();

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
});

/**
 * POST /api/mentor-slots/book
 * Book a slot (student only)
 */
router.post("/book", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const studentId = req.user?.id;
    const { slotId, topic } = req.body;

    if (!studentId) {
      return res.status(401).json({
        error: "Unauthorized",
        message: "You must be logged in",
      });
    }

    if (!slotId) {
      return res.status(400).json({
        error: "Missing slot ID",
        message: "Slot ID is required",
      });
    }

    const slot = await MentorSlot.findById(slotId).populate("mentorId");

    if (!slot) {
      return res.status(404).json({
        error: "Slot not found",
        message: "The specified slot does not exist",
      });
    }

    if (!slot.isAvailable) {
      return res.status(400).json({
        error: "Slot not available",
        message: "This slot has already been booked",
      });
    }

    // Mark slot as booked
    slot.isAvailable = false;
    slot.bookedBy = studentId;
    await slot.save();

    // Create mentorship session
    const mentorId = (slot.mentorId as any)._id || slot.mentorId;
    const session = new MentorshipSession({
      studentId,
      mentorId: mentorId,
      requestedDate: slot.date,
      requestedTime: slot.startTime,
      duration: slot.duration,
      topic: topic || "",
      status: "PENDING",
    });

    await session.save();

    await session.populate("studentId", "username email avatar");
    await session.populate("mentorId", "username email avatar");

    res.status(201).json({
      message: "Slot booked successfully. Waiting for mentor confirmation.",
      session,
    });
  } catch (error: any) {
    console.error("Error booking slot:", error);
    res.status(500).json({
      error: "Failed to book slot",
      message: error.message,
    });
  }
});

/**
 * PATCH /api/mentor-slots/:slotId/accept
 * Accept a booked slot and provide meeting link
 */
router.patch(
  "/:slotId/accept",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const mentorId = req.user?.id;
      const { slotId } = req.params;
      const { meetingLink: providedMeetingLink } = req.body;

      if (!mentorId) {
        return res.status(401).json({
          error: "Unauthorized",
          message: "You must be logged in",
        });
      }

      const slot = await MentorSlot.findById(slotId).populate("mentorId").populate("bookedBy");

      if (!slot) {
        return res.status(404).json({
          error: "Slot not found",
          message: "The specified slot does not exist",
        });
      }

      // Handle both populated and unpopulated mentorId
      const slotMentorId = (slot.mentorId as any)?._id?.toString() || (slot.mentorId as any)?.toString() || slot.mentorId.toString();
      if (slotMentorId !== mentorId) {
        console.error(`Mentor ID mismatch: slot.mentorId=${slotMentorId}, req.user.id=${mentorId}`);
        return res.status(403).json({
          error: "Forbidden",
          message: "You can only accept your own slots",
        });
      }

      if (slot.isAvailable) {
        return res.status(400).json({
          error: "Slot not booked",
          message: "This slot has not been booked yet",
        });
      }

      // Find the associated session
      const mentorIdObj = (slot.mentorId as any)._id || slot.mentorId;
      const bookedById = (slot.bookedBy as any)?._id || slot.bookedBy;
      const session = await MentorshipSession.findOne({
        studentId: bookedById,
        mentorId: mentorIdObj,
        requestedDate: slot.date,
        requestedTime: slot.startTime,
      });

      if (!session) {
        return res.status(404).json({
          error: "Session not found",
          message: "Associated session not found",
        });
      }

      // Generate meeting link automatically if not provided
      let meetingLink = providedMeetingLink;
      if (!meetingLink || meetingLink.trim() === "") {
        await session.populate("studentId", "username email avatar");
        await session.populate("mentorId", "username email avatar");
        const student = session.studentId as any;
        const mentor = session.mentorId as any;
        
        meetingLink = generateMeetingLink({
          date: slot.date,
          time: `${slot.startTime} - ${slot.endTime}`,
          studentName: student.username,
          mentorName: mentor.username,
          topic: session.topic,
        });
        console.log(`✅ Auto-generated meeting link: ${meetingLink}`);
      }

      // Update session
      session.status = "ACCEPTED";
      session.meetingLink = meetingLink.trim();
      await session.save();

      await session.populate("studentId", "username email avatar");
      await session.populate("mentorId", "username email avatar");

      const student = session.studentId as any;
      const mentor = session.mentorId as any;
      const slotMentor = slot.mentorId as any;

      // Send emails to both student and mentor
      await sendEmail({
        to: student.email,
        subject: "Your Mentorship Session Has Been Confirmed!",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #333;">Session Confirmed!</h2>
            <p style="color: #666; font-size: 16px;">Hi ${student.username},</p>
            <p style="color: #666; font-size: 16px;">Your mentorship session with ${slotMentor?.username || mentor.username} has been confirmed!</p>
            <div style="background-color: #f5f5f5; border-radius: 8px; padding: 20px; margin: 30px 0;">
              <p style="margin: 10px 0;"><strong>Date:</strong> ${new Date(slot.date).toLocaleDateString()}</p>
              <p style="margin: 10px 0;"><strong>Time:</strong> ${slot.startTime} - ${slot.endTime}</p>
              <p style="margin: 10px 0;"><strong>Duration:</strong> ${slot.duration} minutes</p>
              <p style="margin: 10px 0;"><strong>Meeting Link:</strong> <a href="${meetingLink}" style="color: #4F46E5;">${meetingLink}</a></p>
            </div>
            <a href="${meetingLink}" 
               style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin-top: 16px;">
              Join Meeting
            </a>
          </div>
        `,
      });

      await sendEmail({
        to: slotMentor?.email || mentor.email,
        subject: "Mentorship Session Confirmed",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #333;">Session Confirmed</h2>
            <p style="color: #666; font-size: 16px;">Hi ${slotMentor?.username || mentor.username},</p>
            <p style="color: #666; font-size: 16px;">You have confirmed a mentorship session with ${student.username}.</p>
            <div style="background-color: #f5f5f5; border-radius: 8px; padding: 20px; margin: 30px 0;">
              <p style="margin: 10px 0;"><strong>Date:</strong> ${new Date(slot.date).toLocaleDateString()}</p>
              <p style="margin: 10px 0;"><strong>Time:</strong> ${slot.startTime} - ${slot.endTime}</p>
              <p style="margin: 10px 0;"><strong>Duration:</strong> ${slot.duration} minutes</p>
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
        message: "Slot accepted and meeting link shared",
        session,
      });
    } catch (error: any) {
      console.error("Error accepting slot:", error);
      res.status(500).json({
        error: "Failed to accept slot",
        message: error.message,
      });
    }
  }
);

/**
 * PATCH /api/mentor-slots/:slotId/reject
 * Reject a booked slot
 */
router.patch(
  "/:slotId/reject",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const mentorId = req.user?.id;
      const { slotId } = req.params;
      const { reason } = req.body;

      const slot = await MentorSlot.findById(slotId).populate("mentorId").populate("bookedBy");

      if (!slot) {
        return res.status(404).json({
          error: "Slot not found",
        });
      }

      // Handle both populated and unpopulated mentorId
      const slotMentorIdStr = (slot.mentorId as any)?._id?.toString() || (slot.mentorId as any)?.toString() || slot.mentorId.toString();
      if (slotMentorIdStr !== mentorId) {
        return res.status(403).json({
          error: "Forbidden",
          message: "You can only reject your own slots",
        });
      }

      // Store bookedBy before clearing it
      const bookedById = (slot.bookedBy as any)?._id || slot.bookedBy;
      const slotMentorId = (slot.mentorId as any)._id || slot.mentorId;

      // Update session status first (before clearing slot)
      const session = await MentorshipSession.findOne({
        studentId: bookedById,
        mentorId: slotMentorId,
        requestedDate: slot.date,
        requestedTime: slot.startTime,
      });

      if (session) {
        session.status = "REJECTED";
        await session.save();
      }

      // Mark slot as available again
      slot.isAvailable = true;
      slot.bookedBy = undefined;
      await slot.save();

      // Get student email from session or populated slot
      let studentEmail: string | undefined;
      if (session) {
        await session.populate("studentId");
        studentEmail = (session.studentId as any)?.email;
      } else if ((slot.bookedBy as any)?.email) {
        studentEmail = (slot.bookedBy as any).email;
      }

      if (studentEmail) {
        await sendEmail({
          to: studentEmail,
          subject: "Mentorship Session Update",
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2 style="color: #333;">Session Request Update</h2>
              <p style="color: #666; font-size: 16px;">Unfortunately, your session request has been declined.</p>
              ${reason ? `<p style="color: #666; font-size: 16px;"><strong>Reason:</strong> ${reason}</p>` : ""}
            </div>
          `,
        });
      }

      res.json({
        message: "Slot rejected",
      });
    } catch (error: any) {
      console.error("Error rejecting slot:", error);
      res.status(500).json({
        error: "Failed to reject slot",
        message: error.message,
      });
    }
  }
);

/**
 * PATCH /api/mentor-slots/:slotId/reschedule
 * Reschedule a booked slot
 */
router.patch(
  "/:slotId/reschedule",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const mentorId = req.user?.id;
      const { slotId } = req.params;
      const { newDate, newStartTime, newEndTime, meetingLink: providedMeetingLink } = req.body;

      if (!newDate || !newStartTime || !newEndTime) {
        return res.status(400).json({
          error: "Missing required fields",
          message: "New date, start time, and end time are required",
        });
      }

      const slot = await MentorSlot.findById(slotId).populate("mentorId").populate("bookedBy");

      if (!slot) {
        return res.status(404).json({
          error: "Slot not found",
        });
      }

      // Handle both populated and unpopulated mentorId
      const slotMentorIdStr = (slot.mentorId as any)?._id?.toString() || (slot.mentorId as any)?.toString() || slot.mentorId.toString();
      if (slotMentorIdStr !== mentorId) {
        return res.status(403).json({
          error: "Forbidden",
          message: "You can only reschedule your own slots",
        });
      }

      // Store IDs before updating
      const bookedById = (slot.bookedBy as any)?._id || slot.bookedBy;
      const slotMentorId = (slot.mentorId as any)._id || slot.mentorId;

      // Update slot
      slot.date = new Date(newDate);
      slot.startTime = newStartTime;
      slot.endTime = newEndTime;
      await slot.save();

      // Update session - use stored IDs
      const session = await MentorshipSession.findOne({
        studentId: bookedById,
        mentorId: slotMentorId,
      });

      if (session) {
        session.requestedDate = new Date(newDate);
        session.requestedTime = newStartTime;
        
        // Generate new meeting link if not provided
        let meetingLink = providedMeetingLink;
        if (!meetingLink || meetingLink.trim() === "") {
          await session.populate("studentId", "username email avatar");
          await session.populate("mentorId", "username email avatar");
          const student = session.studentId as any;
          const mentor = session.mentorId as any;
          
          meetingLink = generateMeetingLink({
            date: new Date(newDate),
            time: `${newStartTime} - ${newEndTime}`,
            studentName: student.username,
            mentorName: mentor.username,
            topic: session.topic,
          });
          console.log(`✅ Auto-generated new meeting link for reschedule: ${meetingLink}`);
        }
        
        session.meetingLink = meetingLink.trim();
        session.status = "ACCEPTED";
        await session.save();

        // Get student and mentor emails from session
        await session.populate("studentId", "username email avatar");
        await session.populate("mentorId", "username email avatar");
        const student = session.studentId as any;
        const mentor = session.mentorId as any;

        const meetingDetails = formatMeetingDetails({
          date: new Date(newDate),
          time: `${newStartTime} - ${newEndTime}`,
          studentName: student.username,
          mentorName: mentor.username,
          topic: session.topic,
          meetingLink: meetingLink.trim(),
        });

        // Send email to student
        if (student?.email) {
          await sendEmail({
            to: student.email,
            subject: "Mentorship Session Rescheduled",
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #333;">Session Rescheduled</h2>
                <p style="color: #666; font-size: 16px;">Hi ${student.username},</p>
                <p style="color: #666; font-size: 16px;">Your mentorship session has been rescheduled. Please note the new date and time below.</p>
                ${meetingDetails}
                <a href="${meetingLink}" 
                   style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin-top: 16px;">
                  Join Meeting
                </a>
              </div>
            `,
          });
        }

        // Send email to mentor
        if (mentor?.email) {
          await sendEmail({
            to: mentor.email,
            subject: "Mentorship Session Rescheduled",
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #333;">Session Rescheduled</h2>
                <p style="color: #666; font-size: 16px;">Hi ${mentor.username},</p>
                <p style="color: #666; font-size: 16px;">You have rescheduled your mentorship session with ${student.username}.</p>
                ${meetingDetails}
                <a href="${meetingLink}" 
                   style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin-top: 16px;">
                  Join Meeting
                </a>
              </div>
            `,
          });
        }
      }

      res.json({
        message: "Slot rescheduled successfully and new meeting link shared",
        slot,
      });
    } catch (error: any) {
      console.error("Error rescheduling slot:", error);
      res.status(500).json({
        error: "Failed to reschedule slot",
        message: error.message,
      });
    }
  }
);

/**
 * PATCH /api/mentor-slots/:slotId/cancel
 * Cancel a booked slot
 */
router.patch(
  "/:slotId/cancel",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const mentorId = req.user?.id;
      const { slotId } = req.params;
      const { reason } = req.body;

      if (!mentorId) {
        return res.status(401).json({
          error: "Unauthorized",
          message: "You must be logged in",
        });
      }

      const slot = await MentorSlot.findById(slotId).populate("mentorId").populate("bookedBy");

      if (!slot) {
        return res.status(404).json({
          error: "Slot not found",
          message: "The specified slot does not exist",
        });
      }

      // Handle both populated and unpopulated mentorId
      const slotMentorIdStr = (slot.mentorId as any)?._id?.toString() || (slot.mentorId as any)?.toString() || slot.mentorId.toString();
      if (slotMentorIdStr !== mentorId) {
        return res.status(403).json({
          error: "Forbidden",
          message: "You can only cancel your own slots",
        });
      }

      if (slot.isAvailable) {
        return res.status(400).json({
          error: "Slot not booked",
          message: "This slot has not been booked yet",
        });
      }

      // Store IDs before clearing
      const bookedById = (slot.bookedBy as any)?._id || slot.bookedBy;
      const slotMentorId = (slot.mentorId as any)._id || slot.mentorId;

      // Find and update session
      const session = await MentorshipSession.findOne({
        studentId: bookedById,
        mentorId: slotMentorId,
        requestedDate: slot.date,
        requestedTime: slot.startTime,
      });

      if (session) {
        session.status = "CANCELLED";
        await session.save();

        // Get student and mentor emails
        await session.populate("studentId", "username email avatar");
        await session.populate("mentorId", "username email avatar");
        const student = session.studentId as any;
        const mentor = session.mentorId as any;

        // Send cancellation email to student
        if (student?.email) {
          await sendEmail({
            to: student.email,
            subject: "Mentorship Session Cancelled",
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #333;">Session Cancelled</h2>
                <p style="color: #666; font-size: 16px;">Hi ${student.username},</p>
                <p style="color: #666; font-size: 16px;">Unfortunately, your mentorship session with ${mentor.username} has been cancelled.</p>
                <div style="background-color: #f5f5f5; border-radius: 8px; padding: 20px; margin: 30px 0;">
                  <p style="margin: 10px 0;"><strong>Date:</strong> ${new Date(slot.date).toLocaleDateString()}</p>
                  <p style="margin: 10px 0;"><strong>Time:</strong> ${slot.startTime} - ${slot.endTime}</p>
                  ${reason ? `<p style="margin: 10px 0;"><strong>Reason:</strong> ${reason}</p>` : ""}
                </div>
                <p style="color: #666; font-size: 16px;">You can book another session with this mentor or explore other available mentors.</p>
                <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/dashboard/sessions" 
                   style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin-top: 16px;">
                  Book Another Session
                </a>
              </div>
            `,
          });
        }

        // Send confirmation email to mentor
        if (mentor?.email) {
          await sendEmail({
            to: mentor.email,
            subject: "Mentorship Session Cancelled",
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #333;">Session Cancelled</h2>
                <p style="color: #666; font-size: 16px;">Hi ${mentor.username},</p>
                <p style="color: #666; font-size: 16px;">You have cancelled your mentorship session with ${student.username}.</p>
                <div style="background-color: #f5f5f5; border-radius: 8px; padding: 20px; margin: 30px 0;">
                  <p style="margin: 10px 0;"><strong>Date:</strong> ${new Date(slot.date).toLocaleDateString()}</p>
                  <p style="margin: 10px 0;"><strong>Time:</strong> ${slot.startTime} - ${slot.endTime}</p>
                  ${reason ? `<p style="margin: 10px 0;"><strong>Reason:</strong> ${reason}</p>` : ""}
                </div>
                <p style="color: #666; font-size: 16px;">The slot has been made available again for other students to book.</p>
              </div>
            `,
          });
        }
      }

      // Mark slot as available again
      slot.isAvailable = true;
      slot.bookedBy = undefined;
      await slot.save();

      res.json({
        message: "Slot cancelled successfully and notifications sent",
        slot,
      });
    } catch (error: any) {
      console.error("Error cancelling slot:", error);
      res.status(500).json({
        error: "Failed to cancel slot",
        message: error.message,
      });
    }
  }
);

export default router;

