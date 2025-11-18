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

async function importAllOrgsFromSQL() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB\n");

    const sqlFilePath = path.join(__dirname, "../sql/backup.sql");
    console.log(`📖 Reading SQL file: ${sqlFilePath}\n`);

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
        console.log(`📍 Found organizations section at line ${i + 1}`);
      } else if (
        orgStartIdx > 0 &&
        orgEndIdx === -1 &&
        (trimmed === "\\." || trimmed === "." || trimmed.startsWith("\\."))
      ) {
        orgEndIdx = i;
        console.log(`📍 Organizations section ends at line ${i + 1}`);
      } else if (
        line.includes("copy") &&
        line.includes("public.projects") &&
        !line.includes("parentorgs")
      ) {
        projectStartIdx = i + 1;
        console.log(`📍 Found projects section at line ${i + 1}`);
      } else if (
        projectStartIdx > 0 &&
        projectEndIdx === -1 &&
        (trimmed === "\\." || trimmed === "." || trimmed.startsWith("\\."))
      ) {
        projectEndIdx = i;
        console.log(`📍 Projects section ends at line ${i + 1}`);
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

    console.log("\n📊 Parsing organizations from parentorgs table...");
    const orgLines = lines.slice(orgStartIdx, orgEndIdx);
    const sqlOrgs = parseCopyData<SQLOrg>(orgLines, [
      "id",
      "name",
      "logo",
      "description",
      "skills",
    ]);

    console.log(`✅ Parsed ${sqlOrgs.length} organizations from parentorgs table\n`);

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

    console.log(`✅ Parsed ${projects.length} projects\n`);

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

    console.log("💾 Importing ALL organizations to MongoDB...\n");

    const usedSlugs = new Set<string>();
    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;

    // Import ALL organizations from parentorgs table
    for (const [orgId, org] of orgsMap.entries()) {
      const orgProjects = projectsByOrgId.get(orgId) || [];

      // Generate unique slug
      let baseSlug = slugify(org.name, { lower: true, strict: true });
      if (!baseSlug || baseSlug.length === 0) {
        baseSlug = `org-${orgId}`;
      }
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

      // IMPORTANT: Create organization even if it has no projects
      // This ensures ALL organizations from SQL are imported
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
          // Merge years
          years.forEach((year) => {
            if (!lfxParticipation!.years.includes(year)) {
              lfxParticipation!.years.push(year);
            }
          });
          lfxParticipation.years.sort((a, b) => b - a);
          if (!lfxParticipation.yearData) {
            lfxParticipation.yearData = {};
          }
          // Merge year data
          Object.keys(yearData).forEach((yearStr) => {
            const year = parseInt(yearStr, 10);
            if (!lfxParticipation!.yearData[year]) {
              lfxParticipation!.yearData[year] = yearData[year];
            } else {
              // Merge projects
              const existingProjects = lfxParticipation!.yearData[year].projects || [];
              const newProjects = yearData[year].projects || [];
              const projectMap = new Map();
              existingProjects.forEach((p: any) => {
                projectMap.set(p.title, p);
              });
              newProjects.forEach((p: any) => {
                if (!projectMap.has(p.title)) {
                  projectMap.set(p.title, p);
                }
              });
              lfxParticipation!.yearData[year].projects = Array.from(projectMap.values());
              lfxParticipation!.yearData[year].num_projects = lfxParticipation!.yearData[year].projects.length;
            }
          });
        } else {
          existingOrg.participation.push({
            program: "LFX",
            years: years,
            yearData: yearData,
          });
        }

        // Update fields if missing
        if (org.logo && !existingOrg.image_url) {
          existingOrg.image_url = org.logo;
        }
        if (org.description && !existingOrg.description) {
          existingOrg.description = org.description;
        }
        if (githubUrl && !existingOrg.github_url) {
          existingOrg.github_url = githubUrl;
        }

        // Merge technologies
        const existingTechs = new Set(existingOrg.technologies || []);
        Array.from(allSkills).forEach((skill) => {
          existingTechs.add(skill);
        });
        existingOrg.technologies = Array.from(existingTechs);

        await existingOrg.save();
        updatedCount++;
        console.log(`✅ Updated: ${org.name} (${years.length} years, ${orgProjects.length} projects)`);
      } else {
        // Create new organization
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

    console.log(`\n✅ Successfully imported ALL organizations from SQL file!`);
    console.log(`   - Created: ${createdCount} organizations`);
    console.log(`   - Updated: ${updatedCount} organizations`);
    console.log(`   - Total organizations processed: ${sqlOrgs.length}`);
    console.log(`\n📊 Verifying import...\n`);

    // Verify the import
    const totalLFXOrgs = await Organization.countDocuments({
      "participation.program": "LFX",
    });

    console.log(`✅ Total LFX organizations in MongoDB: ${totalLFXOrgs}`);
    
    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error importing organizations:", error);
    process.exit(1);
  }
}

importAllOrgsFromSQL();

