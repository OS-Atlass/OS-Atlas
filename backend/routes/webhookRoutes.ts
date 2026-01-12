import express, { Request, Response } from "express";
import crypto from "crypto";
import mongoose from "mongoose";
import User from "../models/User.js";
import Organization from "../models/Organization.js";
import {
  createPRMergedNotification,
  createPRClosedNotification,
  createIssueAssignedNotification,
} from "../utils/notificationService.js";
import {
  findUserByGitHubInfo,
  findOrganizationByRepository,
  isProgramOrganizationRepo,
  validateWebhookPayload,
  getOrganizationDisplayName,
  logWebhookEvent,
  shouldUserReceiveNotification,
  type GitHubRepository,
  type GitHubPullRequest,
  type GitHubIssue,
} from "../utils/githubWebhookService.js";
import { handleRazorpayWebhook } from "../controllers/webhookController";

const router = express.Router();

// Middleware to verify GitHub webhook signature
const verifyGitHubSignature = (req: Request, res: Response, next: express.NextFunction) => {
  const signature = req.headers["x-hub-signature-256"] as string;
  const payload = JSON.stringify(req.body);
  const secret = process.env.GITHUB_WEBHOOK_SECRET;

  if (!secret) {
    console.error("❌ GITHUB_WEBHOOK_SECRET not configured");
    return res.status(500).json({ error: "Webhook secret not configured" });
  }

  if (!signature) {
    console.error("❌ No signature provided in webhook");
    return res.status(401).json({ error: "No signature provided" });
  }

  const expectedSignature = `sha256=${crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex")}`;

  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
    console.error("❌ Invalid webhook signature");
    return res.status(401).json({ error: "Invalid signature" });
  }

  next();
};

// Middleware to validate webhook payload
const validatePayload = (eventType: string) => {
  return (req: Request, res: Response, next: express.NextFunction) => {
    if (!validateWebhookPayload(req.body, eventType)) {
      console.error(`❌ Invalid ${eventType} webhook payload`);
      return res.status(400).json({ error: "Invalid payload structure" });
    }
    next();
  };
};

// Helper function to process pull request webhooks
async function processPullRequestWebhook(payload: any, res: Response) {
  try {
    const {
      action,
      pull_request,
      repository,
    }: {
      action: string;
      pull_request: GitHubPullRequest;
      repository: GitHubRepository;
    } = payload;

    // Log the webhook event
    logWebhookEvent("pull_request", action, repository, {
      prNumber: pull_request.number,
      prAuthor: pull_request.user.login,
      merged: pull_request.merged,
    });

    // Check if this is a program organization repository
    const isProgramRepo = await isProgramOrganizationRepo(repository);
    if (!isProgramRepo) {
      console.log(`⚠️ Repository ${repository.full_name} is not a program organization, skipping`);
      return res.status(200).json({ message: "Not a program organization repository" });
    }

    const prAuthor = pull_request.user;
    const repoUrl = repository.html_url;
    const prUrl = pull_request.html_url;
    const prNumber = pull_request.number;

    // Find the user who created the PR
    const user = await findUserByGitHubInfo(prAuthor.login, prAuthor.id);
    if (!user) {
      console.log(`⚠️ User not found for GitHub username: ${prAuthor.login}`);
      return res.status(200).json({ message: "User not found, skipping notification" });
    }

    // Check if user should receive notifications
    const shouldNotify = await shouldUserReceiveNotification(user, repository, "pull_request");
    if (!shouldNotify) {
      console.log(`⚠️ User ${user.username} should not receive notifications for this repository`);
      return res.status(200).json({ message: "User notification preferences exclude this event" });
    }

    // Find the organization
    const organization = await findOrganizationByRepository(repository);
    const orgName = await getOrganizationDisplayName(repository);
    const orgId = organization?._id;

    // Handle different PR actions
    switch (action) {
      case "closed":
        if (pull_request.merged) {
          // PR was merged
          await createPRMergedNotification(user._id, orgName, prNumber, prUrl, repoUrl, orgId);
          console.log(`✅ Created PR merged notification for ${user.username}`);
        } else {
          // PR was closed without merging
          await createPRClosedNotification(user._id, orgName, prNumber, prUrl, repoUrl, orgId);
          console.log(`✅ Created PR closed notification for ${user.username}`);
        }
        break;

      case "opened":
        console.log(`📝 PR opened by ${user.username}, no notification needed`);
        break;

      case "synchronize":
      case "edited":
      case "ready_for_review":
        console.log(`📝 PR ${action} by ${user.username}, no notification needed`);
        break;

      default:
        console.log(`ℹ️ Unhandled PR action: ${action}`);
    }

    return res.status(200).json({ message: "Webhook processed successfully" });
  } catch (error) {
    console.error("❌ Error processing GitHub PR webhook:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}

// Helper function to process issue webhooks
async function processIssueWebhook(payload: any, res: Response) {
  try {
    const {
      action,
      issue,
      repository,
      assignee,
    }: {
      action: string;
      issue: GitHubIssue;
      repository: GitHubRepository;
      assignee?: any;
    } = payload;

    // Log the webhook event
    logWebhookEvent("issues", action, repository, {
      issueNumber: issue.number,
      issueAuthor: issue.user.login,
      assignee: assignee?.login,
    });

    // Check if this is a program organization repository
    const isProgramRepo = await isProgramOrganizationRepo(repository);
    if (!isProgramRepo) {
      console.log(`⚠️ Repository ${repository.full_name} is not a program organization, skipping`);
      return res.status(200).json({ message: "Not a program organization repository" });
    }

    const repoUrl = repository.html_url;
    const issueUrl = issue.html_url;
    const issueNumber = issue.number;

    // Find the organization
    const organization = await findOrganizationByRepository(repository);
    const orgName = await getOrganizationDisplayName(repository);
    const orgId = organization?._id;

    // Handle different issue actions
    switch (action) {
      case "assigned":
        if (assignee) {
          // Find the assigned user
          const user = await findUserByGitHubInfo(assignee.login, assignee.id);
          if (user) {
            // Check if user should receive notifications
            const shouldNotify = await shouldUserReceiveNotification(user, repository, "issues");
            if (shouldNotify) {
              await createIssueAssignedNotification(
                user._id,
                orgName,
                issueNumber,
                issueUrl,
                repoUrl,
                orgId
              );
              console.log(`✅ Created issue assigned notification for ${user.username}`);
            } else {
              console.log(
                `⚠️ User ${user.username} should not receive notifications for this repository`
              );
            }
          } else {
            console.log(`⚠️ Assigned user not found for GitHub username: ${assignee.login}`);
          }
        }
        break;

      case "opened":
      case "closed":
      case "reopened":
      case "edited":
      case "labeled":
      case "unlabeled":
        console.log(`📝 Issue ${action}, no notification needed`);
        break;

      default:
        console.log(`ℹ️ Unhandled issue action: ${action}`);
    }

    return res.status(200).json({ message: "Webhook processed successfully" });
  } catch (error) {
    console.error("❌ Error processing GitHub issue webhook:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}

// GitHub webhook endpoint for pull request events
router.post(
  "/github/pullrequest",
  verifyGitHubSignature,
  validatePayload("pull_request"),
  async (req: Request, res: Response) => {
    try {
      const {
        action,
        pull_request,
        repository,
      }: {
        action: string;
        pull_request: GitHubPullRequest;
        repository: GitHubRepository;
      } = req.body;

      // Log the webhook event
      logWebhookEvent("pull_request", action, repository, {
        prNumber: pull_request.number,
        prAuthor: pull_request.user.login,
        merged: pull_request.merged,
      });

      // Check if this is a program organization repository
      const isProgramRepo = await isProgramOrganizationRepo(repository);
      if (!isProgramRepo) {
        console.log(
          `⚠️ Repository ${repository.full_name} is not a program organization, skipping`
        );
        return res.status(200).json({ message: "Not a program organization repository" });
      }

      const prAuthor = pull_request.user;
      const repoUrl = repository.html_url;
      const prUrl = pull_request.html_url;
      const prNumber = pull_request.number;

      // Find the user who created the PR
      const user = await findUserByGitHubInfo(prAuthor.login, prAuthor.id);
      if (!user) {
        console.log(`⚠️ User not found for GitHub username: ${prAuthor.login}`);
        return res.status(200).json({ message: "User not found, skipping notification" });
      }

      // Check if user should receive notifications
      const shouldNotify = await shouldUserReceiveNotification(user, repository, "pull_request");
      if (!shouldNotify) {
        console.log(
          `⚠️ User ${user.username} should not receive notifications for this repository`
        );
        return res
          .status(200)
          .json({ message: "User notification preferences exclude this event" });
      }

      // Find the organization
      const organization = await findOrganizationByRepository(repository);
      const orgName = await getOrganizationDisplayName(repository);
      const orgId = organization?._id;

      // Handle different PR actions
      switch (action) {
        case "closed":
          if (pull_request.merged) {
            // PR was merged
            await createPRMergedNotification(user._id, orgName, prNumber, prUrl, repoUrl, orgId);
            console.log(`✅ Created PR merged notification for ${user.username}`);
          } else {
            // PR was closed without merging
            await createPRClosedNotification(user._id, orgName, prNumber, prUrl, repoUrl, orgId);
            console.log(`✅ Created PR closed notification for ${user.username}`);
          }
          break;

        case "opened":
          console.log(`📝 PR opened by ${user.username}, no notification needed`);
          break;

        case "synchronize":
        case "edited":
        case "ready_for_review":
          console.log(`📝 PR ${action} by ${user.username}, no notification needed`);
          break;

        default:
          console.log(`ℹ️ Unhandled PR action: ${action}`);
      }

      res.status(200).json({ message: "Webhook processed successfully" });
    } catch (error) {
      console.error("❌ Error processing GitHub PR webhook:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// GitHub webhook endpoint for issue events
router.post(
  "/github/issues",
  verifyGitHubSignature,
  validatePayload("issues"),
  async (req: Request, res: Response) => {
    try {
      const {
        action,
        issue,
        repository,
        assignee,
      }: {
        action: string;
        issue: GitHubIssue;
        repository: GitHubRepository;
        assignee?: any;
      } = req.body;

      // Log the webhook event
      logWebhookEvent("issues", action, repository, {
        issueNumber: issue.number,
        issueAuthor: issue.user.login,
        assignee: assignee?.login,
      });

      // Check if this is a program organization repository
      const isProgramRepo = await isProgramOrganizationRepo(repository);
      if (!isProgramRepo) {
        console.log(
          `⚠️ Repository ${repository.full_name} is not a program organization, skipping`
        );
        return res.status(200).json({ message: "Not a program organization repository" });
      }

      const repoUrl = repository.html_url;
      const issueUrl = issue.html_url;
      const issueNumber = issue.number;

      // Find the organization
      const organization = await findOrganizationByRepository(repository);
      const orgName = await getOrganizationDisplayName(repository);
      const orgId = organization?._id;

      // Handle different issue actions
      switch (action) {
        case "assigned":
          if (assignee) {
            // Find the assigned user
            const user = await findUserByGitHubInfo(assignee.login, assignee.id);
            if (user) {
              // Check if user should receive notifications
              const shouldNotify = await shouldUserReceiveNotification(user, repository, "issues");
              if (shouldNotify) {
                await createIssueAssignedNotification(
                  user._id,
                  orgName,
                  issueNumber,
                  issueUrl,
                  repoUrl,
                  orgId
                );
                console.log(`✅ Created issue assigned notification for ${user.username}`);
              } else {
                console.log(
                  `⚠️ User ${user.username} should not receive notifications for this repository`
                );
              }
            } else {
              console.log(`⚠️ Assigned user not found for GitHub username: ${assignee.login}`);
            }
          }
          break;

        case "opened":
        case "closed":
        case "reopened":
        case "edited":
        case "labeled":
        case "unlabeled":
          console.log(`📝 Issue ${action}, no notification needed`);
          break;

        default:
          console.log(`ℹ️ Unhandled issue action: ${action}`);
      }

      res.status(200).json({ message: "Webhook processed successfully" });
    } catch (error) {
      console.error("❌ Error processing GitHub issue webhook:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Razorpay Webhook Endpoint
router.post("/razorpay", handleRazorpayWebhook);

// Generic GitHub webhook endpoint (handles multiple event types)
router.post("/github", verifyGitHubSignature, async (req: Request, res: Response) => {
  try {
    const eventType = req.headers["x-github-event"] as string;

    console.log(`🔔 GitHub webhook event: ${eventType}`);

    switch (eventType) {
      case "pull_request":
        // Handle PR events directly
        const { action: prAction, pull_request, repository: prRepo } = req.body;

        if (!validateWebhookPayload(req.body, "pull_request")) {
          return res.status(400).json({ error: "Invalid pull_request payload structure" });
        }

        // Process PR webhook inline
        return await processPullRequestWebhook(req.body, res);

      case "issues":
        // Handle issue events directly
        const { action: issueAction, issue, repository: issueRepo } = req.body;

        if (!validateWebhookPayload(req.body, "issues")) {
          return res.status(400).json({ error: "Invalid issues payload structure" });
        }

        // Process issue webhook inline
        return await processIssueWebhook(req.body, res);

      case "ping":
        console.log("🏓 GitHub webhook ping received");
        return res.status(200).json({ message: "Pong! Webhook is working." });

      default:
        console.log(`ℹ️ Unhandled GitHub event type: ${eventType}`);
        return res.status(200).json({ message: "Event type not handled" });
    }
  } catch (error) {
    console.error("❌ Error processing GitHub webhook:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Webhook health check endpoint
router.get("/health", (req: Request, res: Response) => {
  res.status(200).json({
    message: "Webhook service is healthy",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  });
});

// Test endpoint for webhook (development only)
if (process.env.NODE_ENV === "development") {
  router.post("/test/pr-merged", async (req: Request, res: Response) => {
    try {
      const { username, orgName, prNumber, prUrl } = req.body;

      const user = await User.findOne({ username });
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      await createPRMergedNotification(
        user._id,
        orgName || "Test Organization",
        prNumber || 123,
        prUrl || "https://github.com/test/repo/pull/123"
      );

      res.status(200).json({ message: "Test PR merged notification created" });
    } catch (error) {
      console.error("Error creating test notification:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  router.post("/test/issue-assigned", async (req: Request, res: Response) => {
    try {
      const { username, orgName, issueNumber, issueUrl } = req.body;

      const user = await User.findOne({ username });
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      await createIssueAssignedNotification(
        user._id,
        orgName || "Test Organization",
        issueNumber || 456,
        issueUrl || "https://github.com/test/repo/issues/456"
      );

      res.status(200).json({ message: "Test issue assigned notification created" });
    } catch (error) {
      console.error("Error creating test notification:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
}

export default router;
