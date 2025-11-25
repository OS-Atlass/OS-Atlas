# Repository Sync Setup Guide

This guide explains how to automatically sync changes from your **Organization Private Repo** (where developers work) to your **Personal Private Repo** (used for deployment).

## 📋 Overview

**Workflow:**
```
Organization Repo (Dev) 
    ↓ (Auto-sync via GitHub Actions)
Personal Repo (Deployment)
    ↓ (Auto-deploy)
Render/Vercel/Netlify
```

## 🎯 Two Approaches

### Approach 1: Push-Based Sync (Recommended) ✅
**Organization Repo → Personal Repo** (via GitHub Actions in org repo)

- ✅ Automatic on every push
- ✅ No manual intervention needed
- ✅ Works immediately after setup
- ✅ Recommended for most use cases

### Approach 2: Pull-Based Sync
**Personal Repo → Pulls from Organization Repo** (via GitHub Actions in personal repo)

- ⚠️ Requires scheduled checks or manual trigger
- ⚠️ Slight delay (up to 1 hour with hourly schedule)
- ✅ Good for backup or manual control

**We'll use Approach 1 (Push-Based) as it's more reliable and immediate.**

---

## 🎯 Setup Steps (Approach 1: Push-Based)

### Step 1: Create Personal Access Token (PAT)

You need a GitHub Personal Access Token with permissions to push to your personal repo.

1. **Go to GitHub Settings:**
   - Click your profile picture → **Settings**
   - Navigate to **Developer settings** → **Personal access tokens** → **Tokens (classic)**
   - Or go directly: https://github.com/settings/tokens

2. **Generate New Token:**
   - Click **"Generate new token"** → **"Generate new token (classic)"**
   - Give it a name: `OS-Atlas-Deployment-Sync`
   - Set expiration (recommended: 90 days or custom)
   - Select scopes:
     - ✅ **`repo`** (Full control of private repositories)
     - ✅ **`workflow`** (Update GitHub Action workflows)

3. **Copy the Token:**
   - ⚠️ **IMPORTANT:** Copy the token immediately (you won't see it again!)
   - Save it securely (password manager recommended)

### Step 2: Add Secrets to Organization Repo

1. **Go to Organization Repo:**
   - Navigate to your organization repository on GitHub
   - Go to **Settings** → **Secrets and variables** → **Actions**

2. **Add Repository Secrets:**

   **Secret 1: `DEPLOYMENT_REPO_TOKEN`**
   - Name: `DEPLOYMENT_REPO_TOKEN`
   - Value: Your Personal Access Token from Step 1
   - Click **"Add secret"**

   **Secret 2: `DEPLOYMENT_REPO`**
   - Name: `DEPLOYMENT_REPO`
   - Value: `your-username/os-atlas` (your personal repo in format: `owner/repo-name`)
   - Example: `pratyksh/os-atlas-deployment`
   - Click **"Add secret"**

### Step 3: Verify Workflow File

The workflow file `.github/workflows/sync-to-deployment-repo.yml` should already be in your organization repo. It will:

- ✅ Trigger on every push to `main` branch
- ✅ Sync all changes to your personal repo
- ✅ Preserve commit history
- ✅ Handle branch creation automatically

### Step 4: Test the Sync

1. **Make a test change in Organization Repo:**
   ```bash
   # In organization repo
   echo "# Test sync" >> TEST_SYNC.md
   git add TEST_SYNC.md
   git commit -m "Test: Sync to deployment repo"
   git push origin main
   ```

2. **Check GitHub Actions:**
   - Go to **Actions** tab in organization repo
   - You should see "Sync to Deployment Repo" workflow running
   - Wait for it to complete (usually 30-60 seconds)

3. **Verify in Personal Repo:**
   - Go to your personal repo
   - Check if `TEST_SYNC.md` appears
   - Check the commit history matches

4. **Verify Deployment:**
   - Render/Vercel/Netlify should automatically detect the push
   - Check deployment logs in respective platforms

## 🔄 How It Works

### Automatic Sync Flow

1. **Developer pushes to Organization Repo:**
   ```bash
   git push origin main
   ```

2. **GitHub Actions triggers:**
   - Workflow runs automatically
   - Checks out organization repo
   - Pushes changes to personal repo using PAT

3. **Personal Repo receives changes:**
   - All commits, branches, and tags are synced
   - Deployment platforms detect the push

4. **Deployment triggers:**
   - Render: Auto-deploys backend
   - Vercel/Netlify: Auto-deploys frontend

### Manual Sync

You can also trigger sync manually:

1. Go to **Actions** tab in organization repo
2. Select **"Sync to Deployment Repo"** workflow
3. Click **"Run workflow"** → **"Run workflow"**

## 🔧 Configuration Options

### Sync Specific Branches Only

Edit `.github/workflows/sync-to-deployment-repo.yml`:

```yaml
on:
  push:
    branches:
      - main
      - production  # Add specific branches
```

### Exclude Certain Files/Folders

Add to workflow before push:

```yaml
- name: Exclude files
  run: |
    git rm -r --cached path/to/exclude || true
    git commit -m "Exclude files from sync" || true
```

### Sync on Schedule (Backup)

The workflow already includes a scheduled sync every 6 hours as backup. To change:

```yaml
schedule:
  - cron: '0 */6 * * *'  # Every 6 hours
  # Or daily at midnight:
  # - cron: '0 0 * * *'
```

## 🛠️ Troubleshooting

### Sync Fails with "Permission Denied"

**Problem:** PAT doesn't have correct permissions

**Solution:**
1. Regenerate PAT with `repo` scope
2. Update `DEPLOYMENT_REPO_TOKEN` secret
3. Re-run workflow

### Sync Fails with "Repository Not Found"

**Problem:** `DEPLOYMENT_REPO` secret is incorrect

**Solution:**
1. Verify format: `username/repo-name` (no `https://github.com/`)
2. Ensure personal repo exists
3. Check PAT has access to personal repo

### Changes Not Appearing in Personal Repo

**Problem:** Workflow didn't run or failed silently

**Solution:**
1. Check **Actions** tab for errors
2. Verify secrets are set correctly
3. Check workflow file syntax
4. Manually trigger workflow

### Deployment Not Triggering

**Problem:** Personal repo push didn't trigger deployment

**Solution:**
1. Verify deployment platform is connected to personal repo
2. Check deployment platform logs
3. Ensure webhook is configured
4. Verify branch name matches (usually `main`)

### Conflicts Between Repos

**Problem:** Personal repo has changes that conflict

**Solution:**
The workflow uses `--force-with-lease` which is safe:
- Won't overwrite if personal repo has new commits
- Will sync if personal repo is behind
- If conflicts occur, manually resolve in personal repo

## 🔐 Security Best Practices

1. **Token Security:**
   - ✅ Use fine-grained PATs (if available)
   - ✅ Set expiration dates
   - ✅ Rotate tokens regularly
   - ✅ Never commit tokens to code

2. **Repository Access:**
   - ✅ Keep personal repo private
   - ✅ Limit who can access organization repo
   - ✅ Use branch protection rules

3. **Workflow Security:**
   - ✅ Review workflow changes in PRs
   - ✅ Use `--force-with-lease` (already configured)
   - ✅ Monitor Actions logs regularly

## 📊 Monitoring

### Check Sync Status

1. **Organization Repo:**
   - Go to **Actions** tab
   - Look for "Sync to Deployment Repo" runs
   - Green checkmark = success ✅
   - Red X = failed ❌

2. **Personal Repo:**
   - Check commit history
   - Verify latest commit matches organization repo
   - Check branch protection status

### Set Up Notifications

Add to workflow for notifications:

```yaml
- name: Notify on failure
  if: failure()
  uses: actions/github-script@v7
  with:
    script: |
      // Send notification (Discord, Slack, Email, etc.)
```

## 🎯 Alternative: Manual Sync Script

If you prefer manual control, create a script:

```bash
#!/bin/bash
# sync-to-deployment.sh

ORG_REPO="your-org/os-atlas"
PERSONAL_REPO="your-username/os-atlas-deployment"
PAT="your_personal_access_token"

git remote add deployment https://${PAT}@github.com/${PERSONAL_REPO}.git || true
git push deployment main:main
```

Run manually when needed:
```bash
chmod +x sync-to-deployment.sh
./sync-to-deployment.sh
```

## 📝 Summary

**Quick Checklist:**
- [ ] Created Personal Access Token with `repo` scope
- [ ] Added `DEPLOYMENT_REPO_TOKEN` secret to organization repo
- [ ] Added `DEPLOYMENT_REPO` secret (format: `username/repo-name`)
- [ ] Verified workflow file exists
- [ ] Tested sync with a test commit
- [ ] Verified deployment triggers automatically

## 🔄 Alternative: Pull-Based Sync (Approach 2)

If you prefer to have the sync workflow in your **personal repo** instead:

### Setup for Pull-Based:

1. **Add secrets to PERSONAL repo:**
   - `ORG_REPO_TOKEN`: Personal Access Token with access to organization repo
   - `ORG_REPO`: Organization repo name (format: `org-name/repo-name`)

2. **Use workflow:** `.github/workflows/sync-from-org-repo.yml`

3. **Limitations:**
   - Runs on schedule (hourly) or manual trigger
   - Not immediate like push-based sync

**Recommendation:** Use Approach 1 (push-based) for automatic, immediate syncing.

---

## 🆘 Need Help?

- Check GitHub Actions logs for detailed error messages
- Verify all secrets are set correctly
- Ensure personal repo exists and is accessible
- Test PAT permissions manually

---

**Note:** This setup ensures your personal deployment repo stays in sync with your organization development repo automatically, triggering deployments on Render/Vercel/Netlify without manual intervention.

