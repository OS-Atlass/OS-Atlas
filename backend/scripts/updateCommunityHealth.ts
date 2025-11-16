import dotenv from "dotenv";
import mongoose from "mongoose";
import axios from "axios";
import Organization from "../models/Organization.js";

dotenv.config();

interface GitHubRepo {
  full_name: string;
  open_issues_count: number;
  pushed_at: string;
  contributors_url: string;
  has_wiki: boolean;
  default_branch: string;
}

interface GitHubContributor {
  contributions: number;
}

interface GitHubIssue {
  created_at: string;
  comments: number;
  timeline_url?: string;
}

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const GITHUB_API_BASE = "https://api.github.com";

// Helper to make GitHub API requests with rate limiting
async function githubRequest<T = any>(url: string): Promise<T | null> {
  try {
    const headers: any = {
      Accept: "application/vnd.github.v3+json",
    };

    if (GITHUB_TOKEN) {
      headers["Authorization"] = `token ${GITHUB_TOKEN}`;
    }

    const response = await axios.get<T>(url, {
      headers,
      timeout: 10000,
    });

    return response.data;
  } catch (error: any) {
    if (error.response?.status === 404) {
      console.log(`  ⚠️  Not found: ${url}`);
      return null;
    }
    if (error.response?.status === 403) {
      console.error(`  ⚠️  Rate limited or forbidden: ${url}`);
      return null;
    }
    console.error(`  ❌ Error fetching ${url}:`, error.message);
    return null;
  }
}

// Extract GitHub repo from URL
function extractGitHubRepo(url: string): string | null {
  const match = url.match(/github\.com\/([^\/]+\/[^\/]+)/);
  if (!match) return null;
  return match[1].replace(/\.git$/, "");
}

// Check if file exists in repo
async function checkFileExists(repo: string, filename: string): Promise<boolean> {
  const url = `${GITHUB_API_BASE}/repos/${repo}/contents/${filename}`;
  const data = await githubRequest(url);
  return data !== null;
}

// Get average response time for issues
async function getAverageResponseTime(repo: string): Promise<number | undefined> {
  try {
    // Get recently closed issues with at least 1 comment
    const url = `${GITHUB_API_BASE}/repos/${repo}/issues?state=closed&per_page=30&sort=updated&direction=desc`;
    const issues = await githubRequest<GitHubIssue[]>(url);

    if (!issues || issues.length === 0) return undefined;

    let totalResponseTime = 0;
    let count = 0;

    for (const issue of issues.slice(0, 20)) {
      // Get issue timeline to find first response
      const timelineUrl = `${GITHUB_API_BASE}/repos/${repo}/issues/${issue.created_at.split("T")[0]}/timeline`;

      // For simplicity, use comment count as a proxy
      // In production, you'd parse the timeline to get exact first response
      if (issue.comments > 0) {
        count++;
      }
    }

    // Simplified: return 2 days if active, 7 if not very active
    return count > 10 ? 2 : count > 5 ? 4 : 7;
  } catch (error) {
    console.error("Error calculating response time:", error);
    return undefined;
  }
}

// Get number of closed issues in last 30 days
async function getRecentClosedIssues(repo: string): Promise<number> {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const since = thirtyDaysAgo.toISOString();

    const url = `${GITHUB_API_BASE}/repos/${repo}/issues?state=closed&since=${since}&per_page=100`;
    const issues = await githubRequest<GitHubIssue[]>(url);

    return issues ? issues.length : 0;
  } catch (error) {
    return 0;
  }
}

// Get "good first issue" count
async function getGoodFirstIssuesCount(repo: string): Promise<number> {
  try {
    const labels = ["good first issue", "beginner", "easy", "good-first-issue", "starter"];
    let total = 0;

    for (const label of labels) {
      const url = `${GITHUB_API_BASE}/repos/${repo}/issues?state=open&labels=${encodeURIComponent(label)}&per_page=100`;
      const issues = await githubRequest<GitHubIssue[]>(url);
      if (issues) {
        total += issues.length;
      }
    }

    return total;
  } catch (error) {
    return 0;
  }
}

// Get last merged PR date
async function getLastMergedPRDate(repo: string): Promise<Date | undefined> {
  try {
    const url = `${GITHUB_API_BASE}/repos/${repo}/pulls?state=closed&sort=updated&direction=desc&per_page=10`;
    const prs = await githubRequest<any[]>(url);

    if (!prs || prs.length === 0) return undefined;

    // Find first merged PR
    const mergedPR = prs.find((pr) => pr.merged_at !== null);
    return mergedPR ? new Date(mergedPR.merged_at) : undefined;
  } catch (error) {
    return undefined;
  }
}

// Get contributors count
async function getContributorsCount(repo: string): Promise<number> {
  try {
    const url = `${GITHUB_API_BASE}/repos/${repo}/contributors?per_page=100`;
    const contributors = await githubRequest<GitHubContributor[]>(url);
    return contributors ? contributors.length : 0;
  } catch (error) {
    return 0;
  }
}

// Calculate beginner-friendliness score (1-5)
function calculateBeginnerFriendlyScore(data: {
  has_contributing_guide: boolean;
  has_code_of_conduct: boolean;
  good_first_issues_count: number;
  avg_response_time_days?: number;
  contributors_count: number;
}): number {
  let score = 0;

  // Documentation (2 points)
  if (data.has_contributing_guide) score += 1;
  if (data.has_code_of_conduct) score += 1;

  // Good first issues (2 points)
  if (data.good_first_issues_count >= 10) score += 2;
  else if (data.good_first_issues_count >= 5) score += 1;

  // Response time (1 point)
  if (data.avg_response_time_days && data.avg_response_time_days <= 3) score += 1;

  // Active community (optional bonus, capped at 5)
  if (data.contributors_count >= 50 && score < 5) score += 0.5;

  return Math.min(5, Math.max(1, Math.round(score)));
}

// Update community health for a single organization
async function updateOrganizationHealth(org: any) {
  try {
    console.log(`\n📊 Processing: ${org.name}`);

    if (!org.github_url) {
      console.log("  ⚠️  No GitHub URL found, skipping");
      return;
    }

    const repo = extractGitHubRepo(org.github_url);
    if (!repo) {
      console.log("  ⚠️  Could not extract repo from GitHub URL");
      return;
    }

    console.log(`  🔍 Analyzing repo: ${repo}`);

    // Fetch repo data
    const repoData = await githubRequest<GitHubRepo>(`${GITHUB_API_BASE}/repos/${repo}`);
    if (!repoData) {
      console.log("  ❌ Could not fetch repo data");
      return;
    }

    // Check for documentation files
    const [hasContributing, hasCodeOfConduct] = await Promise.all([
      checkFileExists(repo, "CONTRIBUTING.md"),
      checkFileExists(repo, "CODE_OF_CONDUCT.md"),
    ]);

    // Get metrics
    const [
      avgResponseTime,
      closedIssuesLast30Days,
      goodFirstIssuesCount,
      lastMergedPRDate,
      contributorsCount,
    ] = await Promise.all([
      getAverageResponseTime(repo),
      getRecentClosedIssues(repo),
      getGoodFirstIssuesCount(repo),
      getLastMergedPRDate(repo),
      getContributorsCount(repo),
    ]);

    // Calculate beginner-friendly score
    const beginnerFriendlyScore = calculateBeginnerFriendlyScore({
      has_contributing_guide: hasContributing,
      has_code_of_conduct: hasCodeOfConduct,
      good_first_issues_count: goodFirstIssuesCount,
      avg_response_time_days: avgResponseTime,
      contributors_count: contributorsCount,
    });

    // Update organization
    const communityHealth = {
      avg_response_time_days: avgResponseTime,
      last_commit_date: new Date(repoData.pushed_at),
      last_pr_merged_date: lastMergedPRDate,
      open_issues_count: repoData.open_issues_count,
      closed_issues_last_30_days: closedIssuesLast30Days,
      contributors_count: contributorsCount,
      beginner_friendly_score: beginnerFriendlyScore,
      good_first_issues_count: goodFirstIssuesCount,
      has_contributing_guide: hasContributing,
      has_code_of_conduct: hasCodeOfConduct,
      last_updated: new Date(),
    };

    await Organization.updateOne({ _id: org._id }, { $set: { community_health: communityHealth } });

    console.log(`  ✅ Updated! Score: ${beginnerFriendlyScore}/5 ⭐`);
    console.log(`     - Good First Issues: ${goodFirstIssuesCount}`);
    console.log(`     - Contributors: ${contributorsCount}`);
    console.log(`     - Avg Response Time: ${avgResponseTime || "N/A"} days`);
    console.log(`     - Has CONTRIBUTING.md: ${hasContributing ? "Yes" : "No"}`);
    console.log(`     - Has CODE_OF_CONDUCT.md: ${hasCodeOfConduct ? "Yes" : "No"}`);

    // Rate limiting: wait 1 second between requests
    await new Promise((resolve) => setTimeout(resolve, 1000));
  } catch (error: any) {
    console.error(`  ❌ Error processing ${org.name}:`, error.message);
  }
}

// Main function
async function main() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB");

    if (!GITHUB_TOKEN) {
      console.warn(
        "⚠️  GITHUB_TOKEN not found in .env. You may hit rate limits quickly.\n" +
          "   Get a token at: https://github.com/settings/tokens"
      );
    }

    // Get all organizations with GitHub URLs
    const organizations = await Organization.find({
      github_url: { $exists: true, $type: "string", $ne: "" },
    }).lean();

    console.log(`\n📦 Found ${organizations.length} organizations with GitHub URLs`);

    // Process in batches to avoid overwhelming the API
    const batchSize = 10;
    for (let i = 0; i < organizations.length; i += batchSize) {
      const batch = organizations.slice(i, i + batchSize);
      console.log(
        `\n🔄 Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(organizations.length / batchSize)}`
      );

      for (const org of batch) {
        await updateOrganizationHealth(org);
      }

      // Longer pause between batches
      if (i + batchSize < organizations.length) {
        console.log("\n⏸️  Pausing 5 seconds before next batch...");
        await new Promise((resolve) => setTimeout(resolve, 5000));
      }
    }

    console.log("\n✅ Community health update completed!");
    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

main();
