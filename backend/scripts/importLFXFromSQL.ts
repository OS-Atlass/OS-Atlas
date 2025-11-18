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
    if (!line.trim() || line.trim() === "\\\.") {
      continue; // Skip empty lines and end marker
    }

    // PostgreSQL COPY format uses tab-separated values
    // But we need to handle escaped values and arrays
    const values = parsePostgreSQLRow(line);

    if (values.length === columns.length) {
      const obj: any = {};
      columns.forEach((col, idx) => {
        let value: any = values[idx];

        // Handle NULL
        if (value === "\\N") {
          value = null;
        }
        // Handle arrays (PostgreSQL array format: {value1,value2})
        else if (value && value.startsWith("{") && value.endsWith("}")) {
          const arrayContent = value.slice(1, -1);
          if (arrayContent.trim() === "") {
            value = [];
          } else {
            // Split by comma, but handle quoted strings
            value = arrayContent.split(",").map((v: string) => {
              v = v.trim();
              // Remove quotes if present
              if (
                (v.startsWith('"') && v.endsWith('"')) ||
                (v.startsWith("'") && v.endsWith("'"))
              ) {
                return v.slice(1, -1);
              }
              return v;
            });
          }
        }
        // Handle numeric values
        else if (col === "id" || col === "organizationid" || col === "programyear") {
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
  // PostgreSQL COPY format uses tab-separated values
  // Split by tab, but handle escaped tabs and newlines
  const values: string[] = [];
  const parts = line.split("\t");

  for (const part of parts) {
    // Handle NULL values
    if (part === "\\N") {
      values.push("");
      continue;
    }

    // Unescape common sequences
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

  // Check if it's already a GitHub URL
  const githubMatch = url.match(/github\.com[/:]([^/]+)\/([^/]+)/);
  if (githubMatch) {
    return `https://github.com/${githubMatch[1]}/${githubMatch[2]}`;
  }

  return null;
}

async function importLFXFromSQL() {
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

    // Find organizations section
    let orgStartIdx = -1;
    let orgEndIdx = -1;
    let projectStartIdx = -1;
    let projectEndIdx = -1;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].toLowerCase();
      const trimmed = lines[i].trim();

      if (line.includes("copy") && line.includes("parentorgs")) {
        orgStartIdx = i + 1;
        console.log(`Found parentorgs at line ${i + 1}`);
      } else if (
        orgStartIdx > 0 &&
        orgEndIdx === -1 &&
        (trimmed === "\\." || trimmed === "." || trimmed.startsWith("\\."))
      ) {
        orgEndIdx = i;
        console.log(`Found parentorgs end at line ${i + 1}`);
      } else if (
        line.includes("copy") &&
        line.includes("public.projects") &&
        !line.includes("parentorgs")
      ) {
        projectStartIdx = i + 1;
        console.log(`Found projects at line ${i + 1}`);
      } else if (
        projectStartIdx > 0 &&
        projectEndIdx === -1 &&
        (trimmed === "\\." || trimmed === "." || trimmed.startsWith("\\."))
      ) {
        projectEndIdx = i;
        console.log(`Found projects end at line ${i + 1}`);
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

    console.log("📊 Parsing organizations...");
    const orgLines = lines.slice(orgStartIdx, orgEndIdx);
    const organizations = parseCopyData<SQLOrg>(orgLines, [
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

    console.log(`✅ Parsed ${organizations.length} organizations and ${projects.length} projects`);

    // Group projects by organization
    const orgsMap = new Map<number, SQLOrg>();
    organizations.forEach((org) => {
      orgsMap.set(org.id, org);
    });

    const projectsByOrg = new Map<number, SQLProject[]>();
    projects.forEach((project) => {
      if (!projectsByOrg.has(project.organizationid)) {
        projectsByOrg.set(project.organizationid, []);
      }
      projectsByOrg.get(project.organizationid)!.push(project);
    });

    console.log("\n💾 Importing to MongoDB...");

    const usedSlugs = new Set<string>();

    for (const [orgId, org] of orgsMap.entries()) {
      const orgProjects = projectsByOrg.get(orgId) || [];

      // Process all organizations, even if they have no projects
      // This ensures all organizations from SQL are imported

      // Generate unique slug
      let baseSlug = slugify(org.name, { lower: true, strict: true });
      let uniqueSlug = baseSlug;
      let counter = 1;
      while (usedSlugs.has(uniqueSlug)) {
        uniqueSlug = `${baseSlug}-${counter}`;
        counter++;
      }
      usedSlugs.add(uniqueSlug);

      // Extract GitHub URL from projects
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
      const allSkills = new Set<string>();
      const allIndustries = new Set<string>();

      orgProjects.forEach((proj) => {
        // Validate year
        if (isNaN(proj.programyear) || proj.programyear < 2010 || proj.programyear > 2030) {
          return;
        }

        if (!projectsByYear[proj.programyear]) {
          projectsByYear[proj.programyear] = [];
        }
        projectsByYear[proj.programyear].push(proj);

        // Collect skills
        if (proj.skills && Array.isArray(proj.skills)) {
          proj.skills.forEach((skill) => {
            if (skill && skill.trim()) {
              allSkills.add(skill.trim().toLowerCase());
            }
          });
        }

        // Collect industries
        if (proj.industry && Array.isArray(proj.industry)) {
          proj.industry.forEach((ind) => {
            if (ind && ind.trim()) {
              allIndustries.add(ind.trim());
            }
          });
        }
      });

      // Build year data first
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

      // Import organization even if it has no projects/years
      // This ensures all organizations from SQL are available
      if (years.length === 0) {
        console.log(`ℹ️  ${org.name} has no projects, creating with basic info`);
        // Create with a default year (current year) so it appears in results
        const currentYear = new Date().getFullYear();
        years.push(currentYear);
        yearData[currentYear] = {
          projects_url: `https://mentorship.lfx.linuxfoundation.org`,
          num_projects: 0,
          projects: [],
        };
      }

      // Determine category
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
        console.log(
          `✅ Updated: ${org.name} (${years.length} years, ${orgProjects.length} projects)`
        );
      } else {
        // Create new organization
        const newOrg = new Organization({
          name: org.name,
          slug: uniqueSlug,
          url: orgProjects[0]?.website || `https://mentorship.lfx.linuxfoundation.org`,
          image_url: org.logo || undefined,
          image_background_color: undefined,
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
        console.log(
          `✅ Created: ${org.name} (${years.length} years, ${orgProjects.length} projects)`
        );
      }
    }

    console.log("\n✅ Successfully imported LFX data from SQL file!");
    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error importing LFX data:", error);
    process.exit(1);
  }
}

importLFXFromSQL();
