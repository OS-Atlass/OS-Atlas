import dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../models/Organization.js";

dotenv.config();

async function fixIncompleteLFXOrgs() {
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

    console.log(`📊 Analyzing ${lfxOrgs.length} LFX organizations for incomplete names...\n`);

    // Identify incomplete organization names
    const incompleteEndings = [" of", " the", " and", " 2", " a", " an", " adding", " bringing", " basic", " analysis"];
    const incompleteOrgs: Array<{ name: string; slug: string; suggestion?: string }> = [];

    for (const org of lfxOrgs) {
      const orgName = org.name;
      const isIncomplete = incompleteEndings.some(ending => 
        orgName.toLowerCase().endsWith(ending.toLowerCase())
      ) || orgName.length < 5;

      // Also check for very short names that might be incomplete
      if (isIncomplete || (orgName.split(" ").length <= 2 && orgName.length < 10)) {
        incompleteOrgs.push({
          name: orgName,
          slug: org.slug,
        });
      }
    }

    console.log(`⚠️  Found ${incompleteOrgs.length} potentially incomplete organization names:\n`);
    
    incompleteOrgs.forEach((org, index) => {
      console.log(`${(index + 1).toString().padStart(3, " ")}. "${org.name}" (slug: ${org.slug})`);
    });

    console.log(`\n💡 These organizations might need manual review and correction.`);
    console.log(`   The issue is that organization names are extracted from project titles,`);
    console.log(`   and some project titles don't clearly indicate the organization name.\n`);

    // Check for organizations that might be duplicates or should be merged
    console.log("🔍 Checking for organizations that might be the same:\n");
    
    const nameVariations = new Map<string, string[]>();
    
    for (const org of lfxOrgs) {
      const name = org.name.toLowerCase();
      // Extract potential base name (remove common prefixes/suffixes)
      const baseName = name
        .replace(/^(adding|bringing|analysis of|basic)\s+/i, "")
        .replace(/\s+(and|the|of|2)$/i, "")
        .trim();
      
      if (baseName.length > 3 && baseName !== name) {
        if (!nameVariations.has(baseName)) {
          nameVariations.set(baseName, []);
        }
        nameVariations.get(baseName)!.push(org.name);
      }
    }

    // Find potential duplicates
    let foundDuplicates = false;
    for (const [baseName, variations] of nameVariations.entries()) {
      if (variations.length > 1) {
        foundDuplicates = true;
        console.log(`   "${baseName}" might be represented as:`);
        variations.forEach(v => console.log(`     - ${v}`));
        console.log();
      }
    }

    if (!foundDuplicates) {
      console.log("   ✅ No obvious duplicates found");
    }

    console.log(`\n📝 Recommendations:`);
    console.log(`   1. Review the incomplete organization names above`);
    console.log(`   2. Check the LFX website to find the correct organization names`);
    console.log(`   3. Manually update organization names in the database if needed`);
    console.log(`   4. Re-run the import script with improved extraction logic\n`);

    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

fixIncompleteLFXOrgs();

