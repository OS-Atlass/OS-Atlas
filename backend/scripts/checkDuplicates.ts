import dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../models/Organization.js";

dotenv.config();

async function checkDuplicates() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB\n");

    // Get all LFX organizations
    const orgs = await Organization.find({
      "participation.program": "LFX",
    })
      .select("name slug _id")
      .lean();

    console.log(`📊 Checking ${orgs.length} LFX organizations for duplicates...\n`);

    // Check for duplicate names (case-insensitive)
    const nameMap = new Map<string, any[]>();
    orgs.forEach(org => {
      const name = org.name.trim().toLowerCase();
      if (!nameMap.has(name)) {
        nameMap.set(name, []);
      }
      nameMap.get(name)!.push(org);
    });

    // Check for duplicate slugs
    const slugMap = new Map<string, any[]>();
    orgs.forEach(org => {
      const slug = org.slug.trim().toLowerCase();
      if (!slugMap.has(slug)) {
        slugMap.set(slug, []);
      }
      slugMap.get(slug)!.push(org);
    });

    // Find duplicates
    const duplicateNames: Array<{ name: string; orgs: any[] }> = [];
    nameMap.forEach((orgList, name) => {
      if (orgList.length > 1) {
        duplicateNames.push({ name, orgs: orgList });
      }
    });

    const duplicateSlugs: Array<{ slug: string; orgs: any[] }> = [];
    slugMap.forEach((orgList, slug) => {
      if (orgList.length > 1) {
        duplicateSlugs.push({ slug, orgs: orgList });
      }
    });

    console.log("=".repeat(60));
    console.log("🔍 DUPLICATE CHECK RESULTS");
    console.log("=".repeat(60));

    if (duplicateNames.length > 0) {
      console.log(`\n⚠️  Found ${duplicateNames.length} organizations with duplicate names:\n`);
      duplicateNames.forEach((dup, index) => {
        console.log(`${index + 1}. Name: "${dup.orgs[0].name}" (${dup.orgs.length} copies)`);
        dup.orgs.forEach((org, i) => {
          console.log(`   ${i + 1}. ID: ${org._id}, Slug: ${org.slug}`);
        });
        console.log("");
      });
    } else {
      console.log("\n✅ No duplicate names found!");
    }

    if (duplicateSlugs.length > 0) {
      console.log(`\n⚠️  Found ${duplicateSlugs.length} organizations with duplicate slugs:\n`);
      duplicateSlugs.forEach((dup, index) => {
        console.log(`${index + 1}. Slug: "${dup.slug}" (${dup.orgs.length} copies)`);
        dup.orgs.forEach((org, i) => {
          console.log(`   ${i + 1}. ID: ${org._id}, Name: ${org.name}`);
        });
        console.log("");
      });
    } else {
      console.log("\n✅ No duplicate slugs found!");
    }

    // Summary
    console.log("=".repeat(60));
    console.log("📋 SUMMARY");
    console.log("=".repeat(60));
    console.log(`Total LFX organizations: ${orgs.length}`);
    console.log(`Unique names: ${nameMap.size}`);
    console.log(`Unique slugs: ${slugMap.size}`);
    console.log(`Duplicate names: ${duplicateNames.length}`);
    console.log(`Duplicate slugs: ${duplicateSlugs.length}`);

    if (duplicateNames.length === 0 && duplicateSlugs.length === 0) {
      console.log("\n✅ PERFECT! No duplicates found!");
    } else {
      console.log("\n⚠️  Action needed: Duplicates found!");
    }

    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

checkDuplicates();

