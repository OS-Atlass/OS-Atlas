# Quick Start: Repository Sync Setup

## 🚀 5-Minute Setup

### Step 1: Create Personal Access Token (2 min)

1. Go to: https://github.com/settings/tokens
2. Click **"Generate new token (classic)"**
3. Name: `OS-Atlas-Sync`
4. Scopes: ✅ **`repo`** (Full control)
5. Click **"Generate token"**
6. **COPY THE TOKEN** (you won't see it again!)

### Step 2: Add Secrets to Organization Repo (2 min)

1. Go to your **Organization Repo** on GitHub
2. **Settings** → **Secrets and variables** → **Actions**
3. Click **"New repository secret"**

   **Secret 1:**
   - Name: `DEPLOYMENT_REPO_TOKEN`
   - Value: (paste your token from Step 1)
   - Click **"Add secret"**

   **Secret 2:**
   - Name: `DEPLOYMENT_REPO`
   - Value: `guptapratykshh/OS-Atlas-main` (your personal repo)
   - Click **"Add secret"**

### Step 3: Test It! (1 min)

1. Make a small change in organization repo:
   ```bash
   echo "Test sync" >> test.txt
   git add test.txt
   git commit -m "Test sync"
   git push origin main
   ```

2. Check **Actions** tab in organization repo
3. Wait 30 seconds
4. Check your personal repo - `test.txt` should appear! ✅

## ✅ Done!

Now every push to `main` in organization repo will automatically sync to your personal repo, which will trigger deployments on Render/Vercel/Netlify.

## 🔍 Verify It's Working

**Check sync status:**
- Organization repo → **Actions** tab → Look for "Sync to Deployment Repo" ✅

**Check personal repo:**
- Personal repo: https://github.com/guptapratykshh/OS-Atlas-main
- **Commits** → Should match organization repo

**Check deployment:**
- Render/Vercel/Netlify → Should show new deployment triggered

## 🆘 Troubleshooting

**Sync not working?**
- ✅ Check secrets are set correctly
- ✅ Verify PAT has `repo` scope
- ✅ Check Actions tab for error messages
- ✅ Ensure personal repo exists and is accessible

**See full guide:** [REPO_SYNC_SETUP.md](./REPO_SYNC_SETUP.md)

