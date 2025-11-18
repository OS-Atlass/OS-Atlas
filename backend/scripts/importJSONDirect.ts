import dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../models/Organization.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function importJSONDirect() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB\n");

    // Read the JSON file
    const jsonFilePath = path.join(__dirname, "../sql/organizations_mongodb.json");
    console.log(`📖 Reading JSON file: ${jsonFilePath}\n`);

    if (!fs.existsSync(jsonFilePath)) {
      console.error(`❌ JSON file not found: ${jsonFilePath}`);
      process.exit(1);
    }

    const jsonContent = fs.readFileSync(jsonFilePath, "utf-8");
    const organizations = JSON.parse(jsonContent);

    console.log(`📊 Found ${organizations.length} organizations in JSON file\n`);
    console.log("💾 Importing with upsert (update if exists, insert if new)...\n");

    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const errors: Array<{ name: string; error: string }> = [];

    for (let i = 0; i < organizations.length; i++) {
      const org = organizations[i];
      
      try {
        // Remove createdAt and updatedAt from the org object (let MongoDB handle timestamps)
        const orgData: any = { ...org };
        delete orgData.createdAt;
        delete orgData.updatedAt;
        delete orgData._id; // Remove _id if present

        // Use upsert: update if exists (by slug), insert if new
        const result = await Organization.findOneAndUpdate(
          { slug: org.slug },
          {
            $set: {
              ...orgData,
              updatedAt: new Date(),
            },
            $setOnInsert: {
              createdAt: new Date(),
            },
          },
          {
            upsert: true,
            new: true,
            runValidators: true,
          }
        );

        if (result) {
          // Check if it was created or updated by checking if createdAt was just set
          const isNew = result.createdAt && 
            Math.abs(new Date().getTime() - new Date(result.createdAt).getTime()) < 2000;
          
          if (isNew) {
            createdCount++;
            console.log(`✅ [${i + 1}/${organizations.length}] Created: ${org.name}`);
          } else {
            updatedCount++;
            if ((i + 1) % 10 === 0 || i === 0) {
              console.log(`🔄 [${i + 1}/${organizations.length}] Updated: ${org.name}`);
            }
          }
        }
      } catch (error: any) {
        skippedCount++;
        errors.push({
          name: org.name,
          error: error.message,
        });
        console.log(`❌ [${i + 1}/${organizations.length}] Error with ${org.name}: ${error.message}`);
      }
    }

    console.log("\n" + "=".repeat(60));
    console.log("📊 IMPORT SUMMARY");
    console.log("=".repeat(60));
    console.log(`Total organizations in JSON: ${organizations.length}`);
    console.log(`✅ Created: ${createdCount}`);
    console.log(`🔄 Updated: ${updatedCount}`);
    console.log(`❌ Errors: ${skippedCount}`);

    if (errors.length > 0) {
      console.log("\n⚠️  Errors encountered:");
      errors.slice(0, 10).forEach((err, index) => {
        console.log(`${index + 1}. ${err.name}: ${err.error}`);
      });
      if (errors.length > 10) {
        console.log(`... and ${errors.length - 10} more errors`);
      }
    }

    // Verify final count
    const totalLFX = await Organization.countDocuments({
      "participation.program": "LFX",
    });
    console.log(`\n📊 Total LFX organizations in MongoDB: ${totalLFX}`);

    if (createdCount + updatedCount === organizations.length) {
      console.log("\n✅ SUCCESS! All organizations imported/updated!");
    } else {
      console.log(`\n⚠️  Some organizations had errors. ${createdCount + updatedCount}/${organizations.length} succeeded.`);
    }

    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

importJSONDirect();

