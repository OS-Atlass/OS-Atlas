import { Octokit } from "@octokit/rest";

export interface CreateIssueParams {
  title: string;
  body: string;
  labels?: string[];
  assignees?: string[];
}

export interface GitHubIssueResponse {
  number: number;
  html_url: string;
  id: number;
  state: string;
}

class GitHubIssueService {
  private octokit: Octokit | null = null;
  private owner: string;
  private repo: string;
  private isEnabled: boolean = false;

  constructor() {
    const token = process.env.GITHUB_TOKEN;
    this.owner = process.env.GITHUB_REPO_OWNER || "your-org";
    this.repo = process.env.GITHUB_REPO_NAME || "OS-Atlas";

    if (!token) {
      console.warn("⚠️  GITHUB_TOKEN environment variable is not set!");
      console.warn("   GitHub issue creation will be disabled.");
      console.warn("   To enable GitHub integration, set GITHUB_TOKEN in your .env file");
      this.isEnabled = false;
      return;
    }

    try {
      this.octokit = new Octokit({
        auth: token,
      });
      this.isEnabled = true;

      console.log(`🔧 GitHub Service initialized:`);
      console.log(`   Repository: ${this.owner}/${this.repo}`);
      console.log(`   Token: ${token.substring(0, 8)}...`);
    } catch (error) {
      console.error("❌ Failed to initialize GitHub service:", error);
      this.isEnabled = false;
    }
  }

  /**
   * Create a new GitHub issue for a bug report
   */
  async createBugReportIssue(params: CreateIssueParams): Promise<GitHubIssueResponse> {
    if (!this.isEnabled || !this.octokit) {
      console.warn("⚠️  GitHub service is not enabled. Skipping issue creation.");
      throw new Error(
        "GitHub service is not configured. Please set GITHUB_TOKEN environment variable."
      );
    }

    try {
      console.log(`🚀 Creating GitHub issue:`);
      console.log(`   Repository: ${this.owner}/${this.repo}`);
      console.log(`   Title: ${params.title}`);
      console.log(`   Labels: ${[...(params.labels || []), "bug", "user-reported"].join(", ")}`);

      const response = await this.octokit.rest.issues.create({
        owner: this.owner,
        repo: this.repo,
        title: params.title,
        body: params.body,
        labels: [...(params.labels || []), "bug", "user-reported"],
        assignees: params.assignees || [],
      });

      console.log(`✅ GitHub issue created successfully:`);
      console.log(`   Issue #${response.data.number}: ${response.data.html_url}`);

      return {
        number: response.data.number,
        html_url: response.data.html_url,
        id: response.data.id,
        state: response.data.state,
      };
    } catch (error) {
      console.error("❌ Error creating GitHub issue:", error);
      if (error instanceof Error) {
        console.error("   Error message:", error.message);
      }
      throw new Error(
        `Failed to create GitHub issue: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  /**
   * Update an existing GitHub issue
   */
  async updateIssue(
    issueNumber: number,
    updates: {
      title?: string;
      body?: string;
      state?: "open" | "closed";
      labels?: string[];
    }
  ): Promise<GitHubIssueResponse> {
    if (!this.isEnabled || !this.octokit) {
      console.warn("⚠️  GitHub service is not enabled. Skipping issue update.");
      throw new Error("GitHub service is not configured");
    }

    try {
      const response = await this.octokit.rest.issues.update({
        owner: this.owner,
        repo: this.repo,
        issue_number: issueNumber,
        ...updates,
      });

      return {
        number: response.data.number,
        html_url: response.data.html_url,
        id: response.data.id,
        state: response.data.state,
      };
    } catch (error) {
      console.error("Error updating GitHub issue:", error);
      throw new Error("Failed to update GitHub issue");
    }
  }

  /**
   * Add a comment to an existing GitHub issue
   */
  async addComment(issueNumber: number, body: string): Promise<void> {
    if (!this.isEnabled || !this.octokit) {
      console.warn("⚠️  GitHub service is not enabled. Skipping comment addition.");
      return;
    }

    try {
      await this.octokit.rest.issues.createComment({
        owner: this.owner,
        repo: this.repo,
        issue_number: issueNumber,
        body,
      });
    } catch (error) {
      console.error("Error adding comment to GitHub issue:", error);
      throw new Error("Failed to add comment to GitHub issue");
    }
  }

  /**
   * Close a GitHub issue
   */
  async closeIssue(issueNumber: number, reason?: string): Promise<GitHubIssueResponse> {
    if (!this.isEnabled || !this.octokit) {
      console.warn("⚠️  GitHub service is not enabled. Skipping issue closure.");
      throw new Error("GitHub service is not configured");
    }

    try {
      // Add closing comment if reason provided
      if (reason) {
        await this.addComment(issueNumber, `**Issue closed by admin:** ${reason}`);
      }

      const response = await this.octokit.rest.issues.update({
        owner: this.owner,
        repo: this.repo,
        issue_number: issueNumber,
        state: "closed",
      });

      return {
        number: response.data.number,
        html_url: response.data.html_url,
        id: response.data.id,
        state: response.data.state,
      };
    } catch (error) {
      console.error("Error closing GitHub issue:", error);
      throw new Error("Failed to close GitHub issue");
    }
  }

  /**
   * Format bug report data into GitHub issue body
   */
  formatBugReportBody(bugReport: {
    description: string;
    stepsToReproduce?: string;
    expectedBehavior?: string;
    actualBehavior?: string;
    browserInfo?: string;
    osInfo?: string;
    priority: string;
    category: string;
    userInfo: {
      username: string;
      email: string;
    };
  }): string {
    let body = `## Bug Report\n\n`;
    body += `**Reported by:** @${bugReport.userInfo.username} (${bugReport.userInfo.email})\n`;
    body += `**Priority:** ${bugReport.priority}\n`;
    body += `**Category:** ${bugReport.category}\n\n`;

    body += `### Description\n${bugReport.description}\n\n`;

    if (bugReport.stepsToReproduce) {
      body += `### Steps to Reproduce\n${bugReport.stepsToReproduce}\n\n`;
    }

    if (bugReport.expectedBehavior) {
      body += `### Expected Behavior\n${bugReport.expectedBehavior}\n\n`;
    }

    if (bugReport.actualBehavior) {
      body += `### Actual Behavior\n${bugReport.actualBehavior}\n\n`;
    }

    if (bugReport.browserInfo || bugReport.osInfo) {
      body += `### Environment\n`;
      if (bugReport.browserInfo) {
        body += `**Browser:** ${bugReport.browserInfo}\n`;
      }
      if (bugReport.osInfo) {
        body += `**OS:** ${bugReport.osInfo}\n`;
      }
      body += `\n`;
    }

    body += `---\n*This issue was automatically created from a user bug report.*`;

    return body;
  }
}

export default new GitHubIssueService();
