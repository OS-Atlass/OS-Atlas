# 📊 Organization Data Enrichment Guide

## Overview
This guide explains how to populate and update the advanced features in your organization database, including:
- ✅ Community health metrics (beginner-friendliness, response time, activity scores)
- ✅ Contribution types (Code, Documentation, Design, Testing, etc.)
- ✅ Communication channels (Discord, Slack, IRC, GitHub Discussions, etc.)
- ✅ Eligibility information (Beginner-Friendly, Student Only, Open to All)
- ✅ Project scope and difficulty
- ✅ Onboarding tags (Has CONTRIBUTING.md, Good First Issues, etc.)

---

## 🚀 Quick Start

### Option 1: Full Enrichment (Recommended)
This script analyzes GitHub repos and intelligently populates ALL advanced fields:

```bash
cd backend
npm run enrich:orgs
```

**What it does:**
- 🔍 Analyzes GitHub repos for each organization
- 📊 Calculates community health scores
- 🏷️ Infers contribution types from repo data
- 💬 Detects communication channels
- 🎯 Sets appropriate difficulty levels
- ⏱️ Respects GitHub API rate limits (1 sec between requests)

**Time estimate:** ~30 seconds per organization (due to rate limiting)

---

### Option 2: Community Health Only
If you only want to update community health metrics:

```bash
cd backend
npm run update:health
```

**What it does:**
- Fetches GitHub API data for community health
- Calculates beginner-friendliness score (1-5)
- Calculates response time score (1-100)
- Calculates activity score (1-100)
- Updates good first issues count

---

### Option 3: Sample Data (Testing)
For quick testing with dummy data:

```bash
cd backend
npm run sample:data
```

**What it does:**
- Adds sample advanced filter data to first 100 organizations
- Distributes data across beginner/intermediate/advanced/design categories
- Does NOT fetch from GitHub (instant, no rate limits)

**⚠️ Note:** This is for testing only. Use `enrich:orgs` for production data.

---

## 📋 Prerequisites

### 1. GitHub Token (Recommended)
Get a GitHub Personal Access Token to avoid rate limits:

1. Go to https://github.com/settings/tokens
2. Click "Generate new token (classic)"
3. Select scopes: `public_repo`, `read:org`
4. Copy the token

Add to your `.env`:
```env
GITHUB_TOKEN=your_token_here
```

**Without token:** 60 requests/hour (very slow)  
**With token:** 5000 requests/hour ✅

### 2. MongoDB Connection
Ensure your MongoDB is running and `MONGO_URI` is set in `.env`:

```env
MONGO_URI=mongodb://localhost:27017/mentorship-tracker
```

---

## 🎯 How the Enrichment Works

### 1. GitHub Repo Analysis
For each organization with a `github_url`:
- Fetches repo metadata (stars, issues, contributors, etc.)
- Checks for `CONTRIBUTING.md` and `CODE_OF_CONDUCT.md`
- Counts "good first issue" labeled issues
- Calculates recent activity (commits, PRs, issues closed)

### 2. Score Calculations

#### Beginner-Friendliness Score (1-5)
```
+1 point: Has CONTRIBUTING.md
+1 point: Has CODE_OF_CONDUCT.md
+1-2 points: Has 5-10+ good first issues
+1 point: Average response time ≤ 3 days
```

#### Response Time Score (1-100)
```
100: < 1 day average response
80-99: 1-3 days
50-79: 3-7 days
1-49: > 7 days
```

#### Activity Score (1-100)
```
40 points: Based on contributor count
40 points: Based on issues closed in last 30 days
20 points: Based on recency of last commit
```

### 3. Field Inference

#### Contribution Types
Inferred from:
- Repo description (keywords: "document", "design", "test")
- Presence of wiki
- Default: ["Code"]

#### Communication Channels
Inferred from:
- Organization fields (irc_channel, mailing_list)
- Description mentions (Discord, Slack, etc.)
- Default: ["GitHub Discussions"]

#### Eligibility
Based on beginner-friendliness:
- Score ≥ 4: ["Open to All", "Beginner-Friendly"]
- Score ≥ 2: ["Open to All"]
- Score < 2: ["Student Only"]

#### Project Scope & Difficulty
Based on activity score and contributors:
- High activity (≥70): 175h & 350h projects, Intermediate/Advanced
- Medium activity (≥40): 175h projects, Intermediate
- Low activity (<40): 175h projects, Beginner

---

## 🔍 Monitoring Progress

During enrichment, you'll see output like:

```
📊 Processing: Apache Software Foundation

  🔍 Analyzing repo: apache/kafka
  ✅ Enriched! Scores: 🌱4/5 | ⚡85/100 | 📊92/100
     - Good First Issues: 23
     - Contributors: 487
     - Contribution Types: Code, Documentation, Testing
```

### Status Indicators
- ✅ = Successfully enriched
- ⚠️ = Warning (no GitHub URL, couldn't fetch data)
- ❌ = Error (will continue with next org)

---

## 📊 Verifying Results

After running enrichment, verify in MongoDB:

```javascript
// In MongoDB shell or Compass
db.organizations.findOne({}, {
  community_health: 1,
  contribution_types: 1,
  communication_channels: 1,
  eligibility: 1,
  project_scope: 1,
  onboarding_tags: 1
})
```

Or test the filters in your frontend:
1. Go to http://localhost:3000
2. Open the filter sidebar
3. You should see new filter options:
   - Contribution Type
   - Difficulty
   - Eligibility
   - Communication Channels
   - Min. Beginner Score slider

---

## 🔄 Regular Updates

### How Often to Run Enrichment?

**Community Health Data:**
- Run monthly to keep scores fresh
- GitHub repos change frequently (new issues, contributors, etc.)

**Basic Fields (contribution_types, communication_channels):**
- Run once after initial setup
- Re-run only if organizations change significantly

### Automated Updates (Optional)
You can set up a cron job to run enrichment automatically:

```bash
# Run every month on the 1st at 2am
0 2 1 * * cd /path/to/backend && npm run enrich:orgs >> logs/enrichment.log 2>&1
```

---

## 🐛 Troubleshooting

### "Rate limit exceeded"
**Problem:** Too many GitHub API requests

**Solutions:**
1. Add `GITHUB_TOKEN` to `.env` (increases limit to 5000/hour)
2. Script has built-in delays (1 sec between orgs, 5 sec between batches)
3. Run in smaller batches (modify the script's `batchSize`)

### "No organizations found"
**Problem:** Database is empty

**Solution:** Import organization data first:
```bash
npm run import:gsoc
npm run import:lfx
npm run import:esoc2025
```

### "Could not fetch repo data"
**Problem:** Organization's GitHub URL is invalid/private/deleted

**What happens:** Script will skip that org and continue with others

### Slow Progress
**Expected:** Each org takes ~1 second (rate limiting)

For 500 organizations: ~8-10 minutes total

---

## 💡 Best Practices

1. **Run enrichment AFTER importing organizations:**
   ```bash
   npm run import:gsoc
   npm run import:lfx
   npm run enrich:orgs  # Run last
   ```

2. **Use GitHub token for large datasets:**
   - Required for > 60 organizations
   - Get token from https://github.com/settings/tokens

3. **Monitor console output:**
   - Watch for errors or warnings
   - Check enrichment quality (scores, inferred data)

4. **Re-run periodically:**
   - Community health changes over time
   - Keep data fresh for users

5. **Test with sample data first:**
   ```bash
   npm run sample:data  # Quick test
   # Verify frontend filters work
   npm run enrich:orgs  # Then run full enrichment
   ```

---

## 📚 Related Documentation

- [WISHLIST_AND_COMPARE_GUIDE.md](./WISHLIST_AND_COMPARE_GUIDE.md) - User features
- [ADVANCED_FEATURES_IMPLEMENTATION.md](./ADVANCED_FEATURES_IMPLEMENTATION.md) - Technical details
- [QUICK_FIX_INSTRUCTIONS.md](./QUICK_FIX_INSTRUCTIONS.md) - Auth troubleshooting

---

## ✨ What's Next?

After enrichment, all organizations will have:
- 🌱 Beginner-friendliness badges on cards
- ⚡ Response time indicators
- 📊 Activity scores
- 🎯 Advanced filters in sidebar
- 🏷️ Contribution type badges
- 💬 Communication channel info

Users can now:
- Filter by beginner-friendliness
- Find organizations with Discord/Slack
- Discover good first issues
- Compare organizations side-by-side

**Your open-source tracker is now fully featured!** 🎉

