import mongoose from "mongoose";
import User from "../models/User.js";
import Organization from "../models/Organization.js";

export interface GitHubUser {
  id: number;
  login: string;
  avatar_url: string;
  html_url: string;
}

export interface GitHubRepository {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  owner: GitHubUser;
}

export interface GitHubPullRequest {
  id: number;
  number: number;
  title: string;
  html_url: string;
  user: GitHubUser;
  merged: boolean;
  state: string;
}

export interface GitHubIssue {
  id: number;
  number: number;
  title: string;
  html_url: string;
  user: GitHubUser;
  assignee?: GitHubUser;
  assignees: GitHubUser[];
  state: string;
}

/**
 * Find a platform user by their GitHub information
 */
export async function findUserByGitHubInfo(
  githubUsername: string,
  githubId?: number
): Promise<any> {
  try {
    console.log(`🔍 Looking for user with GitHub username: ${githubUsername}, ID: ${githubId}`);

    // Strategy 1: Find by GitHub ID (most reliable)
    if (githubId) {
      const userById = await User.findOne({ githubId: githubId.toString() });
      if (userById) {
        console.log(`✅ Found user by GitHub ID: ${userById.username}`);
        return userById;
      }
    }

    // Strategy 2: Find by exact username match
    const userByUsername = await User.findOne({ username: githubUsername });
    if (userByUsername) {
      console.log(`✅ Found user by exact username: ${userByUsername.username}`);
      return userByUsername;
    }

    // Strategy 3: Case-insensitive username search
    const userByUsernameInsensitive = await User.findOne({
      username: { $regex: new RegExp(`^${githubUsername}$`, "i") },
    });
    if (userByUsernameInsensitive) {
      console.log(
        `✅ Found user by case-insensitive username: ${userByUsernameInsensitive.username}`
      );
      return userByUsernameInsensitive;
    }

    // Strategy 4: Search in GitHub access tokens (if user connected GitHub)
    // This would require decrypting tokens, which is complex and not recommended for webhooks

    console.log(`❌ No user found for GitHub username: ${githubUsername}`);
    return null;
  } catch (error) {
    console.error("Error finding user by GitHub info:", error);
    return null;
  }
}

/**
 * Find an organization by repository information
 */
export async function findOrganizationByRepository(repository: GitHubRepository): Promise<any> {
  try {
    const repoOwner = repository.owner.login;
    const repoUrl = repository.html_url;

    console.log(`🔍 Looking for organization for repo: ${repository.full_name}`);

    // Strategy 1: Find by GitHub URL containing the owner
    const orgByUrl = await Organization.findOne({
      github_url: { $regex: repoOwner, $options: "i" },
    });
    if (orgByUrl) {
      console.log(`✅ Found organization by GitHub URL: ${orgByUrl.name}`);
      return orgByUrl;
    }

    // Strategy 2: Find by organization name matching repo owner
    const orgByName = await Organization.findOne({
      name: { $regex: new RegExp(`^${repoOwner}$`, "i") },
    });
    if (orgByName) {
      console.log(`✅ Found organization by name: ${orgByName.name}`);
      return orgByName;
    }

    // Strategy 3: Find by slug matching repo owner
    const orgBySlug = await Organization.findOne({
      slug: { $regex: new RegExp(`^${repoOwner}$`, "i") },
    });
    if (orgBySlug) {
      console.log(`✅ Found organization by slug: ${orgBySlug.name}`);
      return orgBySlug;
    }

    // Strategy 4: Find by partial name match (less reliable)
    const orgByPartialName = await Organization.findOne({
      $or: [
        { name: { $regex: repoOwner, $options: "i" } },
        { slug: { $regex: repoOwner, $options: "i" } },
      ],
    });
    if (orgByPartialName) {
      console.log(`✅ Found organization by partial match: ${orgByPartialName.name}`);
      return orgByPartialName;
    }

    console.log(`❌ No organization found for repo owner: ${repoOwner}`);
    return null;
  } catch (error) {
    console.error("Error finding organization by repository:", error);
    return null;
  }
}

/**
 * Check if a repository belongs to a program organization
 */
export async function isProgramOrganizationRepo(repository: GitHubRepository): Promise<boolean> {
  try {
    const organization = await findOrganizationByRepository(repository);

    if (!organization) {
      return false;
    }

    // Check if organization has program participation data
    const hasPrograms =
      organization.participation &&
      (organization.participation.gsoc?.length > 0 ||
        organization.participation.lfx?.length > 0 ||
        organization.participation.sob?.length > 0 ||
        organization.participation.esoc?.length > 0);

    console.log(`🔍 Organization ${organization.name} has programs: ${hasPrograms}`);
    return hasPrograms || false;
  } catch (error) {
    console.error("Error checking if repo belongs to program organization:", error);
    return false;
  }
}

/**
 * Extract repository owner and name from GitHub URL
 */
export function parseGitHubUrl(url: string): { owner: string; repo: string } | null {
  try {
    const match = url.match(/github\.com\/([^\/]+)\/([^\/]+)/);
    if (match) {
      return {
        owner: match[1],
        repo: match[2].replace(/\.git$/, ""), // Remove .git suffix if present
      };
    }
    return null;
  } catch (error) {
    console.error("Error parsing GitHub URL:", error);
    return null;
  }
}

/**
 * Validate GitHub webhook payload
 */
export function validateWebhookPayload(payload: any, eventType: string): boolean {
  try {
    switch (eventType) {
      case "pull_request":
        return !!(payload.action && payload.pull_request && payload.repository);

      case "issues":
        return !!(payload.action && payload.issue && payload.repository);

      case "ping":
        return true;

      default:
        return false;
    }
  } catch (error) {
    console.error("Error validating webhook payload:", error);
    return false;
  }
}

/**
 * Get organization display name (fallback to repo owner if not found)
 */
export async function getOrganizationDisplayName(repository: GitHubRepository): Promise<string> {
  try {
    const organization = await findOrganizationByRepository(repository);
    return organization?.name || repository.owner.login;
  } catch (error) {
    console.error("Error getting organization display name:", error);
    return repository.owner.login;
  }
}

/**
 * Log webhook event for debugging
 */
export function logWebhookEvent(
  eventType: string,
  action: string,
  repository: GitHubRepository,
  additionalInfo?: any
): void {
  const timestamp = new Date().toISOString();
  const logData = {
    timestamp,
    eventType,
    action,
    repository: repository.full_name,
    owner: repository.owner.login,
    ...additionalInfo,
  };

  console.log(`📝 Webhook Event Log:`, JSON.stringify(logData, null, 2));
}

/**
 * Check if user should receive notifications for this repository
 * (Future enhancement: user notification preferences)
 */
export async function shouldUserReceiveNotification(
  user: any,
  repository: GitHubRepository,
  eventType: string
): Promise<boolean> {
  try {
    // For now, send notifications for all program organization events
    // In the future, this could check user preferences, subscription status, etc.

    const isProgramRepo = await isProgramOrganizationRepo(repository);

    // Only send notifications for program organization repositories
    if (!isProgramRepo) {
      console.log(
        `⚠️ Repository ${repository.full_name} is not a program organization, skipping notification`
      );
      return false;
    }

    // Check if user has notification preferences (future enhancement)
    // const userPrefs = await getUserNotificationPreferences(user._id);
    // return userPrefs[eventType] !== false;

    return true;
  } catch (error) {
    console.error("Error checking if user should receive notification:", error);
    return false;
  }
}
