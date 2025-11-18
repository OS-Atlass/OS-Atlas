import dotenv from "dotenv";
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

async function convertSQLToMongoDB() {
  try {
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

    console.log(`✅ Parsed ${sqlOrgs.length} organizations\n`);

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

    // Group projects by organization ID
    const projectsByOrgId = new Map<number, SQLProject[]>();
    projects.forEach((project) => {
      if (!projectsByOrgId.has(project.organizationid)) {
        projectsByOrgId.set(project.organizationid, []);
      }
      projectsByOrgId.get(project.organizationid)!.push(project);
    });

    console.log("💾 Converting to MongoDB format...\n");

    const mongoDocuments: any[] = [];
    const usedSlugs = new Set<string>();

    // Convert each organization
    for (const org of sqlOrgs) {
      const orgProjects = projectsByOrgId.get(org.id) || [];

      // Generate unique slug
      let baseSlug = slugify(org.name, { lower: true, strict: true });
      if (!baseSlug || baseSlug.length === 0) {
        baseSlug = `org-${org.id}`;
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

      // Create MongoDB document
      const mongoDoc = {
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
        github_url: githubUrl || undefined,
        irc_channel: "",
        contact_email: "",
        mailing_list: "",
        twitter_url: "",
        blog_url: "",
        communication_channels: [],
        contribution_types: [],
        eligibility: [],
        project_scope: {},
        community_health: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mongoDocuments.push(mongoDoc);
    }

    // Write to JSON file
    const outputPath = path.join(__dirname, "../sql/organizations_mongodb.json");
    fs.writeFileSync(outputPath, JSON.stringify(mongoDocuments, null, 2));
    console.log(`✅ Converted ${mongoDocuments.length} organizations to MongoDB format`);
    console.log(`📄 Output file: ${outputPath}\n`);

    // Also create MongoDB insert script
    const insertScript = mongoDocuments.map((doc, index) => {
      return `db.organizations.insertOne(${JSON.stringify(doc, null, 2)});`;
    }).join("\n\n");

    const scriptPath = path.join(__dirname, "../sql/organizations_mongodb_insert.js");
    fs.writeFileSync(scriptPath, insertScript);
    console.log(`📄 MongoDB insert script: ${scriptPath}\n`);

    // Create summary
    console.log("📊 Summary:");
    console.log(`   - Total organizations: ${mongoDocuments.length}`);
    console.log(`   - Organizations with projects: ${mongoDocuments.filter(d => d.participation[0].yearData && Object.keys(d.participation[0].yearData).length > 0 && Object.values(d.participation[0].yearData)[0].num_projects > 0).length}`);
    console.log(`   - Organizations without projects: ${mongoDocuments.filter(d => !d.participation[0].yearData || Object.keys(d.participation[0].yearData).length === 0 || Object.values(d.participation[0].yearData)[0].num_projects === 0).length}`);
    
    // List all organization names
    console.log("\n📋 All Organizations from SQL backup:");
    mongoDocuments.forEach((doc, index) => {
      const years = doc.participation[0].years;
      const projectCount = doc.participation[0].yearData 
        ? Object.values(doc.participation[0].yearData).reduce((sum: number, yd: any) => sum + (yd.num_projects || 0), 0)
        : 0;
      console.log(`   ${index + 1}. ${doc.name} (${years.length} years, ${projectCount} projects)`);
    });

    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error converting SQL to MongoDB:", error);
    process.exit(1);
  }
}

convertSQLToMongoDB();

