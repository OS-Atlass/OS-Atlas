import dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../models/Organization.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import slugify from "slugify";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface SQLOrg {
  id: number;
  name: string;
  logo: string | null;
  description: string;
  skills: string[];
}

interface SQLProject {
  id: number;
  lfxprojectid: string;
  name: string;
  industry: string[] | null;
  description: string;
  skills: string[];
  programyear: number;
  programterm: string;
  repository: string;
  website: string;
  amountraised: number;
  organizationid: number;
}

// Parse PostgreSQL COPY format data
function parseCopyData<T>(lines: string[], columns: string[]): T[] {
  const results: T[] = [];

  for (const line of lines) {
    if (!line.trim() || line.trim() === "\\.") {
      continue;
    }

    const values = parsePostgreSQLRow(line);

    if (values.length === columns.length) {
      const obj: any = {};
      columns.forEach((col, idx) => {
        let value: any = values[idx];

        if (value === "\\N") {
          value = null;
        } else if (value && value.startsWith("{") && value.endsWith("}")) {
          const arrayContent = value.slice(1, -1);
          if (arrayContent.trim() === "") {
            value = [];
          } else {
            value = arrayContent.split(",").map((v: string) => {
              v = v.trim();
              if (
                (v.startsWith('"') && v.endsWith('"')) ||
                (v.startsWith("'") && v.endsWith("'"))
              ) {
                return v.slice(1, -1);
              }
              return v;
            });
          }
        } else if (col === "id" || col === "organizationid" || col === "programyear") {
          value = parseInt(value, 10);
        } else if (col === "amountraised") {
          value = parseFloat(value);
        }

        obj[col] = value;
      });
      results.push(obj as T);
    }
  }

  return results;
}

// Parse a PostgreSQL COPY format row (tab-separated)
function parsePostgreSQLRow(line: string): string[] {
  const values: string[] = [];
  const parts = line.split("\t");

  for (const part of parts) {
    if (part === "\\N") {
      values.push("");
      continue;
    }

    let value = part
      .replace(/\\n/g, "\n")
      .replace(/\\t/g, "\t")
      .replace(/\\r/g, "\r")
      .replace(/\\\\/g, "\\");

    values.push(value);
  }

  return values;
}

// Extract GitHub URL from repository
function extractGitHubUrl(url: string | null): string | null {
  if (!url) return null;
  const githubMatch = url.match(/github\.com[/:]([^/]+)\/([^/]+)/);
  if (githubMatch) {
    return `https://github.com/${githubMatch[1]}/${githubMatch[2]}`;
  }
  return null;
}

// Extract organization name from project name (improved version)
function extractOrgNameFromProject(projectName: string): string {
  // Try common patterns: "Org: Project", "Org - Project"
  if (projectName.includes(":")) {
    const orgName = projectName.split(":")[0].trim();
    if (orgName.length > 2 && orgName.length < 100) {
      return orgName;
    }
  }

  if (projectName.includes(" - ")) {
    const parts = projectName.split(" - ");
    if (parts.length > 1) {
      const orgName = parts[0].trim();
      if (orgName.length > 2 && orgName.length < 100) {
        return orgName;
      }
    }
  }

  // Handle CNCF - ProjectName pattern
  if (projectName.startsWith("CNCF - ")) {
    return "CNCF";
  }

  // If no clear separator, return the project name (will be handled later)
  return projectName;
}

async function importAllLFXFromSQL() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB");

    const sqlFilePath = path.join(__dirname, "../sql/backup.sql");
    console.log(`📖 Reading SQL file: ${sqlFilePath}`);

    if (!fs.existsSync(sqlFilePath)) {
      console.error(`❌ SQL file not found: ${sqlFilePath}`);
      process.exit(1);
    }

    const sqlContent = fs.readFileSync(sqlFilePath, "utf-8");
    const lines = sqlContent.split("\n");

    // Find organizations and projects sections
    let orgStartIdx = -1;
    let orgEndIdx = -1;
    let projectStartIdx = -1;
    let projectEndIdx = -1;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].toLowerCase();
      const trimmed = lines[i].trim();

      if (line.includes("copy") && line.includes("parentorgs")) {
        orgStartIdx = i + 1;
      } else if (
        orgStartIdx > 0 &&
        orgEndIdx === -1 &&
        (trimmed === "\\." || trimmed === "." || trimmed.startsWith("\\."))
      ) {
        orgEndIdx = i;
      } else if (
        line.includes("copy") &&
        line.includes("public.projects") &&
        !line.includes("parentorgs")
      ) {
        projectStartIdx = i + 1;
      } else if (
        projectStartIdx > 0 &&
        projectEndIdx === -1 &&
        (trimmed === "\\." || trimmed === "." || trimmed.startsWith("\\."))
      ) {
        projectEndIdx = i;
        break;
      }
    }

    if (orgStartIdx === -1 || orgEndIdx === -1) {
      console.error("❌ Could not find organizations data in SQL file");
      process.exit(1);
    }

    if (projectStartIdx === -1 || projectEndIdx === -1) {
      console.error("❌ Could not find projects data in SQL file");
      process.exit(1);
    }

    console.log("📊 Parsing organizations from parentorgs table...");
    const orgLines = lines.slice(orgStartIdx, orgEndIdx);
    const sqlOrgs = parseCopyData<SQLOrg>(orgLines, [
      "id",
      "name",
      "logo",
      "description",
      "skills",
    ]);

    console.log("📊 Parsing projects...");
    const projectLines = lines.slice(projectStartIdx, projectEndIdx);
    const projects = parseCopyData<SQLProject>(projectLines, [
      "id",
      "lfxprojectid",
      "name",
      "industry",
      "description",
      "skills",
      "programyear",
      "programterm",
      "repository",
      "website",
      "amountraised",
      "organizationid",
    ]);

    console.log(`✅ Parsed ${sqlOrgs.length} organizations and ${projects.length} projects\n`);

    // Create a map of organization ID to organization data
    const orgsMap = new Map<number, SQLOrg>();
    sqlOrgs.forEach((org) => {
      orgsMap.set(org.id, org);
    });

    // Group projects by organization ID
    const projectsByOrgId = new Map<number, SQLProject[]>();
    projects.forEach((project) => {
      if (!projectsByOrgId.has(project.organizationid)) {
        projectsByOrgId.set(project.organizationid, []);
      }
      projectsByOrgId.get(project.organizationid)!.push(project);
    });

    // Also extract organizations from project names
    // This handles cases where:
    // 1. Projects have organization IDs that don't exist in parentorgs table
    // 2. Projects have organization names in their project names
    const orgsFromProjects = new Map<string, {
      name: string;
      projects: SQLProject[];
      logo?: string;
      description?: string;
      skills: Set<string>;
      industries: Set<string>;
    }>();

    projects.forEach((project) => {
      // Check if project has organization ID that exists in orgsMap
      if (project.organizationid && orgsMap.has(project.organizationid)) {
        return; // This project is already handled by parentorgs table
      }

      // Extract org name from project name
      const orgName = extractOrgNameFromProject(project.name);
      
      // Skip if name is too long (likely a full project description, not org name)
      if (orgName.length > 100 || orgName === project.name) {
        return;
      }
      
      if (!orgsFromProjects.has(orgName)) {
        orgsFromProjects.set(orgName, {
          name: orgName,
          projects: [],
          skills: new Set<string>(),
          industries: new Set<string>(),
        });
      }

      const org = orgsFromProjects.get(orgName)!;
      org.projects.push(project);
      
      // Collect skills
      if (project.skills && Array.isArray(project.skills)) {
        project.skills.forEach((skill) => {
          if (skill && skill.trim()) {
            org.skills.add(skill.trim().toLowerCase());
          }
        });
      }

      // Collect industries
      if (project.industry && Array.isArray(project.industry)) {
        project.industry.forEach((ind) => {
          if (ind && ind.trim()) {
            org.industries.add(ind.trim());
          }
        });
      }
    });

    console.log(`📊 Found ${orgsFromProjects.size} additional organizations from project names\n`);

    console.log("💾 Importing to MongoDB...\n");

    const usedSlugs = new Set<string>();
    let createdCount = 0;
    let updatedCount = 0;

    // First, import organizations from parentorgs table
    for (const [orgId, org] of orgsMap.entries()) {
      const orgProjects = projectsByOrgId.get(orgId) || [];

      // Generate unique slug
      let baseSlug = slugify(org.name, { lower: true, strict: true });
      let uniqueSlug = baseSlug;
      let counter = 1;
      while (usedSlugs.has(uniqueSlug)) {
        uniqueSlug = `${baseSlug}-${counter}`;
        counter++;
      }
      usedSlugs.add(uniqueSlug);

      // Extract GitHub URL
      let githubUrl: string | null = null;
      for (const proj of orgProjects) {
        const url = extractGitHubUrl(proj.repository);
        if (url) {
          githubUrl = url;
          break;
        }
      }

      // Group projects by year
      const projectsByYear: Record<number, SQLProject[]> = {};
      const allSkills = new Set<string>((org.skills || []).map(s => s.toLowerCase()));
      const allIndustries = new Set<string>();

      orgProjects.forEach((proj) => {
        if (isNaN(proj.programyear) || proj.programyear < 2010 || proj.programyear > 2030) {
          return;
        }

        if (!projectsByYear[proj.programyear]) {
          projectsByYear[proj.programyear] = [];
        }
        projectsByYear[proj.programyear].push(proj);

        if (proj.skills && Array.isArray(proj.skills)) {
          proj.skills.forEach((skill) => {
            if (skill && skill.trim()) {
              allSkills.add(skill.trim().toLowerCase());
            }
          });
        }

        if (proj.industry && Array.isArray(proj.industry)) {
          proj.industry.forEach((ind) => {
            if (ind && ind.trim()) {
              allIndustries.add(ind.trim());
            }
          });
        }
      });

      // Build year data
      const yearData: Record<number, any> = {};
      Object.keys(projectsByYear).forEach((yearStr) => {
        const year = parseInt(yearStr, 10);
        if (!isNaN(year) && year >= 2010 && year <= 2030) {
          const yearProjects = projectsByYear[year];
          if (yearProjects && yearProjects.length > 0) {
            yearData[year] = {
              projects_url: `https://mentorship.lfx.linuxfoundation.org/project/${yearProjects[0]?.lfxprojectid || ""}`,
              num_projects: yearProjects.length,
              projects: yearProjects.map((p) => ({
                title: p.name,
                description: p.description || p.name,
                code_url: p.repository || undefined,
                project_url: `https://mentorship.lfx.linuxfoundation.org/project/${p.lfxprojectid}`,
              })),
            };
          }
        }
      });

      let years = Object.keys(yearData)
        .map(Number)
        .filter((y) => !isNaN(y) && y >= 2010 && y <= 2030)
        .sort((a, b) => b - a);

      // Create with default year if no projects
      if (years.length === 0) {
        const currentYear = new Date().getFullYear();
        years.push(currentYear);
        yearData[currentYear] = {
          projects_url: `https://mentorship.lfx.linuxfoundation.org`,
          num_projects: 0,
          projects: [],
        };
      }

      const industries = Array.from(allIndustries);
      const category = industries.length > 0 ? industries[0] : "Other";

      // Check if organization exists
      let existingOrg = await Organization.findOne({ slug: uniqueSlug });
      if (!existingOrg) {
        existingOrg = await Organization.findOne({
          name: { $regex: new RegExp(`^${org.name}$`, "i") },
        });
      }

      if (existingOrg) {
        // Update existing
        let lfxParticipation = existingOrg.participation.find((p) => p.program === "LFX");

        if (lfxParticipation) {
          years.forEach((year) => {
            if (!lfxParticipation!.years.includes(year)) {
              lfxParticipation!.years.push(year);
            }
          });
          lfxParticipation.years.sort((a, b) => b - a);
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

        if (org.logo && !existingOrg.image_url) {
          existingOrg.image_url = org.logo;
        }
        if (org.description && !existingOrg.description) {
          existingOrg.description = org.description;
        }
        if (githubUrl && !existingOrg.github_url) {
          existingOrg.github_url = githubUrl;
        }

        existingOrg.technologies = [
          ...new Set([...existingOrg.technologies, ...Array.from(allSkills)]),
        ];

        await existingOrg.save();
        updatedCount++;
        console.log(`✅ Updated: ${org.name} (${years.length} years, ${orgProjects.length} projects)`);
      } else {
        // Create new
        const newOrg = new Organization({
          name: org.name,
          slug: uniqueSlug,
          url: orgProjects[0]?.website || `https://mentorship.lfx.linuxfoundation.org`,
          image_url: org.logo || undefined,
          description: org.description || `${org.name} participates in LFX Mentorship program.`,
          category: category,
          topics: industries.slice(0, 10),
          technologies: Array.from(allSkills),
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
        createdCount++;
        console.log(`✅ Created: ${org.name} (${years.length} years, ${orgProjects.length} projects)`);
      }
    }

    // Now import organizations extracted from project names
    for (const [orgName, orgData] of orgsFromProjects.entries()) {
      // Skip if it's a very long name (likely a project name, not org name)
      if (orgName.length > 100) {
        continue;
      }

      // Generate unique slug
      let baseSlug = slugify(orgName, { lower: true, strict: true });
      let uniqueSlug = baseSlug;
      let counter = 1;
      while (usedSlugs.has(uniqueSlug)) {
        uniqueSlug = `${baseSlug}-${counter}`;
        counter++;
      }
      usedSlugs.add(uniqueSlug);

      // Check if already exists
      let existingOrg = await Organization.findOne({ slug: uniqueSlug });
      if (!existingOrg) {
        existingOrg = await Organization.findOne({
          name: { $regex: new RegExp(`^${orgName}$`, "i") },
        });
      }

      if (existingOrg) {
        // Skip if already exists
        continue;
      }

      // Group projects by year
      const projectsByYear: Record<number, SQLProject[]> = {};
      const allIndustries = new Set<string>();

      orgData.projects.forEach((proj) => {
        if (isNaN(proj.programyear) || proj.programyear < 2010 || proj.programyear > 2030) {
          return;
        }

        if (!projectsByYear[proj.programyear]) {
          projectsByYear[proj.programyear] = [];
        }
        projectsByYear[proj.programyear].push(proj);

        if (proj.industry && Array.isArray(proj.industry)) {
          proj.industry.forEach((ind) => {
            if (ind && ind.trim()) {
              allIndustries.add(ind.trim());
            }
          });
        }
      });

      // Build year data
      const yearData: Record<number, any> = {};
      Object.keys(projectsByYear).forEach((yearStr) => {
        const year = parseInt(yearStr, 10);
        if (!isNaN(year) && year >= 2010 && year <= 2030) {
          const yearProjects = projectsByYear[year];
          if (yearProjects && yearProjects.length > 0) {
            yearData[year] = {
              projects_url: `https://mentorship.lfx.linuxfoundation.org/project/${yearProjects[0]?.lfxprojectid || ""}`,
              num_projects: yearProjects.length,
              projects: yearProjects.map((p) => ({
                title: p.name,
                description: p.description || p.name,
                code_url: p.repository || undefined,
                project_url: `https://mentorship.lfx.linuxfoundation.org/project/${p.lfxprojectid}`,
              })),
            };
          }
        }
      });

      let years = Object.keys(yearData)
        .map(Number)
        .filter((y) => !isNaN(y) && y >= 2010 && y <= 2030)
        .sort((a, b) => b - a);

      if (years.length === 0) {
        continue; // Skip if no valid years
      }

      const industries = Array.from(orgData.industries);
      const category = industries.length > 0 ? industries[0] : "Other";

      // Extract GitHub URL
      let githubUrl: string | null = null;
      for (const proj of orgData.projects) {
        const url = extractGitHubUrl(proj.repository);
        if (url) {
          githubUrl = url;
          break;
        }
      }

      // Create new organization
      const newOrg = new Organization({
        name: orgName,
        slug: uniqueSlug,
        url: orgData.projects[0]?.website || `https://mentorship.lfx.linuxfoundation.org`,
        image_url: orgData.logo || undefined,
        description: orgData.description || `${orgName} participates in LFX Mentorship program.`,
        category: category,
        topics: industries.slice(0, 10),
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
      createdCount++;
      console.log(`✅ Created from project: ${orgName} (${years.length} years, ${orgData.projects.length} projects)`);
    }

    console.log(`\n✅ Successfully imported all LFX data from SQL file!`);
    console.log(`   - Created: ${createdCount} organizations`);
    console.log(`   - Updated: ${updatedCount} organizations`);
    console.log(`   - Total organizations processed: ${sqlOrgs.length + orgsFromProjects.size}`);
    
    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error importing LFX data:", error);
    process.exit(1);
  }
}

importAllLFXFromSQL();

