import dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../models/Organization.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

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
        } else if (col === "id") {
          value = parseInt(value, 10);
        }

        obj[col] = value;
      });
      results.push(obj as T);
    }
  }

  return results;
}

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

async function listMissingOrgs() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB\n");

    // Read SQL file
    const sqlFilePath = path.join(__dirname, "../sql/backup.sql");
    const sqlContent = fs.readFileSync(sqlFilePath, "utf-8");
    const lines = sqlContent.split("\n");

    // Find organizations section
    let orgStartIdx = -1;
    let orgEndIdx = -1;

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
        break;
      }
    }

    const orgLines = lines.slice(orgStartIdx, orgEndIdx);
    const sqlOrgs = parseCopyData<SQLOrg>(orgLines, [
      "id",
      "name",
      "logo",
      "description",
      "skills",
    ]);

    // Get all LFX organizations from MongoDB
    const mongoOrgs = await Organization.find({
      "participation.program": "LFX",
    })
      .select("name slug")
      .lean();

    const sqlOrgNames = new Set(sqlOrgs.map(org => org.name.trim().toLowerCase()));
    const mongoOrgNames = new Set(mongoOrgs.map(org => org.name.trim().toLowerCase()));

    // Find organizations in MongoDB that are NOT in SQL backup
    const additionalOrgs = mongoOrgs.filter(org => {
      const name = org.name.trim().toLowerCase();
      return !sqlOrgNames.has(name);
    });

    console.log("=".repeat(60));
    console.log("📊 ORGANIZATION ANALYSIS");
    console.log("=".repeat(60));
    console.log(`\nOrganizations in SQL backup: ${sqlOrgs.length}`);
    console.log(`Organizations in MongoDB (LFX): ${mongoOrgs.length}`);
    console.log(`Additional organizations (not in SQL): ${additionalOrgs.length}\n`);

    if (additionalOrgs.length > 0) {
      console.log("📋 Additional Organizations in MongoDB (from other sources):");
      console.log("-".repeat(60));
      additionalOrgs.forEach((org, index) => {
        console.log(`${index + 1}. ${org.name} (slug: ${org.slug})`);
      });
      console.log("");
    }

    // Check if there are organizations that should be added
    const missingFromSQL = sqlOrgs.filter(org => {
      const name = org.name.trim().toLowerCase();
      return !mongoOrgNames.has(name);
    });

    if (missingFromSQL.length > 0) {
      console.log("❌ Organizations in SQL backup but NOT in MongoDB:");
      console.log("-".repeat(60));
      missingFromSQL.forEach((org, index) => {
        console.log(`${index + 1}. ${org.name} (ID: ${org.id})`);
      });
      console.log("\n💡 To add these, run: npm run import:all:orgs");
    } else {
      console.log("✅ All organizations from SQL backup are in MongoDB!");
    }

    console.log("\n" + "=".repeat(60));
    console.log("💡 HOW TO ADD REMAINING ORGANIZATIONS");
    console.log("=".repeat(60));
    console.log("\n1. If you have more organizations in SQL backup:");
    console.log("   → Run: npm run import:all:orgs");
    console.log("\n2. If you want to import from LFX API:");
    console.log("   → Run: npm run import:lfx");
    console.log("\n3. If you have a JSON file with organizations:");
    console.log("   → Run: npm run import:json:upsert");
    console.log("\n4. To add organizations manually:");
    console.log("   → Use MongoDB Compass or create a script");

    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

listMissingOrgs();

