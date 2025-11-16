import dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../models/Organization.js";

dotenv.config();

// Sample data for different types of organizations
const sampleData = {
  beginner: {
    contribution_types: ["Code", "Documentation", "Testing"],
    project_scope: {
      sizes: ["175-hour", "350-hour"],
      difficulty: "Beginner",
    },
    eligibility: ["Student Only", "Beginner-Friendly", "Open to All"],
    communication_channels: ["Discord", "Slack", "GitHub Discussions"],
  },
  intermediate: {
    contribution_types: ["Code", "Design", "Documentation"],
    project_scope: {
      sizes: ["350-hour"],
      difficulty: "Intermediate",
    },
    eligibility: ["Open to All"],
    communication_channels: ["Slack", "IRC", "Mailing List"],
  },
  advanced: {
    contribution_types: ["Code", "Project Management", "Testing"],
    project_scope: {
      sizes: ["350-hour"],
      difficulty: "Advanced",
    },
    eligibility: ["Open to All"],
    communication_channels: ["IRC", "Mailing List", "Zulip"],
  },
  design: {
    contribution_types: ["Design", "Documentation", "Translation"],
    project_scope: {
      sizes: ["175-hour"],
      difficulty: "Beginner",
    },
    eligibility: ["Student Only", "Beginner-Friendly"],
    communication_channels: ["Discord", "Slack"],
  },
};

async function addSampleData() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB");

    // Get all organizations
    const allOrgs = await Organization.find({}).limit(100);
    console.log(`📊 Found ${allOrgs.length} organizations`);

    if (allOrgs.length === 0) {
      console.log("❌ No organizations found. Please import organization data first.");
      process.exit(1);
    }

    let updated = 0;

    // Divide organizations into groups and assign sample data
    for (let i = 0; i < allOrgs.length && i < 100; i++) {
      const org = allOrgs[i];
      let data;

      // Assign different data based on index to create variety
      if (i % 4 === 0) {
        data = sampleData.beginner;
      } else if (i % 4 === 1) {
        data = sampleData.intermediate;
      } else if (i % 4 === 2) {
        data = sampleData.advanced;
      } else {
        data = sampleData.design;
      }

      await Organization.updateOne(
        { _id: org._id },
        {
          $set: {
            contribution_types: data.contribution_types,
            project_scope: data.project_scope,
            eligibility: data.eligibility,
            communication_channels: data.communication_channels,
          },
        }
      );

      updated++;

      if (updated % 10 === 0) {
        console.log(`  ✓ Updated ${updated} organizations...`);
      }
    }

    console.log(`\n✅ Successfully added sample data to ${updated} organizations!`);
    console.log("\n📋 Sample Data Distribution:");
    console.log(`   - Beginner: ~${Math.floor(updated / 4)} orgs`);
    console.log(`   - Intermediate: ~${Math.floor(updated / 4)} orgs`);
    console.log(`   - Advanced: ~${Math.floor(updated / 4)} orgs`);
    console.log(`   - Design-focused: ~${Math.floor(updated / 4)} orgs`);

    console.log("\n🎯 New Filters Available:");
    console.log(
      "   - Contribution Types: Code, Documentation, Design, Testing, Translation, Project Management"
    );
    console.log("   - Difficulty: Beginner, Intermediate, Advanced");
    console.log("   - Eligibility: Student Only, Open to All, Beginner-Friendly");
    console.log("   - Communication: Discord, Slack, IRC, Mailing List, Zulip, GitHub Discussions");

    console.log("\n🔄 Refresh your frontend to see the new filters!");

    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

addSampleData();
