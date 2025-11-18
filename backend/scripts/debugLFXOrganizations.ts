import dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../models/Organization.js";

dotenv.config();

async function debugLFXOrganizations() {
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

    // Count organizations with valid years
    let validOrgs = 0;
    let invalidOrgs = 0;
    const invalidOrgNames: string[] = [];

    for (const org of lfxOrgs) {
      const lfxParticipation = org.participation?.find(
        (p: any) => p.program === "LFX"
      );
      if (lfxParticipation && lfxParticipation.years) {
        const validYears = lfxParticipation.years.filter(
          (y: number) => y >= 2010 && y <= 2030
        );
        if (validYears.length > 0) {
          validOrgs++;
        } else {
          invalidOrgs++;
          invalidOrgNames.push(org.name);
        }
      } else {
        invalidOrgs++;
        invalidOrgNames.push(org.name);
      }
    }

    console.log(`✅ Organizations with valid years: ${validOrgs}`);
    console.log(`❌ Organizations without valid years: ${invalidOrgs}\n`);

    if (invalidOrgNames.length > 0) {
      console.log("⚠️  Organizations that might not appear in results:");
      invalidOrgNames.forEach((name) => console.log(`   - ${name}`));
      console.log();
    }

    // Show first 20 organizations
    console.log("📋 Sample LFX Organizations (first 20):");
    lfxOrgs.slice(0, 20).forEach((org: any) => {
      const lfxParticipation = org.participation?.find(
        (p: any) => p.program === "LFX"
      );
      const years = lfxParticipation?.years || [];
      const validYears = years.filter((y: number) => y >= 2010 && y <= 2030);
      console.log(
        `   - ${org.name} (slug: ${org.slug}) - Years: ${validYears.join(", ") || "None"}`
      );
    });

    // Search functionality
    const searchTerm = process.argv[2];
    if (searchTerm) {
      console.log(`\n🔍 Searching for organizations containing "${searchTerm}"...\n`);
      const searchRegex = new RegExp(searchTerm, "i");
      const matchingOrgs = lfxOrgs.filter((org: any) =>
        searchRegex.test(org.name)
      );

      if (matchingOrgs.length === 0) {
        console.log(`❌ No organizations found matching "${searchTerm}"`);
        console.log("\n💡 Try searching in all organizations (not just LFX):");
        const allMatching = await Organization.find({
          name: { $regex: searchTerm, $options: "i" },
        })
          .select("name slug participation.program participation.years")
          .lean();
        if (allMatching.length > 0) {
          allMatching.forEach((org: any) => {
            const programs = org.participation?.map((p: any) => p.program) || [];
            console.log(
              `   - ${org.name} (slug: ${org.slug}) - Programs: ${programs.join(", ") || "None"}`
            );
          });
        } else {
          console.log(`   No organizations found with name containing "${searchTerm}"`);
        }
      } else {
        console.log(`✅ Found ${matchingOrgs.length} matching organization(s):\n`);
        matchingOrgs.forEach((org: any) => {
          const lfxParticipation = org.participation?.find(
            (p: any) => p.program === "LFX"
          );
          const years = lfxParticipation?.years || [];
          const validYears = years.filter((y: number) => y >= 2010 && y <= 2030);
          console.log(`   Name: ${org.name}`);
          console.log(`   Slug: ${org.slug}`);
          console.log(
            `   LFX Years: ${validYears.join(", ") || "None (might not appear in results)"}`
          );
          console.log();
        });
      }
    } else {
      console.log(
        "\n💡 Tip: Pass an organization name as an argument to search for it."
      );
      console.log("   Example: npm run debug:lfx \"Your Org Name\"");
    }

    // Check for organizations that might have been merged
    console.log("\n🔍 Checking for potential duplicate organizations...");
    const nameCounts = new Map<string, number>();
    lfxOrgs.forEach((org: any) => {
      const count = nameCounts.get(org.name) || 0;
      nameCounts.set(org.name, count + 1);
    });

    const duplicates = Array.from(nameCounts.entries()).filter(
      ([, count]) => count > 1
    );
    if (duplicates.length > 0) {
      console.log(`⚠️  Found ${duplicates.length} organization name(s) with multiple entries:`);
      duplicates.forEach(([name]) => {
        const orgs = lfxOrgs.filter((org: any) => org.name === name);
        console.log(`   - "${name}" appears ${orgs.length} times:`);
        orgs.forEach((org: any) => {
          console.log(`     • Slug: ${org.slug}`);
        });
      });
    } else {
      console.log("✅ No duplicate organization names found");
    }

    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

debugLFXOrganizations();

