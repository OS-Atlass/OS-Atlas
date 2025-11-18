// MongoDB script to update organizations from JSON file
// Run this in MongoDB Compass query bar or mongosh

// First, you need to load the JSON data
// Copy the content from organizations_mongodb.json and paste it here
// Or use: const orgs = require('./organizations_mongodb.json');

// For MongoDB Compass, paste this in the query bar:
// (You'll need to copy the JSON array from organizations_mongodb.json first)

const orgs = [
  // Paste your JSON array here from organizations_mongodb.json
];

print(`📊 Processing ${orgs.length} organizations...`);

let updated = 0;
let created = 0;
let errors = 0;

orgs.forEach((org, index) => {
  try {
    // Remove createdAt and updatedAt - let MongoDB handle timestamps
    const orgData = { ...org };
    delete orgData.createdAt;
    delete orgData.updatedAt;
    
    // Use upsert: update if exists (by slug), insert if new
    const result = db.organizations.updateOne(
      { slug: org.slug },
      {
        $set: {
          ...orgData,
          updatedAt: new Date()
        },
        $setOnInsert: {
          createdAt: new Date()
        }
      },
      { upsert: true }
    );
    
    if (result.upsertedCount > 0) {
      created++;
      print(`✅ [${index + 1}/${orgs.length}] Created: ${org.name}`);
    } else if (result.modifiedCount > 0) {
      updated++;
      print(`🔄 [${index + 1}/${orgs.length}] Updated: ${org.name}`);
    }
  } catch (error) {
    errors++;
    print(`❌ [${index + 1}/${orgs.length}] Error with ${org.name}: ${error.message}`);
  }
});

print("\n" + "=".repeat(60));
print("📊 IMPORT SUMMARY");
print("=".repeat(60));
print(`Total organizations: ${orgs.length}`);
print(`✅ Created: ${created}`);
print(`🔄 Updated: ${updated}`);
print(`❌ Errors: ${errors}`);
print("=".repeat(60));

