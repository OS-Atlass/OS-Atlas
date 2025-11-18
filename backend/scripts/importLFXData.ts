import dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../models/Organization.js";
import axios from "axios";
import slugify from "slugify";

dotenv.config();

const LFX_API_BASE = "https://api.mentorship.lfx.linuxfoundation.org";

interface LFXProjectResponse {
  projectId: string;
  name: string;
  industry: string;
  description: string;
  apprenticeNeeds: {
    skills: string[];
  };
  repoLink: string;
  websiteUrl: string;
  logoUrl: string;
  createdOn: string;
  amountRaised: number;
}

interface LFXOrganization {
  id: string;
  name: string;
  logoUrl: string;
  description: string;
  skills: string[];
}

interface LFXProject {
  id: string;
  lfxProjectId: string;
  name: string;
  description: string;
  industry: string[];
  skills: string[];
  programYear: number;
  programTerm: string;
  repository: string;
  website: string;
  amountRaised: number;
  organizationId: string;
}

// Helper function to extract GitHub URL
function extractGitHubUrl(url: string): string | null {
  if (!url) return null;

  // Check if it's already a GitHub URL
  const githubMatch = url.match(/github\.com[/:]([^/]+)\/([^/]+)/);
  if (githubMatch) {
    return `https://github.com/${githubMatch[1]}/${githubMatch[2]}`;
  }

  return null;
}

// Get term from month
function getTermFromMonth(month: number): string {
  if (month >= 9) return "Term 1";
  if (month >= 6) return "Term 3";
  if (month >= 3) return "Term 2";
  return "Term 1";
}

// Parse year and term from createdOn date
function parseYearAndTerm(createdOn: string): { year: number; term: string } {
  try {
    if (!createdOn || createdOn.trim() === "") {
      throw new Error("Empty date");
    }

    const date = new Date(createdOn);

    // Check if date is valid
    if (isNaN(date.getTime())) {
      throw new Error("Invalid date");
    }

    const year = date.getFullYear();
    const month = date.getMonth() + 1; // JavaScript months are 0-indexed

    // Validate year is reasonable (between 2010 and 2030)
    if (year < 2010 || year > 2030) {
      throw new Error("Year out of range");
    }

    let programYear = year;
    const term = getTermFromMonth(month);

    // If created in Q4 (Oct-Dec), it's for next year's Term 1
    if (month >= 10) {
      programYear = year + 1;
    }

    return { year: programYear, term };
  } catch (error) {
    // Default to current year if parsing fails
    const currentYear = new Date().getFullYear();
    console.log(`⚠️  Could not parse date "${createdOn}", using ${currentYear}`);
    return { year: currentYear, term: "Term 1" };
  }
}

// Fetch all projects from LFX API with pagination
async function fetchAllLFXProjects(): Promise<LFXProjectResponse[]> {
  const allProjects: LFXProjectResponse[] = [];
  let nextPageKey: string | null = null;
  let page = 1;

  do {
    try {
      const url: string = nextPageKey
        ? `${LFX_API_BASE}/projects?nextPageKey=${encodeURIComponent(nextPageKey)}`
        : `${LFX_API_BASE}/projects`;

      console.log(`📄 Fetching page ${page}...`);

      const response = await axios.get<{
        projects?: LFXProjectResponse[];
        nextPageKey?: string;
      }>(url, {
        timeout: 30000,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
      });

      if (response.data && response.data.projects) {
        allProjects.push(...response.data.projects);
        nextPageKey = response.data.nextPageKey || null;
        console.log(
          `✅ Fetched ${response.data.projects.length} projects (Total: ${allProjects.length})`
        );
        page++;

        // Small delay to avoid rate limiting
        await new Promise((resolve) => setTimeout(resolve, 1000));
      } else {
        break;
      }
    } catch (error: any) {
      console.error(`❌ Error fetching page ${page}:`, error.message);
      break;
    }
  } while (nextPageKey);

  return allProjects;
}

// Extract organization name from project name
// Based on LFX backend logic: tries ":", then "-", then matches against known orgs
function extractOrgName(projectName: string, knownOrgs: string[] = []): string {
  // Try common patterns: "Org: Project", "Org - Project"
  if (projectName.includes(":")) {
    const orgName = projectName.split(":")[0].trim();
    if (orgName.length > 0 && orgName.length < 100) {
      return orgName;
    }
  }

  // Handle "Org - Project" pattern (but be careful with single-word orgs)
  if (projectName.includes(" - ")) {
    const parts = projectName.split(" - ");
    if (parts.length > 1) {
      const orgName = parts[0].trim();
      // Check if it looks like an organization name (not too short, not too long)
      if (orgName.length > 2 && orgName.length < 100) {
        // Check if it matches a known org
        for (const knownOrg of knownOrgs) {
          if (
            orgName.toLowerCase().includes(knownOrg.toLowerCase()) ||
            knownOrg.toLowerCase().includes(orgName.toLowerCase())
          ) {
            return knownOrg;
          }
        }
        return orgName;
      }
    }
  }

  // Handle single dash (might be part of org name like "CNCF - Kubernetes")
  if (projectName.includes("-") && !projectName.includes(" - ")) {
    const parts = projectName.split("-");
    if (parts.length > 1) {
      const orgName = parts[0].trim();
      // Only use if it's a known org indicator or matches known orgs
      const orgIndicators = ["CNCF", "LF", "Linux", "Open", "Apache", "Eclipse", "Kubernetes", "CCC"];
      if (orgIndicators.some(ind => orgName.toUpperCase().startsWith(ind)) || orgName.length > 5) {
        for (const knownOrg of knownOrgs) {
          if (
            orgName.toLowerCase().includes(knownOrg.toLowerCase()) ||
            knownOrg.toLowerCase().includes(orgName.toLowerCase())
          ) {
            return knownOrg;
          }
        }
        if (orgName.length > 2 && orgName.length < 100) {
          return orgName;
        }
      }
    }
  }

  // Try to find in known organizations
  for (const knownOrg of knownOrgs) {
    if (projectName.toLowerCase().includes(knownOrg.toLowerCase())) {
      return knownOrg;
    }
  }

  // If no clear separator, try to extract meaningful org name
  // Common patterns: "Project Name", "Organization Project", etc.
  const words = projectName.split(" ");

  // If it starts with common org indicators, take first 2-3 words
  if (words.length > 2) {
    // Check for common prefixes that indicate organization
    const orgIndicators = ["CNCF", "LF", "Linux", "Open", "Apache", "Eclipse", "Kubernetes", "CCC"];
    for (const indicator of orgIndicators) {
      if (projectName.toUpperCase().startsWith(indicator)) {
        // Take words until we hit a verb or project indicator
        const projectIndicators = [
          "project",
          "internship",
          "mentorship",
          "bug",
          "fixing",
          "development",
          "adding",
          "analysis",
          "bringing",
          "basic",
        ];
        let orgWords: string[] = [];
        for (let i = 0; i < Math.min(words.length, 5); i++) {
          const wordLower = words[i].toLowerCase();
          if (projectIndicators.includes(wordLower) && i > 0) {
            break;
          }
          orgWords.push(words[i]);
        }
        if (orgWords.length > 0) {
          const extracted = orgWords.join(" ");
          // Don't return incomplete names (ending with "of", "the", "and", etc.)
          const incompleteEndings = [" of", " the", " and", " 2", " a", " an"];
          if (!incompleteEndings.some(ending => extracted.toLowerCase().endsWith(ending.toLowerCase()))) {
            return extracted;
          }
        }
      }
    }

    // Default: take first 2-3 words if name is long, but avoid incomplete names
    if (words.length > 4) {
      const extracted = words.slice(0, 3).join(" ");
      const incompleteEndings = [" of", " the", " and", " 2", " a", " an"];
      if (!incompleteEndings.some(ending => extracted.toLowerCase().endsWith(ending.toLowerCase()))) {
        return extracted;
      }
      // If it ends with incomplete word, try to get more context
      if (words.length > 5) {
        return words.slice(0, 4).join(" ");
      }
    }
  }

  // Last resort: return full project name if it's short enough
  if (projectName.length < 50) {
    return projectName;
  }

  // If name is too long, take first few words
  return words.slice(0, 3).join(" ");
}

async function importLFXData() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB");

    console.log("📊 Starting LFX Data Import...");
    console.log("🔍 Fetching all projects from LFX API...\n");

    // Fetch all projects from LFX API
    const lfxProjects = await fetchAllLFXProjects();

    if (lfxProjects.length === 0) {
      console.log("⚠️  No projects found. Exiting.");
      process.exit(1);
    }

    console.log(`\n✅ Fetched ${lfxProjects.length} projects from LFX API`);
    console.log("📊 Processing and importing data...\n");

    // Process projects and import
    await importLFXProjectsFromData(lfxProjects);
  } catch (error: any) {
    console.error("❌ Error importing LFX data:", error);
    process.exit(1);
  }
}

// Process and import LFX projects from fetched data
async function importLFXProjectsFromData(lfxProjects: LFXProjectResponse[]) {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB");

    console.log(`📊 Processing ${lfxProjects.length} LFX projects...`);

    const organizationsMap = new Map<
      string,
      {
        name: string;
        logoUrl?: string;
        description: string;
        skills: Set<string>;
        industries: Set<string>;
        projects: Array<{
          lfxProjectId: string;
          name: string;
          description: string;
          industry: string[];
          skills: string[];
          programYear: number;
          programTerm: string;
          repository: string;
          website: string;
          amountRaised: number;
        }>;
      }
    >();

    // Build list of known organizations as we process
    const knownOrgNames = new Set<string>();

    // Process all projects
    for (let i = 0; i < lfxProjects.length; i++) {
      const projectData = lfxProjects[i];

      if (i % 50 === 0) {
        console.log(`\n[${i + 1}/${lfxProjects.length}] Processing projects...`);
      }

      // Extract org name, using known orgs for better matching
      const orgName = extractOrgName(projectData.name, Array.from(knownOrgNames));
      knownOrgNames.add(orgName);
      const { year, term } = parseYearAndTerm(projectData.createdOn);

      if (!organizationsMap.has(orgName)) {
        organizationsMap.set(orgName, {
          name: orgName,
          logoUrl: projectData.logoUrl,
          description: projectData.description || "",
          skills: new Set<string>(),
          industries: new Set<string>(),
          projects: [],
        });
      }

      const org = organizationsMap.get(orgName)!;

      // Add skills
      if (projectData.apprenticeNeeds && projectData.apprenticeNeeds.skills) {
        projectData.apprenticeNeeds.skills.forEach((skill) => {
          if (skill && skill.trim()) {
            org.skills.add(skill.trim().toLowerCase());
          }
        });
      }

      // Add industry
      if (projectData.industry) {
        const industries = projectData.industry.split(",").map((i) => i.trim());
        industries.forEach((ind) => org.industries.add(ind));
      }

      // Add project
      org.projects.push({
        lfxProjectId: projectData.projectId,
        name: projectData.name,
        description: projectData.description || "",
        industry: projectData.industry ? projectData.industry.split(",").map((i) => i.trim()) : [],
        skills: projectData.apprenticeNeeds?.skills?.map((s) => s.trim().toLowerCase()) || [],
        programYear: year,
        programTerm: term,
        repository: projectData.repoLink || "",
        website: projectData.websiteUrl || "",
        amountRaised: projectData.amountRaised || 0,
      });
    }

    console.log(`\n📊 Found ${organizationsMap.size} organizations`);
    console.log("💾 Importing to MongoDB...");

    const usedSlugs = new Set<string>();

    for (const [orgName, orgData] of organizationsMap.entries()) {
      // Generate unique slug
      let baseSlug = slugify(orgName, { lower: true, strict: true });
      let uniqueSlug = baseSlug;
      let counter = 1;
      while (usedSlugs.has(uniqueSlug)) {
        uniqueSlug = `${baseSlug}-${counter}`;
        counter++;
      }
      usedSlugs.add(uniqueSlug);

      // Extract GitHub URL from repository (try all projects)
      let githubUrl: string | null = null;
      for (const proj of orgData.projects) {
        const url = extractGitHubUrl(proj.repository);
        if (url) {
          githubUrl = url;
          break;
        }
      }

      // Determine category from industries
      const industries = Array.from(orgData.industries);
      const category = industries.length > 0 ? industries[0] : "Other";

      // Group projects by year (filter out invalid years)
      const projectsByYear: Record<number, typeof orgData.projects> = {};
      orgData.projects.forEach((proj) => {
        // Validate year is a valid number
        if (isNaN(proj.programYear) || proj.programYear < 2010 || proj.programYear > 2030) {
          console.log(`⚠️  Skipping project "${proj.name}" with invalid year: ${proj.programYear}`);
          return;
        }

        if (!projectsByYear[proj.programYear]) {
          projectsByYear[proj.programYear] = [];
        }
        projectsByYear[proj.programYear].push(proj);
      });

      const years = Object.keys(projectsByYear)
        .map(Number)
        .filter((y) => !isNaN(y) && y >= 2010 && y <= 2030)
        .sort((a, b) => b - a);

      if (years.length === 0) {
        console.log(`⚠️  Skipping organization "${orgName}" - no valid years found`);
        continue;
      }

      // Check if organization exists
      let existingOrg = await Organization.findOne({ slug: uniqueSlug });
      if (!existingOrg) {
        // Escape special regex characters in organization name
        const escapedOrgName = orgName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        existingOrg = await Organization.findOne({
          name: { $regex: new RegExp(`^${escapedOrgName}$`, "i") },
        });
      }

      const yearData: Record<number, any> = {};
      years.forEach((year) => {
        const yearProjects = projectsByYear[year];
        if (yearProjects && yearProjects.length > 0) {
          yearData[year] = {
            projects_url: `https://mentorship.lfx.linuxfoundation.org/project/${yearProjects[0]?.lfxProjectId || ""}`,
            num_projects: yearProjects.length,
            projects: yearProjects.map((p) => ({
              title: p.name,
              description: p.description || p.name,
              code_url: p.repository || undefined,
              project_url: `https://mentorship.lfx.linuxfoundation.org/project/${p.lfxProjectId}`,
            })),
          };
        }
      });

      if (existingOrg) {
        // Update existing organization
        let lfxParticipation = existingOrg.participation.find((p) => p.program === "LFX");

        if (lfxParticipation) {
          // Merge years
          years.forEach((year) => {
            if (!lfxParticipation!.years.includes(year)) {
              lfxParticipation!.years.push(year);
            }
          });
          lfxParticipation.years.sort((a, b) => b - a);

          // Update year data
          if (!lfxParticipation.yearData) {
            lfxParticipation.yearData = {};
          }
          Object.assign(lfxParticipation.yearData, yearData);
        } else {
          existingOrg.participation.push({
            program: "LFX",
            years: years,
            yearData: yearData,
          });
        }

        // Update other fields
        if (orgData.logoUrl && !existingOrg.image_url) {
          existingOrg.image_url = orgData.logoUrl;
        }
        if (orgData.description && !existingOrg.description) {
          existingOrg.description = orgData.description;
        }
        if (githubUrl && !existingOrg.github_url) {
          existingOrg.github_url = githubUrl;
        }

        existingOrg.technologies = [
          ...new Set([...existingOrg.technologies, ...Array.from(orgData.skills)]),
        ];

        await existingOrg.save();
        console.log(
          `✅ Updated: ${orgName} (${years.length} years, ${orgData.projects.length} projects)`
        );
      } else {
        // Create new organization
        const newOrg = new Organization({
          name: orgName,
          slug: uniqueSlug,
          url: orgData.projects[0]?.website || `https://mentorship.lfx.linuxfoundation.org`,
          image_url: orgData.logoUrl,
          image_background_color: undefined,
          description: orgData.description || `${orgName} participates in LFX Mentorship program.`,
          category: category,
          topics: industries.slice(0, 10), // Use industries as topics
          technologies: Array.from(orgData.skills),
          participation: [
            {
              program: "LFX",
              years: years,
              yearData: yearData,
            },
          ],
          github_url: githubUrl,
        });

        await newOrg.save();
        console.log(
          `✅ Created: ${orgName} (${years.length} years, ${orgData.projects.length} projects)`
        );
      }
    }

    console.log("\n✅ Successfully imported LFX data!");
    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error importing LFX data:", error);
    process.exit(1);
  }
}

// Main function - always fetch from API
importLFXData();
