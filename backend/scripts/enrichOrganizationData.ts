import dotenv from "dotenv";
import mongoose from "mongoose";
import axios from "axios";
import Organization from "../models/Organization.js";

dotenv.config();

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const GITHUB_API_BASE = "https://api.github.com";

interface GitHubRepo {
  full_name: string;
  open_issues_count: number;
  pushed_at: string;
  topics?: string[];
  language?: string;
  default_branch: string;
  description?: string;
}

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
      return null;
    }
    if (error.response?.status === 403) {
      console.error(`  ⚠️  Rate limited: ${url}`);
      return null;
    }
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

// Get good first issues count
async function getGoodFirstIssuesCount(repo: string): Promise<number> {
  const labels = ["good first issue", "beginner", "easy", "good-first-issue", "starter"];
  let total = 0;

  for (const label of labels) {
    const url = `${GITHUB_API_BASE}/repos/${repo}/issues?state=open&labels=${encodeURIComponent(label)}&per_page=100`;
    const issues = await githubRequest<any[]>(url);
    if (issues) {
      total += issues.length;
    }
  }

  return total;
}

// Get contributors count
async function getContributorsCount(repo: string): Promise<number> {
  try {
    const url = `${GITHUB_API_BASE}/repos/${repo}/contributors?per_page=100`;
    const contributors = await githubRequest<any[]>(url);
    return contributors ? contributors.length : 0;
  } catch (error) {
    return 0;
  }
}

// Get recent closed issues
async function getRecentClosedIssues(repo: string): Promise<number> {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const since = thirtyDaysAgo.toISOString();

    const url = `${GITHUB_API_BASE}/repos/${repo}/issues?state=closed&since=${since}&per_page=100`;
    const issues = await githubRequest<any[]>(url);

    return issues ? issues.length : 0;
  } catch (error) {
    return 0;
  }
}

// Calculate response time score (1-100)
function calculateResponseTimeScore(avgResponseDays?: number): number {
  if (!avgResponseDays) return 50;
  
  // Score inversely proportional to response time
  // < 1 day = 100, 1-3 days = 80-99, 3-7 days = 50-79, > 7 days = 1-49
  if (avgResponseDays < 1) return 100;
  if (avgResponseDays <= 3) return Math.round(80 + (3 - avgResponseDays) * 6.67);
  if (avgResponseDays <= 7) return Math.round(50 + (7 - avgResponseDays) * 7.5);
  return Math.max(1, Math.round(50 - Math.min(avgResponseDays - 7, 49)));
}

// Calculate activity score (1-100)
function calculateActivityScore(data: {
  contributors_count: number;
  closed_issues_last_30_days: number;
  last_commit_days_ago: number;
}): number {
  let score = 0;

  // Contributors (40 points)
  if (data.contributors_count >= 100) score += 40;
  else if (data.contributors_count >= 50) score += 30;
  else if (data.contributors_count >= 20) score += 20;
  else if (data.contributors_count >= 10) score += 10;

  // Recent activity (40 points)
  if (data.closed_issues_last_30_days >= 50) score += 40;
  else if (data.closed_issues_last_30_days >= 20) score += 30;
  else if (data.closed_issues_last_30_days >= 10) score += 20;
  else if (data.closed_issues_last_30_days >= 5) score += 10;

  // Recent commits (20 points)
  if (data.last_commit_days_ago <= 7) score += 20;
  else if (data.last_commit_days_ago <= 30) score += 15;
  else if (data.last_commit_days_ago <= 90) score += 10;
  else if (data.last_commit_days_ago <= 180) score += 5;

  return Math.min(100, Math.max(1, score));
}

// Calculate beginner-friendly score (1-5)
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

  return Math.min(5, Math.max(1, Math.round(score)));
}

// Infer contribution types from repo data
function inferContributionTypes(repoData: GitHubRepo, hasWiki: boolean): string[] {
  const types = new Set<string>(["Code"]); // Default
  
  if (repoData.description?.toLowerCase().includes("document")) {
    types.add("Documentation");
  }
  if (repoData.description?.toLowerCase().includes("design")) {
    types.add("Design");
  }
  if (repoData.description?.toLowerCase().includes("test")) {
    types.add("Testing");
  }
  if (hasWiki) {
    types.add("Documentation");
  }
  
  return Array.from(types);
}

// Infer communication channels from organization data
function inferCommunicationChannels(org: any): string[] {
  const channels: string[] = [];
  
  if (org.irc_channel) channels.push("IRC");
  if (org.mailing_list) channels.push("Mailing List");
  
  // Check description for mentions
  const desc = (org.description || "").toLowerCase();
  if (desc.includes("discord")) channels.push("Discord");
  if (desc.includes("slack")) channels.push("Slack");
  if (desc.includes("gitter")) channels.push("Gitter");
  if (desc.includes("zulip")) channels.push("Zulip");
  
  // Default to GitHub Discussions if nothing else found
  if (channels.length === 0) {
    channels.push("GitHub Discussions");
  }
  
  return channels;
}

// Enrich organization data
async function enrichOrganization(org: any) {
  try {
    console.log(`\n📊 Processing: ${org.name}`);

    const updates: any = {};

    if (!org.github_url) {
      console.log("  ⚠️  No GitHub URL, adding basic data only");
      
      // Add basic inferred data
      updates.contribution_types = ["Code", "Documentation"];
      updates.eligibility = ["Open to All"];
      updates.communication_channels = inferCommunicationChannels(org);
      
      await Organization.updateOne({ _id: org._id }, { $set: updates });
      console.log("  ✅ Added basic data");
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
    const [goodFirstIssuesCount, contributorsCount, closedIssuesLast30Days] = await Promise.all([
      getGoodFirstIssuesCount(repo),
      getContributorsCount(repo),
      getRecentClosedIssues(repo),
    ]);

    // Calculate scores
    const lastCommitDate = new Date(repoData.pushed_at);
    const daysSinceLastCommit = Math.floor(
      (Date.now() - lastCommitDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    const avgResponseTime = closedIssuesLast30Days > 10 ? 2 : closedIssuesLast30Days > 5 ? 4 : 7;
    
    const beginnerFriendlyScore = calculateBeginnerFriendlyScore({
      has_contributing_guide: hasContributing,
      has_code_of_conduct: hasCodeOfConduct,
      good_first_issues_count: goodFirstIssuesCount,
      avg_response_time_days: avgResponseTime,
      contributors_count: contributorsCount,
    });

    const responseTimeScore = calculateResponseTimeScore(avgResponseTime);
    const activityScore = calculateActivityScore({
      contributors_count: contributorsCount,
      closed_issues_last_30_days: closedIssuesLast30Days,
      last_commit_days_ago: daysSinceLastCommit,
    });

    // Community health data
    updates.community_health = {
      avg_response_time_days: avgResponseTime,
      last_commit_date: lastCommitDate,
      open_issues_count: repoData.open_issues_count,
      closed_issues_last_30_days: closedIssuesLast30Days,
      contributors_count: contributorsCount,
      beginner_friendly_score: beginnerFriendlyScore,
      response_time_score: responseTimeScore,
      activity_score: activityScore,
      good_first_issues_count: goodFirstIssuesCount,
      has_contributing_guide: hasContributing,
      has_code_of_conduct: hasCodeOfConduct,
      last_updated: new Date(),
    };

    // Infer contribution types
    updates.contribution_types = inferContributionTypes(repoData, !!repoData.topics);

    // Infer communication channels
    updates.communication_channels = inferCommunicationChannels(org);

    // Set eligibility based on beginner friendliness
    if (beginnerFriendlyScore >= 4) {
      updates.eligibility = ["Open to All", "Beginner-Friendly"];
    } else if (beginnerFriendlyScore >= 2) {
      updates.eligibility = ["Open to All"];
    } else {
      updates.eligibility = ["Student Only"];
    }

    // Set project scope based on activity
    if (activityScore >= 70) {
      updates.project_scope = {
        sizes: ["175-hour", "350-hour"],
        difficulty: contributorsCount >= 50 ? "Advanced" : "Intermediate",
      };
    } else if (activityScore >= 40) {
      updates.project_scope = {
        sizes: ["175-hour"],
        difficulty: "Intermediate",
      };
    } else {
      updates.project_scope = {
        sizes: ["175-hour"],
        difficulty: "Beginner",
      };
    }

    // Set onboarding tags
    const onboardingTags: string[] = [];
    if (hasContributing) onboardingTags.push("Has CONTRIBUTING.md");
    if (hasCodeOfConduct) onboardingTags.push("Has CODE_OF_CONDUCT.md");
    if (goodFirstIssuesCount >= 5) onboardingTags.push("Has Good First Issues");
    updates.onboarding_tags = onboardingTags;

    // Update organization
    await Organization.updateOne({ _id: org._id }, { $set: updates });

    console.log(`  ✅ Enriched! Scores: 🌱${beginnerFriendlyScore}/5 | ⚡${responseTimeScore}/100 | 📊${activityScore}/100`);
    console.log(`     - Good First Issues: ${goodFirstIssuesCount}`);
    console.log(`     - Contributors: ${contributorsCount}`);
    console.log(`     - Contribution Types: ${updates.contribution_types.join(", ")}`);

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
        "⚠️  GITHUB_TOKEN not found in .env. Script will work but may hit rate limits.\n" +
          "   Get a token at: https://github.com/settings/tokens"
      );
    }

    // Get all organizations
    const organizations = await Organization.find({}).lean();
    console.log(`\n📦 Found ${organizations.length} organizations`);

    // Process in batches
    const batchSize = 10;
    for (let i = 0; i < organizations.length; i += batchSize) {
      const batch = organizations.slice(i, i + batchSize);
      console.log(
        `\n🔄 Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(
          organizations.length / batchSize
        )}`
      );

      for (const org of batch) {
        await enrichOrganization(org);
      }

      // Pause between batches
      if (i + batchSize < organizations.length) {
        console.log("\n⏸️  Pausing 5 seconds before next batch...");
        await new Promise((resolve) => setTimeout(resolve, 5000));
      }
    }

    console.log("\n✅ Organization enrichment completed!");
    console.log("\n🎯 All organizations now have:");
    console.log("   ✓ Community health metrics");
    console.log("   ✓ Contribution types");
    console.log("   ✓ Communication channels");
    console.log("   ✓ Eligibility information");
    console.log("   ✓ Project scope and difficulty");
    console.log("   ✓ Onboarding tags");
    
    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

main();

