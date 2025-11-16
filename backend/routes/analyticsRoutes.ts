import express, { Request, Response } from "express";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";
import User from "../models/User.js";
import axios from "axios";

const router = express.Router();

const GITHUB_API_BASE = "https://api.github.com";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN; // Optional: for better rate limits

interface GitHubPR {
  id: number;
  number: number;
  title: string;
  state: string;
  html_url: string;
  created_at: string;
  updated_at: string;
  merged_at: string | null;
  repository: {
    full_name: string;
    name: string;
    html_url: string;
  };
  user: {
    login: string;
    avatar_url: string;
  };
  head: {
    ref: string;
  };
  base: {
    ref: string;
  };
}

interface GitHubIssue {
  id: number;
  number: number;
  title: string;
  state: string;
  html_url: string;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
  repository: {
    full_name: string;
    name: string;
    html_url: string;
  };
  user: {
    login: string;
    avatar_url: string;
  };
  assignee: {
    login: string;
    avatar_url: string;
  } | null;
  assignees: Array<{
    login: string;
    avatar_url: string;
  }>;
  labels: Array<{
    name: string;
    color: string;
  }>;
}

// Helper function to make GitHub API requests
async function githubRequest(url: string, userAccessToken?: string): Promise<any> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
  };

  // Prioritize user's access token (for authenticated requests and better rate limits)
  if (userAccessToken) {
    headers.Authorization = `Bearer ${userAccessToken}`;
  } else if (GITHUB_TOKEN) {
    // Fallback to server token if user token not available
    headers.Authorization = `token ${GITHUB_TOKEN}`;
  }

  try {
    const response = await axios.get(url, { headers });
    return response.data;
  } catch (error: any) {
    if (error.response?.status === 404) {
      return null; // User or repo not found
    }
    if (error.response?.status === 403) {
      throw new Error("GitHub API rate limit exceeded. Please try again later.");
    }
    if (error.response?.status === 401) {
      throw new Error("GitHub authentication failed. Please reconnect your GitHub account.");
    }
    throw error;
  }
}

// Get user's pull requests
router.get("/prs", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?._id || req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const user = await User.findById(userId).select("+githubAccessToken");
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Get GitHub username from user model
    // If user has githubId, try to get username from GitHub API
    // Otherwise, use stored username (which should be GitHub username if they signed up with GitHub)
    let githubUsername = user.username;

    if (user.githubId) {
      const apiUsername = await getGitHubUsernameFromId(user.githubId);
      if (apiUsername) {
        githubUsername = apiUsername;
      } else {
        // If we can't get username from API, try using the stored username
        // But log a warning
        console.warn(
          `Could not fetch GitHub username for githubId: ${user.githubId}, using stored username: ${user.username}`
        );
      }
    } else {
      // User doesn't have githubId - they might not have connected GitHub
      // But we can still try with their username in case it's their GitHub username
      console.log(
        `User ${user._id} does not have githubId, trying with username: ${user.username}`
      );
    }

    if (!githubUsername || githubUsername.trim() === "") {
      return res.status(400).json({
        error: "GitHub username not found",
        message:
          "Please connect your GitHub account to view your PRs. If you signed up with email, please link your GitHub account.",
      });
    }

    // Use user's GitHub access token if available (decrypt it)
    const userAccessToken = user.decryptGitHubToken();

    if (!userAccessToken && !user.githubId) {
      return res.status(400).json({
        error: "GitHub account not connected",
        message:
          "Please connect your GitHub account to view your PRs. You can do this by logging in with GitHub.",
      });
    }

    // First, verify the username exists on GitHub (or get it from authenticated user endpoint)
    let verifiedUsername = githubUsername;
    if (userAccessToken) {
      // If we have access token, use /user endpoint to get authenticated user info
      try {
        const userInfo = await githubRequest(
          `${GITHUB_API_BASE}/user`,
          userAccessToken || undefined
        );
        if (userInfo && userInfo.login) {
          verifiedUsername = userInfo.login;
        }
      } catch (error) {
        console.warn("Could not fetch authenticated user info, using stored username");
      }
    } else {
      // Verify username exists
      const userCheckUrl = `${GITHUB_API_BASE}/users/${githubUsername}`;
      const userCheck = await githubRequest(userCheckUrl);
      if (!userCheck) {
        return res.status(404).json({
          error: "GitHub user not found",
          message: `GitHub username "${githubUsername}" not found. Please verify your GitHub username is correct, or connect your GitHub account if you signed up with email.`,
        });
      }
    }

    // Fetch all PRs created by the user
    // Use /search/issues endpoint (same URL for both authenticated and unauthenticated requests)
    const prsUrl = `${GITHUB_API_BASE}/search/issues?q=author:${verifiedUsername}+type:pr&sort=updated&order=desc&per_page=100`;
    let prsData;

    if (userAccessToken) {
      // Use authenticated token for better results and rate limits
      console.log(`Fetching PRs for authenticated user: ${verifiedUsername}`);
      prsData = await githubRequest(prsUrl, userAccessToken || undefined);
    } else {
      console.log(`Fetching PRs for user: ${verifiedUsername}`);
      prsData = await githubRequest(prsUrl);
    }

    if (!prsData) {
      console.warn(`No data returned from GitHub API for PRs query: ${prsUrl}`);
      return res.json({ prs: [], total: 0 });
    }

    if (!prsData.items) {
      console.log(`No PRs found for user: ${verifiedUsername}`);
      return res.json({ prs: [], total: 0 });
    }

    // Format PRs
    const prs = prsData.items.map((item: any) => {
      // Parse repository info from repository_url
      let repoFullName = "";
      let repoName = "";
      let repoUrl = "";

      if (item.repository_url) {
        // repository_url format: https://api.github.com/repos/owner/repo
        const match = item.repository_url.match(/\/repos\/([^\/]+)\/([^\/]+)/);
        if (match) {
          repoFullName = `${match[1]}/${match[2]}`;
          repoName = match[2];
          repoUrl = `https://github.com/${repoFullName}`;
        }
      }

      return {
        id: item.id,
        number: item.number,
        title: item.title,
        state: item.state,
        url: item.html_url,
        createdAt: item.created_at,
        updatedAt: item.updated_at,
        mergedAt: item.pull_request?.merged_at || null,
        repository: {
          fullName: repoFullName,
          name: repoName,
          url: repoUrl,
        },
        author: {
          login: item.user?.login || verifiedUsername,
          avatarUrl: item.user?.avatar_url || "",
        },
      };
    });

    res.json({
      prs,
      total: prsData.total_count || prs.length,
    });
  } catch (error: any) {
    console.error("Error fetching PRs:", error);
    const errorMessage = error.message || "An error occurred while fetching your PRs";

    // Provide more specific error messages
    if (errorMessage.includes("rate limit")) {
      return res.status(429).json({
        error: "GitHub API rate limit exceeded",
        message: "Please try again in a few minutes. GitHub API rate limits have been exceeded.",
      });
    }

    if (errorMessage.includes("404") || errorMessage.includes("not found")) {
      return res.status(404).json({
        error: "GitHub user not found",
        message: `Could not find GitHub user: ${errorMessage}. Please verify your GitHub username is correct.`,
      });
    }

    res.status(500).json({
      error: "Failed to fetch pull requests",
      message: errorMessage,
    });
  }
});

// Get user's opened issues
router.get("/issues/opened", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?._id || req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const user = await User.findById(userId).select("+githubAccessToken");
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Get GitHub username from user model
    let githubUsername = user.username;

    if (user.githubId) {
      const apiUsername = await getGitHubUsernameFromId(user.githubId);
      if (apiUsername) {
        githubUsername = apiUsername;
      }
    }

    if (!githubUsername || githubUsername.trim() === "") {
      return res.status(400).json({
        error: "GitHub username not found",
        message:
          "Please connect your GitHub account to view your issues. If you signed up with email, please link your GitHub account.",
      });
    }

    // Use user's GitHub access token if available (decrypt it)
    const userAccessToken = user.decryptGitHubToken();

    if (!userAccessToken && !user.githubId) {
      return res.status(400).json({
        error: "GitHub account not connected",
        message:
          "Please connect your GitHub account to view your issues. You can do this by logging in with GitHub.",
      });
    }

    // Get verified username if we have access token
    let verifiedUsername = githubUsername;
    if (userAccessToken) {
      try {
        const userInfo = await githubRequest(`${GITHUB_API_BASE}/user`, userAccessToken);
        if (userInfo && userInfo.login) {
          verifiedUsername = userInfo.login;
        }
      } catch (error) {
        console.warn("Could not fetch authenticated user info, using stored username");
      }
    }

    // Fetch all issues opened by the user
    const issuesUrl = `${GITHUB_API_BASE}/search/issues?q=author:${verifiedUsername}+type:issue&sort=updated&order=desc&per_page=100`;
    console.log(`Fetching opened issues for user: ${verifiedUsername}`);
    const issuesData = await githubRequest(issuesUrl, userAccessToken || undefined);

    if (!issuesData || !issuesData.items) {
      return res.json({ issues: [], total: 0 });
    }

    // Format issues
    const issues = issuesData.items.map((item: any) => {
      // Parse repository info from repository_url
      let repoFullName = "";
      let repoName = "";
      let repoUrl = "";

      if (item.repository_url) {
        const match = item.repository_url.match(/\/repos\/([^\/]+)\/([^\/]+)/);
        if (match) {
          repoFullName = `${match[1]}/${match[2]}`;
          repoName = match[2];
          repoUrl = `https://github.com/${repoFullName}`;
        }
      }

      return {
        id: item.id,
        number: item.number,
        title: item.title,
        state: item.state,
        url: item.html_url,
        createdAt: item.created_at,
        updatedAt: item.updated_at,
        closedAt: item.closed_at || null,
        repository: {
          fullName: repoFullName,
          name: repoName,
          url: repoUrl,
        },
        author: {
          login: item.user?.login || verifiedUsername,
          avatarUrl: item.user?.avatar_url || "",
        },
        labels:
          item.labels?.map((label: any) => ({
            name: label.name,
            color: label.color,
          })) || [],
      };
    });

    res.json({
      issues,
      total: issuesData.total_count || issues.length,
    });
  } catch (error: any) {
    console.error("Error fetching opened issues:", error);
    res.status(500).json({
      error: "Failed to fetch opened issues",
      message: error.message || "An error occurred while fetching your issues",
    });
  }
});

// Get user's assigned issues
router.get("/issues/assigned", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?._id || req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const user = await User.findById(userId).select("+githubAccessToken");
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Get GitHub username from user model
    let githubUsername = user.username;

    if (user.githubId) {
      const apiUsername = await getGitHubUsernameFromId(user.githubId);
      if (apiUsername) {
        githubUsername = apiUsername;
      }
    }

    if (!githubUsername || githubUsername.trim() === "") {
      return res.status(400).json({
        error: "GitHub username not found",
        message:
          "Please connect your GitHub account to view your assigned issues. If you signed up with email, please link your GitHub account.",
      });
    }

    // Use user's GitHub access token if available (decrypt it)
    const userAccessToken = user.decryptGitHubToken();

    if (!userAccessToken && !user.githubId) {
      return res.status(400).json({
        error: "GitHub account not connected",
        message:
          "Please connect your GitHub account to view your assigned issues. You can do this by logging in with GitHub.",
      });
    }

    // Get verified username if we have access token
    let verifiedUsername = githubUsername;
    if (userAccessToken) {
      try {
        const userInfo = await githubRequest(`${GITHUB_API_BASE}/user`, userAccessToken);
        if (userInfo && userInfo.login) {
          verifiedUsername = userInfo.login;
        }
      } catch (error) {
        console.warn("Could not fetch authenticated user info, using stored username");
      }
    }

    // Fetch all issues assigned to the user
    const issuesUrl = `${GITHUB_API_BASE}/search/issues?q=assignee:${verifiedUsername}+type:issue&sort=updated&order=desc&per_page=100`;
    console.log(`Fetching assigned issues for user: ${verifiedUsername}`);
    const issuesData = await githubRequest(issuesUrl, userAccessToken || undefined);

    if (!issuesData || !issuesData.items) {
      return res.json({ issues: [], total: 0 });
    }

    // Format issues
    const issues = issuesData.items.map((item: any) => {
      // Parse repository info from repository_url
      let repoFullName = "";
      let repoName = "";
      let repoUrl = "";

      if (item.repository_url) {
        const match = item.repository_url.match(/\/repos\/([^\/]+)\/([^\/]+)/);
        if (match) {
          repoFullName = `${match[1]}/${match[2]}`;
          repoName = match[2];
          repoUrl = `https://github.com/${repoFullName}`;
        }
      }

      return {
        id: item.id,
        number: item.number,
        title: item.title,
        state: item.state,
        url: item.html_url,
        createdAt: item.created_at,
        updatedAt: item.updated_at,
        closedAt: item.closed_at || null,
        repository: {
          fullName: repoFullName,
          name: repoName,
          url: repoUrl,
        },
        author: {
          login: item.user?.login || "",
          avatarUrl: item.user?.avatar_url || "",
        },
        assignees:
          item.assignees?.map((assignee: any) => ({
            login: assignee.login,
            avatarUrl: assignee.avatar_url,
          })) || [],
        labels:
          item.labels?.map((label: any) => ({
            name: label.name,
            color: label.color,
          })) || [],
      };
    });

    res.json({
      issues,
      total: issuesData.total_count || issues.length,
    });
  } catch (error: any) {
    console.error("Error fetching assigned issues:", error);
    res.status(500).json({
      error: "Failed to fetch assigned issues",
      message: error.message || "An error occurred while fetching your assigned issues",
    });
  }
});

// Helper function to get GitHub username from GitHub ID
// Note: GitHub REST API doesn't have a direct endpoint to get username from ID
// We'll try to use the stored username, which should be the GitHub username if user signed up with GitHub
async function getGitHubUsernameFromId(githubId: string): Promise<string | null> {
  // Since GitHub REST API doesn't support getting username by ID directly,
  // and we store the username when user signs up with GitHub OAuth,
  // we'll return null here and let the calling code use the stored username
  // This function is kept for potential future use with GraphQL API
  return null;
}

export default router;
