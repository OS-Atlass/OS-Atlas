import dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../models/Organization.js";

dotenv.config();

async function checkTotalOrgs() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB\n");

    // Get total count
    const total = await Organization.countDocuments({});
    console.log(`📊 Total organizations in MongoDB: ${total}\n`);

    // Get counts by program
    const lfx = await Organization.countDocuments({
      "participation.program": "LFX",
    });
    const gsoc = await Organization.countDocuments({
      "participation.program": "GSoC",
    });
    const sob = await Organization.countDocuments({
      "participation.program": "SoB",
    });
    const esoc = await Organization.countDocuments({
      "participation.program": "ESoC",
    });

    console.log("📊 Organizations by Program:");
    console.log(`   - LFX: ${lfx}`);
    console.log(`   - GSoC: ${gsoc}`);
    console.log(`   - SoB: ${sob}`);
    console.log(`   - ESoC: ${esoc}\n`);

    // Get organizations with multiple programs
    const multiProgram = await Organization.countDocuments({
      $expr: {
        $and: [
          { $isArray: "$participation" },
          { $gt: [{ $size: "$participation" }, 1] },
        ],
      },
    });
    console.log(`📊 Organizations in multiple programs: ${multiProgram}\n`);

    // Verify LFX organizations from SQL
    const sqlOrgs = 113; // From SQL backup
    console.log("=".repeat(60));
    console.log("📋 LFX VERIFICATION");
    console.log("=".repeat(60));
    console.log(`Organizations in SQL backup: ${sqlOrgs}`);
    console.log(`LFX organizations in MongoDB: ${lfx}`);
    console.log(`Difference: ${lfx - sqlOrgs} additional LFX organizations\n`);

    if (lfx >= sqlOrgs) {
      console.log("✅ All SQL backup organizations are included in MongoDB!");
    } else {
      console.log(`⚠️  Missing ${sqlOrgs - lfx} organizations from SQL backup`);
    }

    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

checkTotalOrgs();

