import express, { Request, Response } from "express";
import { verifyToken, AuthRequest } from "../middleware/authMiddleware.js";
import BugReport from "../models/BugReport.js";
import Activity from "../models/Activity.js";

const router = express.Router();

// POST submit bug report
router.post(
  "/",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const {
        title,
        description,
        stepsToReproduce,
        expectedBehavior,
        actualBehavior,
        browserInfo,
        deviceInfo,
        additionalInfo,
        attachments,
        url,
      } = req.body;

      // Validate required fields
      if (!title || !description || !browserInfo || !deviceInfo) {
        return res.status(400).json({
          error: "Missing required fields",
          details: {
            title: !title,
            description: !description,
            browserInfo: !browserInfo,
            deviceInfo: !deviceInfo,
          },
        });
      }

      // Create bug report
      const bugReport = await BugReport.create({
        title: title.trim(),
        description: description.trim(),
        stepsToReproduce: stepsToReproduce?.trim(),
        expectedBehavior: expectedBehavior?.trim(),
        actualBehavior: actualBehavior?.trim(),
        browserInfo,
        deviceInfo,
        additionalInfo: additionalInfo?.trim(),
        attachments: attachments || [],
        url,
        status: "pending",
        priority: "medium",
        submittedBy: authReq.user.id,
      });

      // Log activity
      await Activity.create({
        user: authReq.user.id,
        action: "bug_report_submitted",
        details: `Bug report submitted: ${title}`,
        ipAddress: req.ip,
      });

      res.status(201).json({
        bugReport,
        message: "Bug report submitted successfully. It will be reviewed by administrators.",
      });
    } catch (error: any) {
      console.error("Error submitting bug report:", error);
      res.status(500).json({
        error: "Failed to submit bug report",
        message: error.message,
      });
    }
  }
);

// GET all bug reports (for admin)
router.get(
  "/",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Check if user is admin (you'll need to implement this check)
      // For now, we'll check in admin routes
      const status = req.query.status as string | undefined;
      const priority = req.query.priority as string | undefined;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;

      const query: any = {};
      if (status) {
        query.status = status;
      }
      if (priority) {
        query.priority = priority;
      }

      const skip = (page - 1) * limit;

      const [bugReports, total] = await Promise.all([
        BugReport.find(query)
          .populate("submittedBy", "username email avatar")
          .populate("reviewedBy", "username email")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        BugReport.countDocuments(query),
      ]);

      res.json({
        bugReports,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (error: any) {
      console.error("Error fetching bug reports:", error);
      res.status(500).json({
        error: "Failed to fetch bug reports",
        message: error.message,
      });
    }
  }
);

// GET single bug report
router.get(
  "/:id",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const bugReport = await BugReport.findById(req.params.id)
        .populate("submittedBy", "username email avatar")
        .populate("reviewedBy", "username email")
        .lean();

      if (!bugReport) {
        return res.status(404).json({ error: "Bug report not found" });
      }

      res.json(bugReport);
    } catch (error: any) {
      console.error("Error fetching bug report:", error);
      res.status(500).json({
        error: "Failed to fetch bug report",
        message: error.message,
      });
    }
  }
);

export default router;
