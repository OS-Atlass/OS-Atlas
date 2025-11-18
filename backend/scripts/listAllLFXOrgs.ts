import dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../models/Organization.js";

dotenv.config();

async function listAllLFXOrgs() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB\n");

    // Get all organizations with LFX participation
    const lfxOrgs = await Organization.find({
      "participation.program": "LFX",
    })
      .select("name slug participation")
      .lean()
      .sort({ name: 1 });

    console.log(`📊 Total LFX Organizations: ${lfxOrgs.length}\n`);
    console.log("📋 All LFX Organizations:\n");

    lfxOrgs.forEach((org: any, index: number) => {
      const lfxParticipation = org.participation?.find(
        (p: any) => p.program === "LFX"
      );
      const years = lfxParticipation?.years || [];
      const validYears = years.filter((y: number) => y >= 2010 && y <= 2030);
      console.log(
        `${(index + 1).toString().padStart(3, " ")}. ${org.name.padEnd(50, " ")} | Slug: ${org.slug.padEnd(40, " ")} | Years: ${validYears.join(", ") || "None"}`
      );
    });

    console.log(`\n✅ Listed all ${lfxOrgs.length} organizations`);
    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

listAllLFXOrgs();

