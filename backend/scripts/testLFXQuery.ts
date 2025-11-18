import dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../models/Organization.js";

dotenv.config();

async function testLFXQuery() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB\n");

    // Test the exact query the API uses
    const query: any = {
      "participation.program": { $in: ["LFX"] },
    };

    console.log("🔍 Testing query:", JSON.stringify(query, null, 2));
    console.log("\n");

    const organizations = await Organization.find(query)
      .select("name slug participation")
      .lean()
      .limit(10);

    console.log(`📊 Found ${organizations.length} organizations (showing first 10):\n`);

    organizations.forEach((org: any, index: number) => {
      const lfxParticipation = org.participation?.find(
        (p: any) => p.program === "LFX"
      );
      const years = lfxParticipation?.years || [];
      console.log(`${index + 1}. ${org.name}`);
      console.log(`   Slug: ${org.slug}`);
      console.log(`   Years: ${years.join(", ")}`);
      console.log(`   Has participation: ${!!lfxParticipation}`);
      console.log("");
    });

    const totalCount = await Organization.countDocuments(query);
    console.log(`\n✅ Total LFX organizations matching query: ${totalCount}`);

    // Check if any organizations have invalid participation
    const allOrgs = await Organization.find(query).lean();
    const invalidOrgs = allOrgs.filter((org: any) => {
      const lfxParticipation = org.participation?.find(
        (p: any) => p.program === "LFX"
      );
      return !lfxParticipation || !lfxParticipation.years || lfxParticipation.years.length === 0;
    });

    if (invalidOrgs.length > 0) {
      console.log(`\n⚠️  Found ${invalidOrgs.length} organizations with invalid participation:`);
      invalidOrgs.slice(0, 5).forEach((org: any) => {
        console.log(`   - ${org.name} (slug: ${org.slug})`);
      });
    } else {
      console.log(`\n✅ All organizations have valid LFX participation`);
    }

    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

testLFXQuery();

