# Deployment Guide

This guide covers deploying OS Atlas to production:
- **Backend**: Render
- **Frontend**: Vercel or Netlify

## 🔄 Repository Sync Setup

If you're using a **personal repo for deployment** and an **organization repo for development**, you'll need to set up automatic syncing.

**See [REPO_SYNC_SETUP.md](./REPO_SYNC_SETUP.md) for complete instructions.**

**Quick Summary:**
1. Create a GitHub Personal Access Token (PAT)
2. Add secrets to organization repo: `DEPLOYMENT_REPO_TOKEN` and `DEPLOYMENT_REPO`
3. The workflow `.github/workflows/sync-to-deployment-repo.yml` will automatically sync changes

**Flow:**
```
Organization Repo (Dev) → Auto-sync → Personal Repo (Deployment) → Auto-deploy → Render/Vercel/Netlify
```

---

## Prerequisites

1. GitHub repository with your code
2. MongoDB Atlas account (or MongoDB database)
3. Supabase account (for authentication)
4. Render account (for backend)
5. Vercel/Netlify account (for frontend)

---

## Backend Deployment on Render

### Step 1: Create a New Web Service on Render

1. Go to [Render Dashboard](https://dashboard.render.com/)
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub repository
4. Select the repository: `OS-Atlas`

### Step 2: Configure Build Settings

- **Name**: `os-atlas-backend`
- **Environment**: `Node`
- **Region**: Choose closest to your users (e.g., `Oregon`)
- **Branch**: `main` (or your production branch)
- **Root Directory**: `backend`
- **Build Command**: `npm install && npm run build`
- **Start Command**: `npm start`

### Step 3: Set Environment Variables

In Render dashboard, go to **Environment** tab and add:

```env
NODE_ENV=production
PORT=10000

# MongoDB
MONGO_URI=your_mongodb_connection_string

# JWT & Session
JWT_SECRET=your_secure_jwt_secret_min_32_chars
SESSION_SECRET=your_secure_session_secret_min_32_chars

# OAuth - GitHub
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret

# OAuth - Google
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# SMTP Email Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM=your_email@gmail.com

# URLs (Update with your actual URLs after deployment)
BACKEND_URL=https://os-atlas-backend.onrender.com
FRONTEND_URL=https://your-frontend-domain.vercel.app
```

**Important Notes:**
- Generate secure secrets: `openssl rand -base64 32`
- For Gmail SMTP, use [App Passwords](https://support.google.com/accounts/answer/185833)
- Update `BACKEND_URL` and `FRONTEND_URL` after deployment

### Step 4: Deploy

1. Click **"Create Web Service"**
2. Render will automatically build and deploy
3. Wait for deployment to complete
4. Copy your backend URL (e.g., `https://os-atlas-backend.onrender.com`)

### Step 5: Update CORS Settings

After deployment, update `FRONTEND_URL` in Render environment variables with your frontend URL.

---

## Frontend Deployment on Vercel

### Step 1: Import Project

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click **"Add New..."** → **"Project"**
3. Import your GitHub repository: `OS-Atlas`

### Step 2: Configure Project

- **Framework Preset**: `Next.js`
- **Root Directory**: `frontend`
- **Build Command**: `npm run build` (auto-detected)
- **Output Directory**: `.next` (auto-detected)
- **Install Command**: `npm install`

### Step 3: Set Environment Variables

In **Environment Variables** section, add:

```env
NEXT_PUBLIC_API_BASE_URL=https://os-atlas-backend.onrender.com
```

**Important**: Replace with your actual Render backend URL.

### Step 4: Deploy

1. Click **"Deploy"**
2. Vercel will build and deploy automatically
3. Your site will be available at `https://your-project.vercel.app`

### Step 5: Custom Domain (Optional)

1. Go to **Settings** → **Domains**
2. Add your custom domain
3. Follow DNS configuration instructions

---

## Frontend Deployment on Netlify

### Step 1: Import Project

1. Go to [Netlify Dashboard](https://app.netlify.com/)
2. Click **"Add new site"** → **"Import an existing project"**
3. Connect to GitHub and select `OS-Atlas`

### Step 2: Configure Build Settings

- **Base directory**: `frontend`
- **Build command**: `npm run build`
- **Publish directory**: `.next`
- **Node version**: `20`

### Step 3: Set Environment Variables

In **Site settings** → **Environment variables**, add:

```env
NEXT_PUBLIC_API_BASE_URL=https://os-atlas-backend.onrender.com
NODE_ENV=production
```

**Important**: Replace with your actual Render backend URL.

### Step 4: Deploy

1. Click **"Deploy site"**
2. Netlify will build and deploy automatically
3. Your site will be available at `https://random-name.netlify.app`

### Step 5: Custom Domain (Optional)

1. Go to **Domain settings**
2. Click **"Add custom domain"**
3. Follow DNS configuration instructions

---

## Post-Deployment Checklist

### Backend (Render)

- [ ] Verify backend is running: `https://your-backend.onrender.com/health`
- [ ] Check logs for any errors
- [ ] Update `FRONTEND_URL` in environment variables
- [ ] Test API endpoints
- [ ] Verify MongoDB connection
- [ ] Test OAuth flows (GitHub/Google)

### Frontend (Vercel/Netlify)

- [ ] Verify frontend is accessible
- [ ] Test login/signup flows
- [ ] Verify API calls to backend
- [ ] Check browser console for errors
- [ ] Test authentication flows
- [ ] Verify CORS is working

### Security

- [ ] All secrets are in environment variables (not in code)
- [ ] MongoDB Atlas IP whitelist includes Render IPs
- [ ] CORS is properly configured
- [ ] HTTPS is enabled (automatic on Vercel/Netlify/Render)
- [ ] Environment variables are marked as "Secret" where applicable

---

## Troubleshooting

### Backend Issues

**MongoDB Connection Failed:**
- Check MongoDB Atlas IP whitelist (add `0.0.0.0/0` for Render)
- Verify `MONGO_URI` is correct
- Check MongoDB Atlas cluster is running

**Build Fails:**
- Check Node.js version compatibility
- Verify all dependencies in `package.json`
- Check build logs in Render dashboard

**CORS Errors:**
- Verify `FRONTEND_URL` matches your frontend domain exactly
- Check backend CORS configuration
- Ensure credentials are enabled

### Frontend Issues

**API Calls Fail:**
- Verify `NEXT_PUBLIC_API_BASE_URL` is set correctly
- Check backend is running and accessible
- Verify CORS configuration on backend

**Build Fails:**
- Check Node.js version (should be 20+)
- Clear `.next` folder and rebuild
- Check for TypeScript errors

**Environment Variables Not Working:**
- Ensure variables start with `NEXT_PUBLIC_` for client-side access
- Redeploy after adding new variables
- Check variable names match exactly

---

## Environment Variables Reference

### Backend (Render)

| Variable | Required | Description |
|----------|----------|-------------|
| `MONGO_URI` | ✅ | MongoDB connection string |
| `JWT_SECRET` | ✅ | Secret for JWT tokens (min 32 chars) |
| `SESSION_SECRET` | ✅ | Secret for sessions (min 32 chars) |
| `GITHUB_CLIENT_ID` | ✅ | GitHub OAuth client ID |
| `GITHUB_CLIENT_SECRET` | ✅ | GitHub OAuth client secret |
| `GOOGLE_CLIENT_ID` | ✅ | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | ✅ | Google OAuth client secret |
| `SUPABASE_URL` | ✅ | Supabase project URL |
| `SUPABASE_ANON_KEY` | ✅ | Supabase anonymous key |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Supabase service role key |
| `SMTP_HOST` | ✅ | SMTP server hostname |
| `SMTP_USER` | ✅ | SMTP username/email |
| `SMTP_PASS` | ✅ | SMTP password/app password |
| `SMTP_FROM` | ✅ | From email address |
| `BACKEND_URL` | ✅ | Your Render backend URL |
| `FRONTEND_URL` | ✅ | Your frontend URL (Vercel/Netlify) |

### Frontend (Vercel/Netlify)

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_API_BASE_URL` | ✅ | Your Render backend URL |

---

## Updating Deployments

### Backend Updates

1. Push changes to `main` branch
2. Render will automatically redeploy
3. Check deployment logs for errors

### Frontend Updates

1. Push changes to `main` branch
2. Vercel/Netlify will automatically redeploy
3. Check deployment logs for errors

---

## Support

For issues:
1. Check deployment logs
2. Verify environment variables
3. Test endpoints manually
4. Check MongoDB/Supabase connections

---

## Additional Resources

- [Render Documentation](https://render.com/docs)
- [Vercel Documentation](https://vercel.com/docs)
- [Netlify Documentation](https://docs.netlify.com/)
- [Next.js Deployment](https://nextjs.org/docs/deployment)

