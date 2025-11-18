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

async function verifyAllOrgsImported() {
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

    if (orgStartIdx === -1 || orgEndIdx === -1) {
      console.error("❌ Could not find organizations data in SQL file");
      process.exit(1);
    }

    console.log("📊 Parsing organizations from SQL backup...");
    const orgLines = lines.slice(orgStartIdx, orgEndIdx);
    const sqlOrgs = parseCopyData<SQLOrg>(orgLines, [
      "id",
      "name",
      "logo",
      "description",
      "skills",
    ]);

    console.log(`✅ Found ${sqlOrgs.length} organizations in SQL backup\n`);

    // Get all LFX organizations from MongoDB
    console.log("📊 Fetching LFX organizations from MongoDB...");
    const mongoOrgs = await Organization.find({
      "participation.program": "LFX",
    })
      .select("name slug participation")
      .lean();

    console.log(`✅ Found ${mongoOrgs.length} LFX organizations in MongoDB\n`);

    // Create maps for comparison
    const sqlOrgNames = new Set(sqlOrgs.map(org => org.name.trim().toLowerCase()));
    const mongoOrgNames = new Map<string, any>();
    
    mongoOrgs.forEach(org => {
      const name = org.name.trim().toLowerCase();
      if (!mongoOrgNames.has(name)) {
        mongoOrgNames.set(name, []);
      }
      mongoOrgNames.get(name)!.push(org);
    });

    // Find missing organizations
    const missingOrgs: SQLOrg[] = [];
    sqlOrgs.forEach(org => {
      const name = org.name.trim().toLowerCase();
      if (!mongoOrgNames.has(name)) {
        missingOrgs.push(org);
      }
    });

    // Find duplicate organizations in MongoDB
    const duplicateOrgs: Array<{ name: string; count: number; slugs: string[] }> = [];
    mongoOrgNames.forEach((orgs, name) => {
      if (orgs.length > 1) {
        duplicateOrgs.push({
          name: orgs[0].name,
          count: orgs.length,
          slugs: orgs.map(o => o.slug),
        });
      }
    });

    // Print results
    console.log("=".repeat(60));
    console.log("📊 VERIFICATION RESULTS");
    console.log("=".repeat(60));
    console.log(`\n✅ Organizations in SQL backup: ${sqlOrgs.length}`);
    console.log(`✅ Organizations in MongoDB (LFX): ${mongoOrgs.length}`);
    console.log(`✅ Organizations found in MongoDB: ${sqlOrgs.length - missingOrgs.length}`);
    console.log(`❌ Missing organizations: ${missingOrgs.length}`);
    console.log(`⚠️  Duplicate organizations: ${duplicateOrgs.length}\n`);

    if (missingOrgs.length > 0) {
      console.log("❌ MISSING ORGANIZATIONS (not in MongoDB):");
      console.log("-".repeat(60));
      missingOrgs.forEach((org, index) => {
        console.log(`${index + 1}. ${org.name} (ID: ${org.id})`);
      });
      console.log("");
    } else {
      console.log("✅ All organizations from SQL backup are in MongoDB!\n");
    }

    if (duplicateOrgs.length > 0) {
      console.log("⚠️  DUPLICATE ORGANIZATIONS (multiple entries in MongoDB):");
      console.log("-".repeat(60));
      duplicateOrgs.forEach((dup, index) => {
        console.log(`${index + 1}. ${dup.name} (${dup.count} copies)`);
        console.log(`   Slugs: ${dup.slugs.join(", ")}`);
      });
      console.log("");
    } else {
      console.log("✅ No duplicate organizations found!\n");
    }

    // Check for organizations that might have slightly different names
    console.log("🔍 Checking for name variations...");
    const nameVariations: Array<{ sqlName: string; mongoName: string }> = [];
    
    sqlOrgs.forEach(sqlOrg => {
      const sqlName = sqlOrg.name.trim().toLowerCase();
      if (!mongoOrgNames.has(sqlName)) {
        // Try to find similar names
        for (const [mongoName, orgs] of mongoOrgNames.entries()) {
          if (sqlName.includes(mongoName) || mongoName.includes(sqlName)) {
            nameVariations.push({
              sqlName: sqlOrg.name,
              mongoName: orgs[0].name,
            });
            break;
          }
        }
      }
    });

    if (nameVariations.length > 0) {
      console.log(`\n⚠️  Found ${nameVariations.length} potential name variations:`);
      nameVariations.forEach((variation, index) => {
        console.log(`${index + 1}. SQL: "${variation.sqlName}" → MongoDB: "${variation.mongoName}"`);
      });
    } else {
      console.log("✅ No name variations found\n");
    }

    // Summary
    console.log("=".repeat(60));
    console.log("📋 SUMMARY");
    console.log("=".repeat(60));
    console.log(`Total organizations in SQL backup: ${sqlOrgs.length}`);
    console.log(`Total LFX organizations in MongoDB: ${mongoOrgs.length}`);
    console.log(`Organizations imported: ${sqlOrgs.length - missingOrgs.length}/${sqlOrgs.length}`);
    console.log(`Missing: ${missingOrgs.length}`);
    console.log(`Duplicates: ${duplicateOrgs.length}`);
    
    if (missingOrgs.length === 0 && duplicateOrgs.length === 0) {
      console.log("\n✅ PERFECT! All organizations are imported with no duplicates!");
    } else {
      console.log("\n⚠️  Action needed: Some organizations are missing or duplicated.");
    }

    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

verifyAllOrgsImported();

