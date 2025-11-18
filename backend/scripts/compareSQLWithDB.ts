import dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../models/Organization.js";
import fs from "fs";
import path from "path";

dotenv.config();

async function compareSQLWithDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB\n");

    // Read the SQL backup file
    const sqlFilePath = path.join(process.cwd(), "sql", "backup.sql");
    const sqlContent = fs.readFileSync(sqlFilePath, "utf-8");

    // Extract organization names from SQL file
    // Pattern: id\tname\tlogo\t...
    const orgNameRegex = /^(\d+)\t([^\t]+)\t/gm;
    const sqlOrgs = new Set<string>();
    let match;

    while ((match = orgNameRegex.exec(sqlContent)) !== null) {
      const orgName = match[2].trim();
      if (orgName && orgName.length > 0) {
        sqlOrgs.add(orgName);
      }
    }

    console.log(`📊 Found ${sqlOrgs.size} organizations in SQL backup file\n`);

    // Get all LFX organizations from MongoDB
    const mongoOrgs = await Organization.find({
      "participation.program": "LFX",
    })
      .select("name slug")
      .lean();

    const mongoOrgNames = new Set(mongoOrgs.map((org: any) => org.name));

    console.log(`📊 Found ${mongoOrgNames.size} LFX organizations in MongoDB\n`);

    // Find organizations in SQL but not in MongoDB
    const missingOrgs: string[] = [];
    for (const sqlOrg of sqlOrgs) {
      // Try exact match first
      if (!mongoOrgNames.has(sqlOrg)) {
        // Try case-insensitive match
        const found = Array.from(mongoOrgNames).find(
          (mongoOrg) => mongoOrg.toLowerCase() === sqlOrg.toLowerCase()
        );
        if (!found) {
          missingOrgs.push(sqlOrg);
        }
      }
    }

    console.log(`⚠️  Found ${missingOrgs.length} organizations in SQL backup that are NOT in MongoDB:\n`);
    
    if (missingOrgs.length > 0) {
      missingOrgs.slice(0, 50).forEach((org, index) => {
        console.log(`${(index + 1).toString().padStart(3, " ")}. ${org}`);
      });
      if (missingOrgs.length > 50) {
        console.log(`\n   ... and ${missingOrgs.length - 50} more`);
      }
    } else {
      console.log("   ✅ All organizations from SQL are present in MongoDB");
    }

    // Find organizations in MongoDB but not in SQL (might be from API import)
    const extraOrgs: string[] = [];
    for (const mongoOrg of mongoOrgNames) {
      const found = Array.from(sqlOrgs).find(
        (sqlOrg) => sqlOrg.toLowerCase() === mongoOrg.toLowerCase()
      );
      if (!found) {
        extraOrgs.push(mongoOrg);
      }
    }

    console.log(`\n📋 Found ${extraOrgs.length} organizations in MongoDB that are NOT in SQL backup:\n`);
    if (extraOrgs.length > 0) {
      extraOrgs.slice(0, 30).forEach((org, index) => {
        console.log(`${(index + 1).toString().padStart(3, " ")}. ${org}`);
      });
      if (extraOrgs.length > 30) {
        console.log(`\n   ... and ${extraOrgs.length - 30} more`);
      }
    }

    console.log(`\n💡 Recommendations:`);
    console.log(`   1. The SQL backup contains ${sqlOrgs.size} organizations`);
    console.log(`   2. MongoDB has ${mongoOrgNames.size} LFX organizations`);
    console.log(`   3. ${missingOrgs.length} organizations from SQL are missing in MongoDB`);
    console.log(`   4. Consider importing from SQL backup if it has more complete data\n`);

    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

compareSQLWithDB();

