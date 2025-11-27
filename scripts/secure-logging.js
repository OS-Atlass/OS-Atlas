#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Configuration
const BACKEND_DIR = path.join(__dirname, '../backend');
const FRONTEND_DIR = path.join(__dirname, '../frontend');

// Patterns to replace
const BACKEND_REPLACEMENTS = [
  // Basic console.log replacements
  {
    pattern: /console\.log\(/g,
    replacement: 'logger.debug('
  },
  {
    pattern: /console\.warn\(/g,
    replacement: 'logger.warn('
  },
  {
    pattern: /console\.error\(/g,
    replacement: 'logger.error('
  },
  // Import statement to add
  {
    pattern: /(import.*from.*['"];?\s*\n)/,
    replacement: '$1import { logger } from "../utils/logger.js";\n',
    onlyIfMissing: 'import { logger } from "../utils/logger.js"'
  }
];

const FRONTEND_REPLACEMENTS = [
  // Basic console.log replacements
  {
    pattern: /console\.log\(/g,
    replacement: 'logger.debug('
  },
  {
    pattern: /console\.warn\(/g,
    replacement: 'logger.warn('
  },
  {
    pattern: /console\.error\(/g,
    replacement: 'logger.error('
  },
  // Import statement to add
  {
    pattern: /(import.*from.*['"];?\s*\n)/,
    replacement: '$1import { logger } from "../lib/logger";\n',
    onlyIfMissing: 'import { logger } from "../lib/logger"'
  }
];

// Files to skip (already processed or contain special logging)
const SKIP_FILES = [
  'logger.ts',
  'logger.js',
  'secure-logging.js',
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next'
];

function shouldSkipFile(filePath) {
  return SKIP_FILES.some(skip => filePath.includes(skip));
}

function getAllFiles(dir, extensions = ['.ts', '.tsx', '.js', '.jsx']) {
  const files = [];
  
  function traverse(currentDir) {
    const items = fs.readdirSync(currentDir);
    
    for (const item of items) {
      const fullPath = path.join(currentDir, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory() && !shouldSkipFile(fullPath)) {
        traverse(fullPath);
      } else if (stat.isFile() && extensions.some(ext => item.endsWith(ext)) && !shouldSkipFile(fullPath)) {
        files.push(fullPath);
      }
    }
  }
  
  traverse(dir);
  return files;
}

function processFile(filePath, replacements) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let modified = false;
    
    // Check if file has console logs
    if (!/console\.(log|warn|error)/.test(content)) {
      return false; // No console logs to replace
    }
    
    console.log(`Processing: ${filePath}`);
    
    for (const replacement of replacements) {
      if (replacement.onlyIfMissing && content.includes(replacement.onlyIfMissing)) {
        continue; // Skip if import already exists
      }
      
      const newContent = content.replace(replacement.pattern, replacement.replacement);
      if (newContent !== content) {
        content = newContent;
        modified = true;
      }
    }
    
    if (modified) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`  ✅ Updated: ${filePath}`);
      return true;
    }
    
    return false;
  } catch (error) {
    console.error(`  ❌ Error processing ${filePath}:`, error.message);
    return false;
  }
}

function main() {
  console.log('🔒 Starting secure logging migration...\n');
  
  // Process backend files
  console.log('📁 Processing backend files...');
  const backendFiles = getAllFiles(BACKEND_DIR);
  let backendCount = 0;
  
  for (const file of backendFiles) {
    if (processFile(file, BACKEND_REPLACEMENTS)) {
      backendCount++;
    }
  }
  
  // Process frontend files
  console.log('\n📁 Processing frontend files...');
  const frontendFiles = getAllFiles(FRONTEND_DIR);
  let frontendCount = 0;
  
  for (const file of frontendFiles) {
    if (processFile(file, FRONTEND_REPLACEMENTS)) {
      frontendCount++;
    }
  }
  
  console.log('\n🎉 Migration complete!');
  console.log(`📊 Backend files updated: ${backendCount}/${backendFiles.length}`);
  console.log(`📊 Frontend files updated: ${frontendCount}/${frontendFiles.length}`);
  console.log(`📊 Total files updated: ${backendCount + frontendCount}`);
  
  console.log('\n⚠️  Manual review recommended for:');
  console.log('   - Complex console.log statements with multiple arguments');
  console.log('   - Console logs that should remain (debugging tools, etc.)');
  console.log('   - Import statement placement');
}

if (require.main === module) {
  main();
}

module.exports = { processFile, getAllFiles };
