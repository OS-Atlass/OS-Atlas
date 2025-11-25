# Repository Sync - Configured for Your Setup

## 📋 Your Configuration

**Organization Repo (Development):**
- Where developers work and make changes

**Personal Repo (Deployment):**
- **Repository:** `guptapratykshh/OS-Atlas-main`
- **URL:** https://github.com/guptapratykshh/OS-Atlas-main/
- **Purpose:** Used for deployment to Render/Vercel/Netlify

## ⚙️ Required Secrets

Add these secrets to your **Organization Repo**:

### Secret 1: `DEPLOYMENT_REPO_TOKEN`
- **Value:** Your GitHub Personal Access Token (PAT)
- **How to create:** See instructions below

### Secret 2: `DEPLOYMENT_REPO`
- **Value:** `guptapratykshh/OS-Atlas-main`
- **Format:** `owner/repo-name` (no `https://github.com/`)

## 🚀 Quick Setup (3 Steps)

### Step 1: Create Personal Access Token

1. Go to: https://github.com/settings/tokens
2. Click **"Generate new token"** → **"Generate new token (classic)"**
3. Configure:
   - **Note:** `OS-Atlas-Deployment-Sync`
   - **Expiration:** 90 days (or your preference)
   - **Scopes:** ✅ Check **`repo`** (Full control of private repositories)
4. Click **"Generate token"**
5. **COPY THE TOKEN** immediately (you won't see it again!)

### Step 2: Add Secrets to Organization Repo

1. Go to your **Organization Repo** on GitHub
2. Navigate to: **Settings** → **Secrets and variables** → **Actions**
3. Click **"New repository secret"**

   **Add Secret 1:**
   - **Name:** `DEPLOYMENT_REPO_TOKEN`
   - **Secret:** (paste your PAT from Step 1)
   - Click **"Add secret"**

   **Add Secret 2:**
   - **Name:** `DEPLOYMENT_REPO`
   - **Secret:** `guptapratykshh/OS-Atlas-main`
   - Click **"Add secret"**

### Step 3: Test the Sync

1. Make a test commit in organization repo:
   ```bash
   echo "# Sync Test" >> SYNC_TEST.md
   git add SYNC_TEST.md
   git commit -m "Test: Verify sync to personal repo"
   git push origin main
   ```

2. Check GitHub Actions:
   - Go to **Actions** tab in organization repo
   - Look for "Sync to Deployment Repo" workflow
   - Wait for it to complete (30-60 seconds)

3. Verify in Personal Repo:
   - Go to: https://github.com/guptapratykshh/OS-Atlas-main
   - Check if `SYNC_TEST.md` appears
   - Verify commit history matches

4. Verify Deployment:
   - Check Render/Vercel/Netlify dashboards
   - New deployment should be triggered automatically

## ✅ Verification Checklist

- [ ] Personal Access Token created with `repo` scope
- [ ] `DEPLOYMENT_REPO_TOKEN` secret added to organization repo
- [ ] `DEPLOYMENT_REPO` secret set to `guptapratykshh/OS-Atlas-main`
- [ ] Test commit pushed to organization repo
- [ ] GitHub Actions workflow completed successfully
- [ ] Changes appear in personal repo: https://github.com/guptapratykshh/OS-Atlas-main
- [ ] Deployment triggered on Render/Vercel/Netlify

## 🔄 How It Works

```
Developer pushes to Organization Repo
    ↓
GitHub Actions triggers automatically
    ↓
Syncs to: guptapratykshh/OS-Atlas-main
    ↓
Personal repo push triggers deployments
    ↓
Render (Backend) + Vercel/Netlify (Frontend) auto-deploy
```

## 🛠️ Troubleshooting

### "Permission Denied" Error

**Problem:** PAT doesn't have correct permissions

**Solution:**
1. Regenerate PAT with `repo` scope
2. Update `DEPLOYMENT_REPO_TOKEN` secret
3. Re-run workflow

### "Repository Not Found" Error

**Problem:** Secret format is incorrect

**Solution:**
- Ensure `DEPLOYMENT_REPO` is exactly: `guptapratykshh/OS-Atlas-main`
- No `https://github.com/` prefix
- No `.git` suffix
- Check spelling and case sensitivity

### Sync Not Triggering

**Problem:** Workflow not running

**Solution:**
1. Check workflow file exists: `.github/workflows/sync-to-deployment-repo.yml`
2. Verify it's in the `main` branch
3. Check Actions tab for any errors
4. Manually trigger: Actions → Sync to Deployment Repo → Run workflow

### Changes Not Appearing

**Problem:** Sync completed but changes not visible

**Solution:**
1. Check personal repo: https://github.com/guptapratykshh/OS-Atlas-main
2. Refresh the page
3. Check commit history
4. Verify branch name matches (usually `main`)

## 📊 Monitoring

### Check Sync Status

**Organization Repo:**
- Go to **Actions** tab
- Look for "Sync to Deployment Repo" workflow
- ✅ Green = Success
- ❌ Red = Failed (check logs)

**Personal Repo:**
- Visit: https://github.com/guptapratykshh/OS-Atlas-main
- Check latest commits match organization repo
- Verify branch is up to date

## 🔐 Security Notes

- ✅ Keep personal repo private
- ✅ Rotate PAT every 90 days
- ✅ Never commit tokens to code
- ✅ Use branch protection rules
- ✅ Review Actions logs regularly

## 📝 Next Steps

1. ✅ Complete the 3 setup steps above
2. ✅ Test with a commit
3. ✅ Verify deployment triggers
4. ✅ Set up deployments on Render/Vercel/Netlify (see DEPLOYMENT.md)

## 🆘 Need Help?

- Check GitHub Actions logs for detailed errors
- Verify all secrets are set correctly
- Ensure personal repo exists and is accessible: https://github.com/guptapratykshh/OS-Atlas-main
- Test PAT permissions manually

---

**Your Personal Repo:** https://github.com/guptapratykshh/OS-Atlas-main

**Once configured, every push to organization repo will automatically sync to your personal repo and trigger deployments!** 🚀

