# 🔧 Fix Vercel Frontend Deployment

## Problem

The frontend deployment on Vercel is failing with:
- "Git author guptapratykshh must have access to the project on Vercel to create deployments."
- "Deployment has failed."

## Solution

### Step 1: Verify Vercel Project Settings

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Find your project (likely `os-atlas-main` or similar)
3. Go to **Settings** → **Git**
4. Verify:
   - **Repository**: Should be `OS-Atlass/OS-Atlas` (not `guptapratykshh/OS-Atlas-main`)
   - **Production Branch**: Should be `main`
   - **Root Directory**: Should be `frontend`

### Step 2: Fix Repository Connection

If the repository is wrong:

1. Go to **Settings** → **Git**
2. Click **Disconnect** (if wrong repo is connected)
3. Click **Connect Git Repository**
4. Select `OS-Atlass/OS-Atlas`
5. Configure:
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Next.js`
   - **Build Command**: `npm run build` (auto-detected)
   - **Output Directory**: `.next` (auto-detected)
   - **Install Command**: `npm install` (auto-detected)

### Step 3: Set Environment Variables

Go to **Settings** → **Environment Variables** and add:

```bash
NEXT_PUBLIC_API_BASE_URL=https://os-atlas-backend-689708011722.us-central1.run.app
NEXT_PUBLIC_API_URL=https://os-atlas-backend-689708011722.us-central1.run.app
NEXT_PUBLIC_SUPABASE_URL=https://uapidlrxmswhzwuibtqn.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVhcGlkbHJ4bXN3aHp3dWlidHFuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI1NDM4NTgsImV4cCI6MjA3ODExOTg1OH0.IfMzBhVq2z4_OoprDYCpbnf2_vOky5HjzHoMCzXwMno
NEXT_PUBLIC_URL=https://osatlas.tech
```

**Important**: Set these for **Production**, **Preview**, and **Development** environments.

### Step 4: Grant Vercel Access

If you see "Git author must have access":

1. Go to [GitHub Settings](https://github.com/settings/applications)
2. Go to **Authorized OAuth Apps**
3. Find **Vercel**
4. Click **Grant** or **Re-authorize**
5. Make sure Vercel has access to `OS-Atlass/OS-Atlas` repository

### Step 5: Trigger New Deployment

After fixing settings:

1. Go to **Deployments** tab
2. Click **Redeploy** on the latest deployment
3. Or push a new commit to `main` branch:

```bash
cd /Users/pratyksh/Desktop/OS-Atlas
git add .
git commit -m "Trigger Vercel deployment"
git push origin main
```

### Step 6: Verify Deployment

1. Wait for deployment to complete (2-5 minutes)
2. Check deployment logs for errors
3. Test the site:
   - Visit your Vercel URL
   - Try the subscription form
   - Should connect to backend at: `https://os-atlas-backend-689708011722.us-central1.run.app`

## Quick Fix Script

Run this to push changes and trigger deployment:

```bash
cd /Users/pratyksh/Desktop/OS-Atlas
git add .
git commit -m "Update frontend for production deployment"
git push origin main
```

Then verify in Vercel dashboard that deployment starts.

## Troubleshooting

### Deployment Still Failing?

1. **Check Build Logs**:
   - Go to Vercel → Deployments → Click on failed deployment
   - Check "Build Logs" tab
   - Look for errors

2. **Common Issues**:
   - Missing environment variables → Add them in Settings
   - Wrong root directory → Set to `frontend` in Settings
   - Build errors → Check `frontend/package.json` and dependencies

3. **Clear Cache**:
   - Go to Settings → General
   - Click "Clear Build Cache"
   - Redeploy

## Current Backend URL

✅ Backend is deployed and working:
- URL: `https://os-atlas-backend-689708011722.us-central1.run.app`
- Health: `/health` ✅
- Leads: `/api/leads` ✅

Make sure frontend uses this URL in Vercel environment variables!

