import express, { Request, Response } from "express";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";
import User from "../models/User.js";
import Organization from "../models/Organization.js";
import axios from "axios";

const router = express.Router();

// Health check route for analytics
router.get("/health", (req: Request, res: Response) => {
  res.json({ status: "ok", service: "analytics" });
});

const GITHUB_API_BASE = "https://api.github.com";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN; // Optional: for better rate limits

// Cache for GitHub API responses
// Shorter TTL for user-specific data (30 seconds) to enable real-time updates
// Longer TTL for public data (5 minutes) to reduce API calls
const githubCache = new Map<string, { data: any; expires: number }>();
const GITHUB_CACHE_TTL_PUBLIC = 5 * 60 * 1000; // 5 minutes for public data
const GITHUB_CACHE_TTL_USER = 30 * 1000; // 30 seconds for user-specific data

function getCachedGitHub<T>(key: string): T | null {
  const cached = githubCache.get(key);
  if (cached && cached.expires > Date.now()) {
    return cached.data as T;
  }
  githubCache.delete(key);
  return null;
}

function setCachedGitHub(key: string, data: any, isUserSpecific: boolean = false): void {
  const ttl = isUserSpecific ? GITHUB_CACHE_TTL_USER : GITHUB_CACHE_TTL_PUBLIC;
  githubCache.set(key, { data, expires: Date.now() + ttl });
}

// Clean up expired cache entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of githubCache.entries()) {
    if (value.expires <= now) {
      githubCache.delete(key);
    }
  }
}, 60 * 1000); // Clean up every minute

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

// Helper function to refresh GitHub token
async function refreshGitHubToken(user: any): Promise<string | null> {
  try {
    // Decrypt refresh token
    const refreshToken = user.decryptGitHubRefreshToken
      ? user.decryptGitHubRefreshToken()
      : user.githubRefreshToken;

    if (!refreshToken) {
      console.log(`No refresh token available for user ${user._id}`);
      return null;
    }

    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      console.error("GitHub client ID or secret not configured");
      return null;
    }

    console.log(`Attempting to refresh GitHub token for user ${user._id}`);

    const response = await axios.post(
      "https://github.com/login/oauth/access_token",
      {
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "refresh_token",
        refresh_token: refreshToken,
      },
      {
        headers: {
          Accept: "application/json",
        },
      }
    );

    const { access_token, refresh_token, error } = response.data;

    if (error || !access_token) {
      console.error("Error refreshing GitHub token:", error || "No access token returned");
      return null;
    }

    // Update user with new tokens
    user.githubAccessToken = access_token;
    if (refresh_token) {
      user.githubRefreshToken = refresh_token;
    }
    await user.save();

    console.log(`✅ Successfully refreshed GitHub token for user ${user._id}`);
    return access_token;
  } catch (error: any) {
    console.error("Exception refreshing GitHub token:", error.message);
    if (error.response) {
      console.error("Response data:", error.response.data);
    }
    return null;
  }
}

// Helper function to make GitHub API requests with caching
async function githubRequest(
  url: string,
  userOrToken?: any | string, // Accept user object (for refresh capability) or token string
  useCache: boolean = true,
  forceRefresh: boolean = false
): Promise<any> {
  // Determine access token and user object
  let userAccessToken: string | undefined;
  let user: any = null;

  if (typeof userOrToken === "string") {
    userAccessToken = userOrToken;
  } else if (userOrToken && typeof userOrToken === "object") {
    user = userOrToken;
    // Try to get token from user object
    if (user.decryptGitHubToken) {
      userAccessToken = user.decryptGitHubToken();
    } else {
      userAccessToken = user.githubAccessToken;
    }
  }

  // Create cache key (don't cache user-specific requests with tokens)
  // For user-specific requests, use shorter cache TTL
  const isUserSpecific = !!userAccessToken || url.includes("/search/issues");
  const cacheKey = useCache && !forceRefresh ? `github:${url}` : null;

  // Check cache first (skip if force refresh)
  if (cacheKey && !forceRefresh) {
    const cached = getCachedGitHub(cacheKey);
    if (cached !== null) {
      return cached;
    }
  }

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
    const response = await axios.get(url, {
      headers,
      timeout: 30000, // 30 second timeout
    });
    const data = response.data;

    // Cache the response if applicable (use shorter TTL for user-specific data)
    if (cacheKey) {
      setCachedGitHub(cacheKey, data, isUserSpecific);
    }

    // Validate response structure for search API
    if (url.includes("/search/") && !data.items && !data.message) {
      console.warn(`[GitHub] Unexpected response structure for search API: ${url}`);
    }

    return data;
  } catch (error: any) {
    // Log the error for debugging
    if (error.response) {
      // Don't log full error for 401 if we're going to try refreshing
      if (error.response.status !== 401) {
        console.error(`[GitHub] API error (${error.response.status}):`, {
          url: url.substring(0, 100), // Truncate URL for logging
          status: error.response.status,
          statusText: error.response.statusText,
          message: error.response.data?.message || error.message,
          rateLimitRemaining: error.response.headers?.["x-ratelimit-remaining"],
          rateLimitReset: error.response.headers?.["x-ratelimit-reset"],
        });
      }
    } else if (error.request) {
      console.error(`[GitHub] Network error:`, {
        url: url.substring(0, 100), // Truncate URL for logging
        message: error.message,
      });
    }

    if (error.response?.status === 404 || error.message?.includes("status code 404")) {
      return null; // User or repo not found
    }
    if (error.response?.status === 403) {
      const rateLimitReset = error.response.headers?.["x-ratelimit-reset"];
      const resetTime = rateLimitReset
        ? new Date(parseInt(rateLimitReset) * 1000).toISOString()
        : "unknown";
      throw new Error(
        `GitHub API rate limit exceeded. Reset time: ${resetTime}. Please try again later.`
      );
    }
    if (error.response?.status === 401) {
      // Try to refresh token if we have a user object
      if (user) {
        console.log(`Token expired for user ${user._id}, attempting refresh...`);
        const newToken = await refreshGitHubToken(user);
        if (newToken) {
          console.log("Retrying request with new token...");
          // Retry request with new token string
          return githubRequest(url, newToken, useCache, forceRefresh);
        }
        throw new Error("GitHub authentication failed. Please reconnect your GitHub account.");
      }

      // If we're here, it means we got 401 but we weren't using a user token (or user=null)
      // This implies GITHUB_TOKEN (server token) might be invalid
      if (GITHUB_TOKEN && !userAccessToken) {
        console.warn(
          "[GitHub] Server GITHUB_TOKEN appears invalid (got 401). Falling back to unauthenticated request."
        );
        // Retry without any Authorization header
        // We do this by calling axios directly to avoid infinite recursion or complex logic
        try {
          const noAuthHeaders = { ...headers };
          delete noAuthHeaders.Authorization;
          const retryResponse = await axios.get(url, { headers: noAuthHeaders, timeout: 30000 });
          return retryResponse.data;
        } catch (retryError: any) {
          console.error("[GitHub] Unauthenticated retry failed:", retryError.message);
          throw retryError;
        }
      }

      throw new Error("GitHub API authentication failed.");
    }
    if (error.code === "ECONNABORTED" || error.message?.includes("timeout")) {
      throw new Error("GitHub API request timed out. Please try again.");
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

    // Allow requests even without token - we'll use unauthenticated requests
    // This allows users to see their public PRs/issues even if they haven't connected GitHub

    // Check for force refresh query parameter
    const forceRefresh = req.query.refresh === "true" || req.query.refresh === "1";

    // First, verify the username exists on GitHub (or get it from authenticated user endpoint)
    let verifiedUsername = githubUsername;
    let tokenIsValid = false;

    if (userAccessToken) {
      // If we have access token, use /user endpoint to get authenticated user info
      try {
        const userInfo = await githubRequest(
          `${GITHUB_API_BASE}/user`,
          user,
          false, // Don't cache user-specific requests
          forceRefresh
        );
        if (userInfo && userInfo.login) {
          verifiedUsername = userInfo.login;
          tokenIsValid = true;
        }
      } catch (error: any) {
        // If token is invalid (401), clear it and fall back to unauthenticated
        if (error.message?.includes("authentication failed") || error.message?.includes("401")) {
          console.warn(
            "GitHub token is invalid, clearing it and falling back to unauthenticated requests"
          );
          // Clear invalid token
          user.githubAccessToken = "";
          await user.save();
          tokenIsValid = false;
        } else {
          console.warn("Could not fetch authenticated user info, using stored username");
        }
      }
    }

    // If token is invalid or not available, verify username exists
    if (!tokenIsValid) {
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

    if (tokenIsValid && userAccessToken) {
      // Use authenticated token for better results and rate limits
      try {
        console.log(`Fetching PRs for authenticated user: ${verifiedUsername}`);
        prsData = await githubRequest(prsUrl, user, false, forceRefresh); // Pass user object
      } catch (error: any) {
        // If token fails, clear it and retry without authentication
        if (error.message?.includes("authentication failed") || error.message?.includes("401")) {
          console.warn("GitHub token failed during PR fetch, falling back to unauthenticated");
          user.githubAccessToken = "";
          await user.save();
          prsData = await githubRequest(prsUrl, undefined, false, forceRefresh); // Pass undefined for token/user
        } else {
          throw error;
        }
      }
    } else {
      // Use unauthenticated request (will use server token if available for rate limits)
      prsData = await githubRequest(prsUrl, undefined, false, forceRefresh);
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

    // Allow requests even without token - we'll use unauthenticated requests
    // This allows users to see their public issues even if they haven't connected GitHub

    // Get verified username if we have access token
    let verifiedUsername = githubUsername;
    let tokenIsValid = false;
    // Check for force refresh query parameter
    const forceRefresh = req.query.refresh === "true" || req.query.refresh === "1";

    if (userAccessToken) {
      try {
        const userInfo = await githubRequest(`${GITHUB_API_BASE}/user`, user, false, forceRefresh);
        if (userInfo && userInfo.login) {
          verifiedUsername = userInfo.login;
          tokenIsValid = true;
        }
      } catch (error: any) {
        // If token is invalid (401), clear it and fall back to unauthenticated
        if (error.message?.includes("authentication failed") || error.message?.includes("401")) {
          console.warn(
            "GitHub token is invalid, clearing it and falling back to unauthenticated requests"
          );
          user.githubAccessToken = "";
          await user.save();
          tokenIsValid = false;
        } else {
          console.warn("Could not fetch authenticated user info, using stored username");
        }
      }
    }

    // If token is invalid or not available, verify username exists
    if (!tokenIsValid) {
      const userCheckUrl = `${GITHUB_API_BASE}/users/${githubUsername}`;
      const userCheck = await githubRequest(userCheckUrl);
      if (!userCheck) {
        return res.status(404).json({
          error: "GitHub user not found",
          message: `GitHub username "${githubUsername}" not found. Please verify your GitHub username is correct, or connect your GitHub account if you signed up with email.`,
        });
      }
    }

    // Fetch all issues opened by the user
    const issuesUrl = `${GITHUB_API_BASE}/search/issues?q=author:${verifiedUsername}+type:issue&sort=updated&order=desc&per_page=100`;
    let issuesData;

    if (tokenIsValid && userAccessToken) {
      try {
        issuesData = await githubRequest(issuesUrl, user, false, forceRefresh);
      } catch (error: any) {
        // If token fails, clear it and retry without authentication
        if (error.message?.includes("authentication failed") || error.message?.includes("401")) {
          console.warn("GitHub token failed during issues fetch, falling back to unauthenticated");
          user.githubAccessToken = "";
          await user.save();
          issuesData = await githubRequest(issuesUrl, undefined, false, forceRefresh);
        } else {
          throw error;
        }
      }
    } else {
      // Use unauthenticated request
      issuesData = await githubRequest(issuesUrl, undefined, false, forceRefresh);
    }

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

    // Check for force refresh query parameter
    const forceRefresh = req.query.refresh === "true" || req.query.refresh === "1";

    // Allow requests even without token - we'll use unauthenticated requests
    // This allows users to see their public assigned issues even if they haven't connected GitHub

    // Get verified username if we have access token
    let verifiedUsername = githubUsername;
    let tokenIsValid = false;

    if (userAccessToken) {
      try {
        const userInfo = await githubRequest(`${GITHUB_API_BASE}/user`, user, false, forceRefresh);
        if (userInfo && userInfo.login) {
          verifiedUsername = userInfo.login;
          tokenIsValid = true;
        }
      } catch (error: any) {
        // If token is invalid (401), clear it and fall back to unauthenticated
        if (error.message?.includes("authentication failed") || error.message?.includes("401")) {
          console.warn(
            "GitHub token is invalid, clearing it and falling back to unauthenticated requests"
          );
          user.githubAccessToken = "";
          await user.save();
          tokenIsValid = false;
        } else {
          console.warn("Could not fetch authenticated user info, using stored username");
        }
      }
    }

    // If token is invalid or not available, verify username exists
    if (!tokenIsValid) {
      const userCheckUrl = `${GITHUB_API_BASE}/users/${githubUsername}`;
      const userCheck = await githubRequest(userCheckUrl);
      if (!userCheck) {
        return res.status(404).json({
          error: "GitHub user not found",
          message: `GitHub username "${githubUsername}" not found. Please verify your GitHub username is correct, or connect your GitHub account if you signed up with email.`,
        });
      }
    }

    // Fetch all issues assigned to the user
    const issuesUrl = `${GITHUB_API_BASE}/search/issues?q=assignee:${verifiedUsername}+type:issue&sort=updated&order=desc&per_page=100`;
    let issuesData;

    if (tokenIsValid && userAccessToken) {
      try {
        issuesData = await githubRequest(issuesUrl, user, false, forceRefresh);
      } catch (error: any) {
        // If token fails, clear it and retry without authentication
        if (error.message?.includes("authentication failed") || error.message?.includes("401")) {
          console.warn(
            "GitHub token failed during assigned issues fetch, falling back to unauthenticated"
          );
          user.githubAccessToken = "";
          await user.save();
          issuesData = await githubRequest(issuesUrl, undefined, false, forceRefresh);
        } else {
          throw error;
        }
      }
    } else {
      // Use unauthenticated request
      issuesData = await githubRequest(issuesUrl, undefined, false, forceRefresh);
    }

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

// Helper function to extract GitHub org/repo from URL
function extractGitHubOrgOrRepo(githubUrl: string): { org: string; repo?: string } | null {
  if (!githubUrl) return null;

  // Match patterns like:
  // https://github.com/orgname
  // https://github.com/orgname/reponame
  // https://github.com/orgname/reponame.git
  const match = githubUrl.match(/github\.com\/([^\/]+)(?:\/([^\/]+))?/);
  if (!match) return null;

  const org = match[1];
  const repo = match[2]?.replace(/\.git$/, "");

  return { org, repo: repo || undefined };
}

// Helper function to fetch repositories from a GitHub organization (optimized - limit to 2 pages for speed)
async function fetchOrgRepositories(orgName: string, user?: any): Promise<string[]> {
  // Check cache first (only for non-authenticated requests)
  const cacheKey = !user ? `org_repos:${orgName}` : null;
  if (cacheKey) {
    const cached = getCachedGitHub<string[]>(cacheKey);
    if (cached !== null) {
      return cached;
    }
  }

  const repos: string[] = [];
  let page = 1;
  const perPage = 100;
  const maxPages = 2; // Limit to 200 repos per org for speed (reduced from 3)

  try {
    while (page <= maxPages) {
      const url = `${GITHUB_API_BASE}/orgs/${orgName}/repos?per_page=${perPage}&page=${page}&type=all&sort=updated`;
      // Don't cache authenticated requests
      const data = await githubRequest(url, user, !user);

      if (!data || !Array.isArray(data) || data.length === 0) {
        break;
      }

      repos.push(...data.map((repo: any) => repo.full_name));

      if (data.length < perPage) {
        break;
      }

      page++;
    }
  } catch (error: any) {
    // Silently fail - org might not exist or be private
  }

  // Cache the result if applicable
  if (cacheKey && repos.length > 0) {
    setCachedGitHub(cacheKey, repos);
  }

  return repos;
}

// Helper function to fetch program analytics (shared logic for single program and all programs)
async function fetchProgramAnalyticsData(
  userId: string,
  programs: string[],
  userAccessToken?: string | null,
  forceRefresh: boolean = false
): Promise<{
  pr: { open: any[]; merged: any[]; closed: any[] };
  issues: { open: any[]; assignedOpen: any[]; closed: any[] };
}> {
  const user = await User.findById(userId).select("+githubAccessToken");
  if (!user) {
    throw new Error("User not found");
  }

  // Get GitHub username
  let githubUsername = user.username;

  if (user.githubId && userAccessToken) {
    try {
      const userInfo = await githubRequest(`${GITHUB_API_BASE}/user`, user);
      if (userInfo && userInfo.login) {
        githubUsername = userInfo.login;
      }
    } catch (error: any) {
      // Use stored username if verification fails
      // If we got an authentication error, it means the token is invalid
      // Clear it from the user object so we don't use it for subsequent requests
      if (error.message?.includes("authentication") || error.message?.includes("401")) {
        console.warn(
          `[Analytics] User token invalid for user ${userId}, falling back to unauthenticated requests`
        );
        user.githubAccessToken = ""; // Clear in memory only
        // Update local variable too if it was used
        if (userAccessToken) userAccessToken = null;
      }
    }
  }

  if (!githubUsername || githubUsername.trim() === "") {
    console.error(`[Analytics] GitHub username not found for user ${userId}. User object:`, {
      username: user.username,
      hasGithubId: !!user.githubId,
      hasToken: !!userAccessToken,
    });
    throw new Error("GitHub username not found");
  }

  console.log(`[Analytics] GitHub username: ${githubUsername}`);
  console.log(`[Analytics] Fetching organizations for programs: ${programs.join(", ")}`);

  // Step 1: Build repository mapping from organizations in database
  // Use lean() and limit fields for better performance
  const organizations = await Organization.find({
    "participation.program": { $in: programs },
    github_url: { $exists: true, $ne: null },
  })
    .select("name github_url participation.program")
    .lean();

  console.log(
    `[Analytics] Found ${organizations.length} organizations for programs: ${programs.join(", ")}`
  );

  // Log the first few organizations for debugging
  if (organizations.length > 0) {
    console.log(`[Analytics] Sample organizations:`);
    organizations.slice(0, 5).forEach((org) => {
      console.log(`  - ${org.name}: ${org.github_url}`);
    });
  }

  if (organizations.length === 0) {
    console.warn(`[Analytics] No organizations found for programs: ${programs.join(", ")}`);
    return {
      pr: { open: [], merged: [], closed: [] },
      issues: { open: [], assignedOpen: [], closed: [] },
    };
  }

  // Create mapping: repoFullName -> organization info
  const repoToOrgMap = new Map<string, { name: string; program: string; githubOrg: string }>();
  const allRepos = new Set<string>();

  // Process organizations in parallel for much faster performance
  const orgProcessingPromises = organizations.map(async (org) => {
    if (!org.github_url) return null;

    const extracted = extractGitHubOrgOrRepo(org.github_url);
    if (!extracted) return null;

    const { org: githubOrgName, repo: repoName } = extracted;
    let repos: string[] = [];

    if (repoName) {
      // Specific repository
      repos = [`${githubOrgName}/${repoName}`];
    } else {
      // Organization - fetch all repos
      repos = await fetchOrgRepositories(githubOrgName, user);
    }

    // Get the program(s) this org participates in
    const orgPrograms = org.participation.map((p) => p.program).filter((p) => programs.includes(p));

    return {
      repos,
      orgName: org.name,
      githubOrgName,
      orgPrograms,
      repoName,
    };
  });

  // Wait for all organizations to be processed in parallel
  const orgResults = await Promise.all(orgProcessingPromises);

  // Build the maps from results
  for (const result of orgResults) {
    if (!result) continue;

    const { repos, orgName, githubOrgName, orgPrograms, repoName } = result;

    // Only process if org participates in at least one of the requested programs
    if (orgPrograms.length === 0) continue;

    // Use the first matching program (orgPrograms is already filtered to match requested programs)
    const matchingProgram = orgPrograms[0];

    for (const repoFullName of repos) {
      allRepos.add(repoFullName);
      // Only add if the program matches one of the requested programs
      if (programs.includes(matchingProgram)) {
        repoToOrgMap.set(repoFullName, {
          name: orgName,
          program: matchingProgram,
          githubOrg: githubOrgName,
        });
      }
    }

    // Also add the organization itself as a potential match
    if (!repoName && programs.includes(matchingProgram)) {
      repoToOrgMap.set(githubOrgName.toLowerCase(), {
        name: orgName,
        program: matchingProgram,
        githubOrg: githubOrgName,
      });
    }
  }

  // Log summary
  if (repoToOrgMap.size === 0) {
    console.warn(`No repositories found for programs: ${programs.join(", ")}`);
  }

  // Step 2: Fetch PRs and issues from GitHub (optimized - limit to first page for speed)
  // Helper to fetch limited pages of results (optimized for speed)
  const fetchLimitedPages = async (
    baseUrl: string,
    type: string,
    maxPages: number = 1,
    user?: any,
    forceRefresh: boolean = false
  ): Promise<any[]> => {
    const allItems: any[] = [];
    let page = 1;
    const perPage = 100;

    try {
      while (page <= maxPages) {
        // Construct URL with proper query parameter separator
        const separator = baseUrl.includes("?") ? "&" : "?";
        const url = `${baseUrl}${separator}page=${page}&per_page=${perPage}`;

        // Don't cache user-specific requests, allow force refresh
        const data = await githubRequest(url, user, false, forceRefresh);

        // Check for GitHub API errors
        if (!data) {
          console.warn(`[GitHub] No data returned for ${type} (page ${page})`);
          break;
        }

        // Check for error messages from GitHub API
        if (data.message) {
          console.error(`[GitHub] API error for ${type}:`, data.message);
          // If it's a rate limit or auth error, throw it
          if (data.message.includes("rate limit") || data.message.includes("API rate limit")) {
            throw new Error("GitHub API rate limit exceeded. Please try again later.");
          }
          if (data.message.includes("Bad credentials") || data.message.includes("401")) {
            throw new Error("GitHub authentication failed. Please reconnect your GitHub account.");
          }
          break;
        }

        // Validate response structure
        if (!data.items) {
          console.warn(`[GitHub] Invalid response structure for ${type}: missing 'items' field`);
          break;
        }

        if (data.items.length === 0) {
          break; // No more items
        }

        allItems.push(...data.items);

        // If we got fewer items than requested, we've reached the end
        if (data.items.length < perPage) {
          break;
        }

        page++;
      }
    } catch (error: any) {
      // Re-throw rate limit and auth errors
      if (error.message?.includes("rate limit") || error.message?.includes("authentication")) {
        throw error;
      }
      console.error(`[GitHub] Error fetching ${type}:`, error.message || error);
      // Return what we have so far instead of failing completely for other errors
    }

    return allItems;
  };

  // Fetch PRs and issues in parallel (limited to 1 page = 100 items each for speed)
  // URL encode the username to handle special characters
  const encodedUsername = encodeURIComponent(githubUsername);
  const prsBaseUrl = `${GITHUB_API_BASE}/search/issues?q=author:${encodedUsername}+type:pr&sort=updated&order=desc`;
  const openedIssuesBaseUrl = `${GITHUB_API_BASE}/search/issues?q=author:${encodedUsername}+type:issue&sort=updated&order=desc`;
  const assignedIssuesBaseUrl = `${GITHUB_API_BASE}/search/issues?q=assignee:${encodedUsername}+type:issue+state:open&sort=updated&order=desc`;

  // Fetch data in parallel (limit to 1 page = 100 items max each for faster response)
  // Note: Don't cache user-specific requests

  // Use Promise.allSettled to handle partial failures gracefully
  const [prsResult, openedIssuesResult, assignedIssuesResult] = await Promise.allSettled([
    fetchLimitedPages(prsBaseUrl, "PRs", 1, user, forceRefresh),
    fetchLimitedPages(openedIssuesBaseUrl, "opened issues", 1, user, forceRefresh),
    fetchLimitedPages(assignedIssuesBaseUrl, "assigned issues", 1, user, forceRefresh),
  ]);

  // Extract results, handling both fulfilled and rejected promises
  const allPRs = prsResult.status === "fulfilled" ? prsResult.value : [];
  const allOpenedIssues = openedIssuesResult.status === "fulfilled" ? openedIssuesResult.value : [];
  const allAssignedIssues =
    assignedIssuesResult.status === "fulfilled" ? assignedIssuesResult.value : [];

  // Log any failures
  if (prsResult.status === "rejected") {
    console.error("[GitHub] Failed to fetch PRs:", prsResult.reason?.message || prsResult.reason);
    // If it's a rate limit or auth error, throw it
    if (
      prsResult.reason?.message?.includes("rate limit") ||
      prsResult.reason?.message?.includes("authentication")
    ) {
      throw prsResult.reason;
    }
  }
  if (openedIssuesResult.status === "rejected") {
    console.error(
      "[GitHub] Failed to fetch opened issues:",
      openedIssuesResult.reason?.message || openedIssuesResult.reason
    );
    if (
      openedIssuesResult.reason?.message?.includes("rate limit") ||
      openedIssuesResult.reason?.message?.includes("authentication")
    ) {
      throw openedIssuesResult.reason;
    }
  }
  if (assignedIssuesResult.status === "rejected") {
    console.error(
      "[GitHub] Failed to fetch assigned issues:",
      assignedIssuesResult.reason?.message || assignedIssuesResult.reason
    );
    if (
      assignedIssuesResult.reason?.message?.includes("rate limit") ||
      assignedIssuesResult.reason?.message?.includes("authentication")
    ) {
      throw assignedIssuesResult.reason;
    }
  }

  console.log(
    `[GitHub] Fetched ${allPRs.length} PRs, ${allOpenedIssues.length} opened issues, ${allAssignedIssues.length} assigned issues`
  );

  // Step 3: Filter PRs and issues to only include those from program organizations
  const filteredPRs: Array<{
    orgName: string;
    repoName: string;
    title: string;
    url: string;
    number: number;
    state: string;
    createdAt: string;
    updatedAt: string;
    mergedAt?: string | null;
  }> = [];

  const filteredIssues: Array<{
    orgName: string;
    repoName: string;
    title: string;
    url: string;
    number: number;
    state: string;
    createdAt: string;
    updatedAt: string;
    closedAt: string | null;
    assignees?: Array<{ login: string }>;
  }> = [];

  // Helper function to extract repository full name from GitHub API item
  const extractRepoFullName = (item: any): string | null => {
    // Try multiple ways to get the repository name
    // 1. From repository.full_name (most reliable)
    if (item.repository?.full_name) {
      return item.repository.full_name;
    }

    // 2. From repository_url (format: https://api.github.com/repos/owner/repo)
    if (item.repository_url) {
      const match = item.repository_url.match(/\/repos\/([^\/]+\/[^\/]+)/);
      if (match) {
        return match[1];
      }
    }

    // 3. From html_url (format: https://github.com/owner/repo/issues/123)
    if (item.html_url) {
      const match = item.html_url.match(/github\.com\/([^\/]+\/[^\/]+)/);
      if (match) {
        return match[1];
      }
    }

    // 4. From url field (format: https://api.github.com/repos/owner/repo/issues/123)
    if (item.url) {
      const match = item.url.match(/\/repos\/([^\/]+\/[^\/]+)/);
      if (match) {
        return match[1];
      }
    }

    return null;
  };

  // Create a reverse mapping: githubOrg -> organization info (for fallback matching)
  // Only include organizations that participate in the requested programs
  const orgNameToOrgMap = new Map<string, { name: string; program: string; githubOrg: string }>();
  for (const org of organizations) {
    if (!org.github_url) continue;
    const extracted = extractGitHubOrgOrRepo(org.github_url);
    if (!extracted) continue;
    const { org: githubOrgName } = extracted;
    const orgPrograms = org.participation.map((p) => p.program).filter((p) => programs.includes(p));
    // Only add if org participates in at least one of the requested programs
    if (orgPrograms.length > 0) {
      const matchingProgram = orgPrograms[0];
      // Double-check that the program matches one of the requested programs
      if (programs.includes(matchingProgram)) {
        orgNameToOrgMap.set(githubOrgName.toLowerCase(), {
          name: org.name,
          program: matchingProgram,
          githubOrg: githubOrgName,
        });
      }
    }
  }

  // Filter PRs (optimized - batch processing)
  console.log(`[Analytics] Filtering ${allPRs.length} PRs...`);
  let prMatchCount = 0;
  let prNoMatchCount = 0;

  for (const item of allPRs) {
    const prRepoFullName = extractRepoFullName(item);
    if (!prRepoFullName) continue;

    let orgInfo = repoToOrgMap.get(prRepoFullName);

    // Fallback: if exact repo not found, check if the org matches
    if (!orgInfo) {
      const [orgName] = prRepoFullName.split("/");
      orgInfo = orgNameToOrgMap.get(orgName.toLowerCase());
    }

    // Only include if orgInfo exists AND the program matches one of the requested programs
    if (orgInfo && programs.includes(orgInfo.program)) {
      const [, repoName] = prRepoFullName.split("/");
      // Use merged_at from pull_request object if available (from search API response)
      const mergedAt = item.pull_request?.merged_at || null;

      filteredPRs.push({
        orgName: orgInfo.name,
        repoName: repoName,
        title: item.title,
        url: item.html_url,
        number: item.number,
        state: item.state,
        createdAt: item.created_at,
        updatedAt: item.updated_at,
        mergedAt: mergedAt,
      });
      prMatchCount++;
    } else {
      prNoMatchCount++;
      // Log first few non-matches for debugging
      if (prNoMatchCount <= 5) {
        console.log(
          `[Analytics] PR not matched: ${prRepoFullName} (orgInfo: ${orgInfo ? "found" : "not found"})`
        );
      }
    }
  }

  console.log(
    `[Analytics] PR filtering complete: ${prMatchCount} matched, ${prNoMatchCount} not matched`
  );

  console.log(
    `[Analytics] PR filtering complete: ${prMatchCount} matched, ${prNoMatchCount} not matched`
  );

  // Filter opened issues (optimized - batch processing)
  for (const item of allOpenedIssues) {
    const issueRepoFullName = extractRepoFullName(item);
    if (!issueRepoFullName) continue;

    let orgInfo = repoToOrgMap.get(issueRepoFullName);
    if (!orgInfo) {
      const [orgName] = issueRepoFullName.split("/");
      orgInfo = orgNameToOrgMap.get(orgName.toLowerCase());
    }

    // Only include if orgInfo exists AND the program matches one of the requested programs
    if (orgInfo && programs.includes(orgInfo.program)) {
      const [, repoName] = issueRepoFullName.split("/");
      filteredIssues.push({
        orgName: orgInfo.name,
        repoName: repoName,
        title: item.title,
        url: item.html_url,
        number: item.number,
        state: item.state,
        createdAt: item.created_at,
        updatedAt: item.updated_at,
        closedAt: item.closed_at || null,
        // Store assignees info from search API response to avoid extra API calls
        assignees: item.assignees || [],
      });
    }
  }

  // Filter assigned issues (optimized - batch processing)
  for (const item of allAssignedIssues) {
    const issueRepoFullName = extractRepoFullName(item);
    if (!issueRepoFullName) continue;

    let orgInfo = repoToOrgMap.get(issueRepoFullName);
    if (!orgInfo) {
      const [orgName] = issueRepoFullName.split("/");
      orgInfo = orgNameToOrgMap.get(orgName.toLowerCase());
    }

    // Only include if orgInfo exists AND the program matches one of the requested programs
    if (orgInfo && programs.includes(orgInfo.program)) {
      const [, repoName] = issueRepoFullName.split("/");
      filteredIssues.push({
        orgName: orgInfo.name,
        repoName: repoName,
        title: item.title,
        url: item.html_url,
        number: item.number,
        state: item.state,
        createdAt: item.created_at,
        updatedAt: item.updated_at,
        closedAt: item.closed_at || null,
        // Store assignees info from search API response
        assignees: item.assignees || [],
      });
    }
  }

  // Use filtered data for categorization
  const prs = filteredPRs;
  const issues = filteredIssues;

  // Categorize PRs (optimized - use mergedAt from search API, no extra API calls)
  const prOpen: typeof prs = [];
  const prMerged: typeof prs = [];
  const prClosed: typeof prs = [];

  // Import Activity model for logging state changes (only once)
  const Activity = (await import("../models/Activity.js")).default;

  for (const pr of prs) {
    // Check if PR was recently updated (within last hour) to detect state changes
    const updatedAt = new Date(pr.updatedAt);
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const wasRecentlyUpdated = updatedAt > oneHourAgo;

    if (pr.state === "open") {
      prOpen.push(pr);

      // Log PR opened if recently updated
      if (wasRecentlyUpdated) {
        Activity.create({
          user: userId,
          action: "pr_opened",
          details: `Opened PR #${pr.number} in ${pr.orgName}/${pr.repoName}: ${pr.title}`,
        }).catch((err) => console.error("Failed to log PR activity:", err));
      }
    } else if (pr.state === "closed") {
      // Use mergedAt from search API response - no need for extra API calls
      if (pr.mergedAt) {
        prMerged.push(pr);

        // Log PR merged if recently updated
        if (wasRecentlyUpdated) {
          Activity.create({
            user: userId,
            action: "pr_merged",
            details: `Merged PR #${pr.number} in ${pr.orgName}/${pr.repoName}: ${pr.title}`,
          }).catch((err) => console.error("Failed to log PR activity:", err));
        }
      } else {
        prClosed.push(pr);

        // Log PR closed if recently updated
        if (wasRecentlyUpdated) {
          Activity.create({
            user: userId,
            action: "pr_closed",
            details: `Closed PR #${pr.number} in ${pr.orgName}/${pr.repoName}: ${pr.title}`,
          }).catch((err) => console.error("Failed to log PR activity:", err));
        }
      }
    }
  }

  // Categorize issues (optimized - use assignees from search API, no extra API calls)
  const issuesOpen: typeof issues = [];
  const issuesAssignedOpen: typeof issues = [];
  const issuesClosed: typeof issues = [];
  const issueSet = new Set<string>();

  for (const issue of issues) {
    const issueKey = `${issue.url}`;
    if (issueSet.has(issueKey)) continue;
    issueSet.add(issueKey);

    // Check if issue was recently updated (within last hour) to detect state changes
    const updatedAt = new Date(issue.updatedAt);
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const wasRecentlyUpdated = updatedAt > oneHourAgo;

    if (issue.state === "open") {
      issuesOpen.push(issue);
      // Use assignees from search API response - no need for extra API calls
      if (issue.assignees && issue.assignees.some((a: any) => a.login === githubUsername)) {
        issuesAssignedOpen.push(issue);
      }

      // Log issue opened/reopened if recently updated
      if (wasRecentlyUpdated) {
        const closedAt = issue.closedAt ? new Date(issue.closedAt) : null;
        const wasReopened = closedAt && updatedAt > closedAt;

        Activity.create({
          user: userId,
          action: wasReopened ? "issue_reopened" : "issue_opened",
          details: wasReopened
            ? `Reopened issue #${issue.number} in ${issue.orgName}/${issue.repoName}: ${issue.title}`
            : `Opened issue #${issue.number} in ${issue.orgName}/${issue.repoName}: ${issue.title}`,
        }).catch((err) => console.error("Failed to log issue activity:", err));
      }
    } else {
      issuesClosed.push(issue);

      // Log issue closed if recently updated
      if (wasRecentlyUpdated && issue.closedAt) {
        Activity.create({
          user: userId,
          action: "issue_closed",
          details: `Closed issue #${issue.number} in ${issue.orgName}/${issue.repoName}: ${issue.title}`,
        }).catch((err) => console.error("Failed to log issue activity:", err));
      }
    }
  }

  console.log(
    `[Analytics] Returning results: ${prOpen.length} open PRs, ${prMerged.length} merged PRs, ${prClosed.length} closed PRs, ${issuesOpen.length} open issues, ${issuesAssignedOpen.length} assigned issues, ${issuesClosed.length} closed issues`
  );

  return {
    pr: {
      open: prOpen,
      merged: prMerged,
      closed: prClosed,
    },
    issues: {
      open: issuesOpen,
      assignedOpen: issuesAssignedOpen,
      closed: issuesClosed,
    },
  };
}

// Map program names from URL to database format
const PROGRAM_MAP: Record<string, string> = {
  gsoc: "GSoC",
  gsoс: "GSoC", // Cyrillic 'с' variant
  lfx: "LFX",
  sob: "SoB",
  esoc: "ESoC",
  esoс: "ESoC", // Cyrillic 'с' variant
};

// Get program-specific analytics (PRs and issues for program organizations)
router.get("/program/:program", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    console.log(`[Analytics] Received request for program: ${req.params.program}`);

    const userId = req.user?._id || req.user?.id;
    if (!userId) {
      console.log(`[Analytics] No user ID found`);
      return res.status(401).json({ error: "Unauthorized" });
    }

    const programParam = req.params.program?.toLowerCase();
    console.log(`[Analytics] Program param: ${programParam}`);
    const program = PROGRAM_MAP[programParam || ""];
    console.log(`[Analytics] Mapped program: ${program}`);

    if (!program || !["GSoC", "LFX", "SoB", "ESoC"].includes(program)) {
      console.log(`[Analytics] Invalid program: ${program}`);
      return res.status(400).json({
        error: "Invalid program",
        message: "Program must be one of: GSoC, LFX, SoB, ESoC",
      });
    }

    const user = await User.findById(userId).select("+githubAccessToken");
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const userAccessToken = user.decryptGitHubToken();

    // Check for force refresh query parameter
    const forceRefresh = req.query.refresh === "true" || req.query.refresh === "1";

    const result = await fetchProgramAnalyticsData(
      userId.toString(),
      [program],
      userAccessToken || undefined,
      forceRefresh
    );

    res.json(result);
  } catch (error: any) {
    console.error("Error fetching program analytics:", error);
    console.error("Error stack:", error.stack);
    res.status(500).json({
      error: "Failed to fetch program analytics",
      message: error.message || "An error occurred while fetching program analytics",
    });
  }
});

// Get analytics for all programs combined
router.get("/program/all", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?._id || req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const user = await User.findById(userId).select("+githubAccessToken");
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const userAccessToken = user.decryptGitHubToken();

    // Check for force refresh query parameter
    const forceRefresh = req.query.refresh === "true" || req.query.refresh === "1";

    // Fetch analytics for all programs (using correct database format)
    const result = await fetchProgramAnalyticsData(
      userId.toString(),
      ["GSoC", "LFX", "SoB", "ESoC"],
      userAccessToken || undefined,
      forceRefresh
    );

    res.json(result);
  } catch (error: any) {
    console.error("Error fetching all programs analytics:", error);
    res.status(500).json({
      error: "Failed to fetch all programs analytics",
      message: error.message || "An error occurred while fetching all programs analytics",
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
