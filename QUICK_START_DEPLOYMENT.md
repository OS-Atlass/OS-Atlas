# Quick Start Deployment Guide

## 🚀 Fast Deployment Steps

### Backend on Render (5 minutes)

1. **Go to Render Dashboard** → [dashboard.render.com](https://dashboard.render.com)
2. **New +** → **Web Service**
3. **Connect GitHub** → Select `OS-Atlas` repo
4. **Configure:**
   - Name: `os-atlas-backend`
   - Root Directory: `backend`
   - Build: `npm install && npm run build`
   - Start: `npm start`
5. **Add Environment Variables** (copy from `.env_examples` in backend folder)
6. **Deploy!** → Copy your backend URL

### Frontend on Vercel (3 minutes)

1. **Go to Vercel Dashboard** → [vercel.com/dashboard](https://vercel.com/dashboard)
2. **Add New Project** → Import `OS-Atlas` repo
3. **Configure:**
   - Framework: `Next.js` (auto-detected)
   - Root Directory: `frontend`
4. **Environment Variable:**
   - `NEXT_PUBLIC_API_BASE_URL` = `https://your-backend.onrender.com`
5. **Deploy!**

### Frontend on Netlify (3 minutes)

1. **Go to Netlify Dashboard** → [app.netlify.com](https://app.netlify.com)
2. **Add new site** → **Import from Git** → Select `OS-Atlas`
3. **Configure:**
   - Base directory: `frontend`
   - Build command: `npm run build`
   - Publish directory: `.next`
4. **Environment Variables:**
   - `NEXT_PUBLIC_API_BASE_URL` = `https://your-backend.onrender.com`
5. **Deploy!**

## ⚙️ Required Environment Variables

### Backend (Render)

**Copy these from your `.env` file or `.env_examples`:**

```bash
MONGO_URI=your_mongodb_uri
JWT_SECRET=generate_with_openssl_rand_base64_32
SESSION_SECRET=generate_with_openssl_rand_base64_32
GITHUB_CLIENT_ID=your_github_oauth_id
GITHUB_CLIENT_SECRET=your_github_oauth_secret
GOOGLE_CLIENT_ID=your_google_oauth_id
GOOGLE_CLIENT_SECRET=your_google_oauth_secret
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_key
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM=your_email@gmail.com
BACKEND_URL=https://os-atlas-backend.onrender.com
FRONTEND_URL=https://your-frontend.vercel.app
```

**Generate secrets:**
```bash
openssl rand -base64 32  # Run twice for JWT_SECRET and SESSION_SECRET
```

### Frontend (Vercel/Netlify)

```bash
NEXT_PUBLIC_API_BASE_URL=https://your-backend.onrender.com
```

## ✅ Post-Deployment Checklist

- [ ] Backend health check: `https://your-backend.onrender.com/health`
- [ ] Frontend loads without errors
- [ ] Login/Signup works
- [ ] API calls succeed (check browser console)
- [ ] MongoDB connection works (check Render logs)
- [ ] OAuth redirects work (update OAuth app URLs)

## 🔧 Common Issues

**CORS Errors?**
- Update `FRONTEND_URL` in Render with exact frontend URL
- Check backend logs for CORS errors

**Build Fails?**
- Check Node.js version (should be 20+)
- Verify all dependencies in `package.json`
- Check build logs for specific errors

**API Not Working?**
- Verify `NEXT_PUBLIC_API_BASE_URL` is set correctly
- Check backend is running (health endpoint)
- Verify CORS settings

## 📚 Full Documentation

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed instructions.

