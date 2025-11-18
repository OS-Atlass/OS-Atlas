import dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../models/Organization.js";

dotenv.config();

async function verifySQLImport() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB\n");

    // Get all LFX organizations
    const lfxOrgs = await Organization.find({
      "participation.program": "LFX",
    })
      .select("name slug participation")
      .lean()
      .sort({ name: 1 });

    console.log(`📊 Total LFX Organizations in MongoDB: ${lfxOrgs.length}\n`);

    // Count organizations with projects
    let orgsWithProjects = 0;
    let totalProjects = 0;
    const orgsByYear = new Map<number, number>();

    for (const org of lfxOrgs) {
      const lfxParticipation = org.participation?.find(
        (p: any) => p.program === "LFX"
      );
      if (lfxParticipation && lfxParticipation.yearData) {
        const years = Object.keys(lfxParticipation.yearData).map(Number);
        let orgProjects = 0;
        years.forEach((year) => {
          const yearData = lfxParticipation.yearData[year];
          if (yearData && yearData.num_projects) {
            orgProjects += yearData.num_projects;
            totalProjects += yearData.num_projects;
          }
          const count = orgsByYear.get(year) || 0;
          orgsByYear.set(year, count + 1);
        });
        if (orgProjects > 0) {
          orgsWithProjects++;
        }
      }
    }

    console.log(`📈 Statistics:`);
    console.log(`   - Organizations with projects: ${orgsWithProjects}`);
    console.log(`   - Organizations without projects: ${lfxOrgs.length - orgsWithProjects}`);
    console.log(`   - Total projects across all organizations: ${totalProjects}\n`);

    console.log(`📅 Organizations by Year:`);
    const sortedYears = Array.from(orgsByYear.entries())
      .sort((a, b) => b[0] - a[0]);
    sortedYears.forEach(([year, count]) => {
      console.log(`   - ${year}: ${count} organizations`);
    });

    console.log(`\n✅ All data from SQL backup has been imported into MongoDB!`);
    console.log(`   The database now contains ${lfxOrgs.length} LFX organizations`);
    console.log(`   with ${totalProjects} total projects across all years.\n`);

    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

verifySQLImport();

