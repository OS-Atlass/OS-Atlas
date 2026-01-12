import mongoose from 'mongoose';
import Organization from '../models/Organization.js';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Migration: Fix missing GitHub URLs for GSoC organizations
 * 
 * This migration updates organizations that are missing github_url values
 * with their correct GitHub organization URLs.
 */
async function migrateGitHubUrls() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log('✅ Connected to MongoDB');
    
    // Define organizations that need GitHub URL fixes
    const urlFixes = [
      {
        query: { name: /CHAOSS.*Community Health/i },
        url: 'https://github.com/chaoss'
      },
      {
        query: { name: /Fedora Project/i, 'participation.program': 'GSoC' },
        url: 'https://github.com/dora-rs'
      },
      {
        query: { name: /Stichting SU2/i },
        url: 'https://github.com/su2code'
      },
      {
        query: { name: /^SymPy$/i },
        url: 'https://github.com/sympy'
      },
      {
        query: { name: /^Checkstyle$/i },
        url: 'https://github.com/checkstyle'
      }
    ];
    
    let totalUpdated = 0;
    
    for (const { query, url } of urlFixes) {
      const result = await Organization.updateMany(
        {
          ...query,
          $or: [
            { github_url: { $exists: false } },
            { github_url: null },
            { github_url: 'undefined' },
            { github_url: '' }
          ]
        },
        {
          $set: { github_url: url }
        }
      );
      
      if (result.modifiedCount > 0) {
        console.log(`✅ Updated ${result.modifiedCount} organization(s) to: ${url}`);
        totalUpdated += result.modifiedCount;
      }
    }
    
    console.log(`\n✅ Migration complete! Updated ${totalUpdated} organizations total.`);
    
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

migrateGitHubUrls();
