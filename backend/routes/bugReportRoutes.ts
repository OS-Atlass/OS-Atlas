import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import mongoose from "mongoose";
import BugReport from "../models/BugReport.js";
import User from "../models/User.js";
import Admin from "../models/Admin.js";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";
import { adminMiddleware, AdminRequest } from "../middleware/adminMiddleware.js";
import githubIssueService from "../utils/githubIssueService.js";

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), "uploads", "bug-reports");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, `bug-report-${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 5, // Maximum 5 files
  },
  fileFilter: (req, file, cb) => {
    // Allow images and text files
    const allowedTypes = /jpeg|jpg|png|gif|webp|txt|log/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error("Only image files and text files are allowed"));
    }
  },
});

/**
 * @route POST /api/bug-reports
 * @desc Submit a new bug report
 * @access Private (User)
 */
router.post("/", authMiddleware, upload.array("attachments", 5), async (req: AuthRequest, res) => {
  try {
    const {
      title,
      description,
      stepsToReproduce,
      expectedBehavior,
      actualBehavior,
      browserInfo,
      osInfo,
      priority = "medium",
      category,
    } = req.body;

    // Validation
    if (!title || !description || !category) {
      return res.status(400).json({
        success: false,
        message: "Title, description, and category are required",
      });
    }

    // Get file paths for attachments
    const attachments = req.files
      ? (req.files as Express.Multer.File[]).map((file) => file.path)
      : [];

    // Create bug report
    const bugReport = new BugReport({
      title: title.trim(),
      description: description.trim(),
      stepsToReproduce: stepsToReproduce?.trim(),
      expectedBehavior: expectedBehavior?.trim(),
      actualBehavior: actualBehavior?.trim(),
      browserInfo: browserInfo?.trim(),
      osInfo: osInfo?.trim(),
      priority,
      category,
      userId: req.user?.id || req.user?._id,
      attachments,
    });

    await bugReport.save();

    // Populate user info for response
    await bugReport.populate("userId", "username email avatar");

    res.status(201).json({
      success: true,
      message: "Bug report submitted successfully",
      data: bugReport,
    });
  } catch (error) {
    console.error("Error creating bug report:", error);
    res.status(500).json({
      success: false,
      message: "Failed to submit bug report",
    });
  }
});

/**
 * @route GET /api/bug-reports/user
 * @desc Get user's own bug reports (users cannot see their reports - this is for future use)
 * @access Private (User)
 */
router.get("/user", authMiddleware, async (req: AuthRequest, res) => {
  try {
    // As per requirement, users cannot see their bug reports
    // This endpoint returns empty array but can be enabled in future
    res.json({
      success: true,
      message: "Bug reports are not visible to users",
      data: [],
    });
  } catch (error) {
    console.error("Error fetching user bug reports:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch bug reports",
    });
  }
});

/**
 * @route GET /api/bug-reports/admin
 * @desc Get all bug reports for admin management
 * @access Private (Admin)
 */
router.get("/admin", adminMiddleware, async (req: AdminRequest, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      priority,
      category,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = req.query;

    // Build filter
    const filter: any = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;

    // Build sort
    const sort: any = {};
    sort[sortBy as string] = sortOrder === "desc" ? -1 : 1;

    const skip = (Number(page) - 1) * Number(limit);

    const [bugReports, total] = await Promise.all([
      BugReport.find(filter)
        .populate("userId", "username email avatar")
        .populate("adminId", "username email")
        .sort(sort)
        .skip(skip)
        .limit(Number(limit)),
      BugReport.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        bugReports,
        pagination: {
          current: Number(page),
          pages: Math.ceil(total / Number(limit)),
          total,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching bug reports for admin:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch bug reports",
    });
  }
});

/**
 * @route GET /api/bug-reports/admin/:id
 * @desc Get a specific bug report by ID
 * @access Private (Admin)
 */
router.get("/admin/:id", adminMiddleware, async (req: AdminRequest, res) => {
  try {
    const bugReport = await BugReport.findById(req.params.id)
      .populate("userId", "username email avatar fullName")
      .populate("adminId", "username email");

    if (!bugReport) {
      return res.status(404).json({
        success: false,
        message: "Bug report not found",
      });
    }

    res.json({
      success: true,
      data: bugReport,
    });
  } catch (error) {
    console.error("Error fetching bug report:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch bug report",
    });
  }
});

/**
 * @route PUT /api/bug-reports/admin/:id/approve
 * @desc Approve a bug report and create GitHub issue
 * @access Private (Admin)
 */
router.put("/admin/:id/approve", adminMiddleware, async (req: AdminRequest, res) => {
  try {
    const { adminNotes } = req.body;

    const bugReport = await BugReport.findById(req.params.id).populate("userId", "username email");

    if (!bugReport) {
      return res.status(404).json({
        success: false,
        message: "Bug report not found",
      });
    }

    if (bugReport.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Bug report is not in pending status",
      });
    }

    try {
      // Create GitHub issue
      const issueBody = githubIssueService.formatBugReportBody({
        description: bugReport.description,
        stepsToReproduce: bugReport.stepsToReproduce,
        expectedBehavior: bugReport.expectedBehavior,
        actualBehavior: bugReport.actualBehavior,
        browserInfo: bugReport.browserInfo,
        osInfo: bugReport.osInfo,
        priority: bugReport.priority,
        category: bugReport.category,
        userInfo: {
          username: (bugReport.userId as any).username,
          email: (bugReport.userId as any).email,
        },
      });

      const githubIssue = await githubIssueService.createBugReportIssue({
        title: `[Bug] ${bugReport.title}`,
        body: issueBody,
        labels: [bugReport.priority, bugReport.category],
      });

      // Update bug report
      bugReport.status = "approved";
      if (req.admin?.id) {
        bugReport.adminId = new mongoose.Types.ObjectId(req.admin.id);
      }
      bugReport.adminNotes = adminNotes;
      bugReport.githubIssueNumber = githubIssue.number;
      bugReport.githubIssueUrl = githubIssue.html_url;
      bugReport.approvedAt = new Date();

      await bugReport.save();

      res.json({
        success: true,
        message: "Bug report approved and GitHub issue created",
        data: {
          bugReport,
          githubIssue,
        },
      });
    } catch (githubError) {
      console.error("Error creating GitHub issue:", githubError);

      // Still approve the bug report even if GitHub issue creation fails
      bugReport.status = "approved";
      if (req.admin?.id) {
        bugReport.adminId = new mongoose.Types.ObjectId(req.admin.id);
      }
      bugReport.adminNotes = adminNotes;
      bugReport.approvedAt = new Date();
      await bugReport.save();

      res.json({
        success: true,
        message: "Bug report approved (GitHub issue creation failed)",
        data: { bugReport },
        warning: "GitHub issue could not be created",
      });
    }
  } catch (error) {
    console.error("Error approving bug report:", error);
    res.status(500).json({
      success: false,
      message: "Failed to approve bug report",
    });
  }
});

/**
 * @route PUT /api/bug-reports/admin/:id/reject
 * @desc Reject a bug report
 * @access Private (Admin)
 */
router.put("/admin/:id/reject", adminMiddleware, async (req: AdminRequest, res) => {
  try {
    const { adminNotes } = req.body;

    const bugReport = await BugReport.findById(req.params.id);

    if (!bugReport) {
      return res.status(404).json({
        success: false,
        message: "Bug report not found",
      });
    }

    if (bugReport.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Bug report is not in pending status",
      });
    }

    bugReport.status = "rejected";
    if (req.admin?.id) {
      bugReport.adminId = new mongoose.Types.ObjectId(req.admin.id);
    }
    bugReport.adminNotes = adminNotes || "Bug report rejected by admin";

    await bugReport.save();

    res.json({
      success: true,
      message: "Bug report rejected",
      data: bugReport,
    });
  } catch (error) {
    console.error("Error rejecting bug report:", error);
    res.status(500).json({
      success: false,
      message: "Failed to reject bug report",
    });
  }
});

/**
 * @route PUT /api/bug-reports/admin/:id/resolve
 * @desc Mark a bug report as resolved
 * @access Private (Admin)
 */
router.put("/admin/:id/resolve", adminMiddleware, async (req: AdminRequest, res) => {
  try {
    const { adminNotes } = req.body;

    const bugReport = await BugReport.findById(req.params.id);

    if (!bugReport) {
      return res.status(404).json({
        success: false,
        message: "Bug report not found",
      });
    }

    if (!["approved", "in_progress"].includes(bugReport.status)) {
      return res.status(400).json({
        success: false,
        message: "Bug report must be approved or in progress to resolve",
      });
    }

    bugReport.status = "resolved";
    if (req.admin?.id) {
      bugReport.adminId = new mongoose.Types.ObjectId(req.admin.id);
    }
    bugReport.adminNotes = adminNotes;
    bugReport.resolvedAt = new Date();

    await bugReport.save();

    // Add comment to GitHub issue if exists
    if (bugReport.githubIssueNumber) {
      try {
        await githubIssueService.addComment(
          bugReport.githubIssueNumber,
          `**Bug resolved by admin**\n\n${adminNotes || "Issue has been resolved."}`
        );
      } catch (githubError) {
        console.error("Error adding comment to GitHub issue:", githubError);
      }
    }

    res.json({
      success: true,
      message: "Bug report marked as resolved",
      data: bugReport,
    });
  } catch (error) {
    console.error("Error resolving bug report:", error);
    res.status(500).json({
      success: false,
      message: "Failed to resolve bug report",
    });
  }
});

/**
 * @route PUT /api/bug-reports/admin/:id/close
 * @desc Close a bug report and GitHub issue
 * @access Private (Admin)
 */
router.put("/admin/:id/close", adminMiddleware, async (req: AdminRequest, res) => {
  try {
    const { adminNotes } = req.body;

    const bugReport = await BugReport.findById(req.params.id);

    if (!bugReport) {
      return res.status(404).json({
        success: false,
        message: "Bug report not found",
      });
    }

    if (bugReport.status === "closed") {
      return res.status(400).json({
        success: false,
        message: "Bug report is already closed",
      });
    }

    bugReport.status = "closed";
    if (req.admin?.id) {
      bugReport.adminId = new mongoose.Types.ObjectId(req.admin.id);
    }
    bugReport.adminNotes = adminNotes;
    bugReport.closedAt = new Date();

    await bugReport.save();

    // Close GitHub issue if exists
    if (bugReport.githubIssueNumber) {
      try {
        await githubIssueService.closeIssue(bugReport.githubIssueNumber, adminNotes);
      } catch (githubError) {
        console.error("Error closing GitHub issue:", githubError);
      }
    }

    res.json({
      success: true,
      message: "Bug report closed",
      data: bugReport,
    });
  } catch (error) {
    console.error("Error closing bug report:", error);
    res.status(500).json({
      success: false,
      message: "Failed to close bug report",
    });
  }
});

/**
 * @route PUT /api/bug-reports/admin/:id/status
 * @desc Update bug report status
 * @access Private (Admin)
 */
router.put("/admin/:id/status", adminMiddleware, async (req: AdminRequest, res) => {
  try {
    const { status, adminNotes } = req.body;

    if (
      !["pending", "approved", "in_progress", "resolved", "closed", "rejected"].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid status",
      });
    }

    const bugReport = await BugReport.findById(req.params.id);

    if (!bugReport) {
      return res.status(404).json({
        success: false,
        message: "Bug report not found",
      });
    }

    const oldStatus = bugReport.status;
    bugReport.status = status;
    if (req.admin?.id) {
      bugReport.adminId = new mongoose.Types.ObjectId(req.admin.id);
    }

    if (adminNotes) {
      bugReport.adminNotes = adminNotes;
    }

    // Set timestamps based on status
    if (status === "approved" && oldStatus !== "approved") {
      bugReport.approvedAt = new Date();
    } else if (status === "resolved" && oldStatus !== "resolved") {
      bugReport.resolvedAt = new Date();
    } else if (status === "closed" && oldStatus !== "closed") {
      bugReport.closedAt = new Date();
    }

    await bugReport.save();

    res.json({
      success: true,
      message: "Bug report status updated",
      data: bugReport,
    });
  } catch (error) {
    console.error("Error updating bug report status:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update bug report status",
    });
  }
});

/**
 * @route DELETE /api/bug-reports/admin/:id
 * @desc Delete a bug report
 * @access Private (Admin)
 */
router.delete("/admin/:id", adminMiddleware, async (req: AdminRequest, res) => {
  try {
    const bugReport = await BugReport.findById(req.params.id);

    if (!bugReport) {
      return res.status(404).json({
        success: false,
        message: "Bug report not found",
      });
    }

    // Delete associated files if any
    if (bugReport.attachments && bugReport.attachments.length > 0) {
      bugReport.attachments.forEach((filePath) => {
        try {
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        } catch (error) {
          console.error("Error deleting attachment:", error);
        }
      });
    }

    await BugReport.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Bug report deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting bug report:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete bug report",
    });
  }
});

/**
 * @route GET /api/bug-reports/stats
 * @desc Get bug report statistics
 * @access Private (Admin)
 */
router.get("/stats", adminMiddleware, async (req: AdminRequest, res) => {
  try {
    const stats = await BugReport.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const priorityStats = await BugReport.aggregate([
      {
        $group: {
          _id: "$priority",
          count: { $sum: 1 },
        },
      },
    ]);

    const categoryStats = await BugReport.aggregate([
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 },
        },
      },
    ]);

    const total = await BugReport.countDocuments();

    res.json({
      success: true,
      data: {
        total,
        byStatus: stats,
        byPriority: priorityStats,
        byCategory: categoryStats,
      },
    });
  } catch (error) {
    console.error("Error fetching bug report stats:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch bug report statistics",
    });
  }
});

export default router;
