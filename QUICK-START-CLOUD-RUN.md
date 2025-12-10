# Quick Start: Deploy to Google Cloud Run

## 🚀 Fast Deployment (5 minutes)

### Step 1: Install Google Cloud SDK

```bash
# macOS
brew install --cask google-cloud-sdk

# Or download from: https://cloud.google.com/sdk/docs/install
```

### Step 2: Login and Setup

```bash
# Login to Google Cloud
gcloud auth login

# Create a project (replace with your project name)
gcloud projects create os-atlas-backend

# Set as default
gcloud config set project os-atlas-backend

# Enable billing (link your $300 free credits)
# Go to: https://console.cloud.google.com/billing
```

### Step 3: Store Secrets

```bash
# From your backend/.env file, create secrets:
gcloud secrets create mongodb-uri --data-file=- <<< "your-mongodb-uri"
gcloud secrets create jwt-secret --data-file=- <<< "your-jwt-secret"
gcloud secrets create session-secret --data-file=- <<< "your-session-secret"
gcloud secrets create github-client-id --data-file=- <<< "your-github-client-id"
gcloud secrets create github-client-secret --data-file=- <<< "your-github-client-secret"
gcloud secrets create github-token --data-file=- <<< "your-github-token"
gcloud secrets create github-token-enc-key --data-file=- <<< "your-github-token-enc-key"
gcloud secrets create google-client-id --data-file=- <<< "your-google-client-id"
gcloud secrets create google-client-secret --data-file=- <<< "your-google-client-secret"
gcloud secrets create supabase-url --data-file=- <<< "your-supabase-url"
gcloud secrets create supabase-anon-key --data-file=- <<< "your-supabase-anon-key"
gcloud secrets create supabase-service-role-key --data-file=- <<< "your-supabase-service-role-key"
gcloud secrets create smtp-host --data-file=- <<< "your-smtp-host"
gcloud secrets create smtp-user --data-file=- <<< "your-smtp-user"
gcloud secrets create smtp-pass --data-file=- <<< "your-smtp-password"
gcloud secrets create smtp-from --data-file=- <<< "your-smtp-from-email"
```

### Step 4: Deploy

```bash
# Option A: Use the deployment script (recommended)
cd backend
./deploy-cloud-run.sh

# Option B: Manual deployment
cd backend
docker build -t gcr.io/$(gcloud config get-value project)/os-atlas-backend .
docker push gcr.io/$(gcloud config get-value project)/os-atlas-backend

gcloud run deploy os-atlas-backend \
  --image gcr.io/$(gcloud config get-value project)/os-atlas-backend \
  --region us-central1 \
  --platform managed \
  --allow-unauthenticated \
  --port 8080 \
  --memory 512Mi \
  --cpu 1 \
  --set-secrets="MONGO_URI=mongodb-uri:latest,JWT_SECRET=jwt-secret:latest,SESSION_SECRET=session-secret:latest,GITHUB_CLIENT_ID=github-client-id:latest,GITHUB_CLIENT_SECRET=github-client-secret:latest,GITHUB_TOKEN=github-token:latest,GITHUB_TOKEN_ENC_KEY=github-token-enc-key:latest,GOOGLE_CLIENT_ID=google-client-id:latest,GOOGLE_CLIENT_SECRET=google-client-secret:latest,SUPABASE_URL=supabase-url:latest,SUPABASE_ANON_KEY=supabase-anon-key:latest,SUPABASE_SERVICE_ROLE_KEY=supabase-service-role-key:latest,SMTP_HOST=smtp-host:latest,SMTP_USER=smtp-user:latest,SMTP_PASS=smtp-pass:latest,SMTP_FROM=smtp-from:latest" \
  --set-env-vars="NODE_ENV=production,SMTP_PORT=587,SMTP_SECURE=false"
```

### Step 5: Get Your Service URL

```bash
gcloud run services describe os-atlas-backend --region us-central1 --format 'value(status.url)'
```

### Step 6: Update Environment Variables

```bash
# Get your service URL first
SERVICE_URL=$(gcloud run services describe os-atlas-backend --region us-central1 --format 'value(status.url)')

# Update with your frontend URL
gcloud run services update os-atlas-backend \
  --region us-central1 \
  --update-env-vars "FRONTEND_URL=https://your-frontend.com,BACKEND_URL=${SERVICE_URL}"
```

### Step 7: Test

```bash
# Test health endpoint
curl https://your-service-url.run.app/health

# Should return: {"status":"ok"}
```

## 💰 Cost Estimate

With $300 free credits, you can run:
- **~750 hours** of Cloud Run (512Mi, 1 CPU)
- **~2 million requests** (first 2M are free)
- **~360,000 GB-seconds** of compute time

**Estimated monthly cost for small-medium traffic**: $0-10/month

## 📝 Important Notes

1. **MongoDB Atlas**: Whitelist Cloud Run IPs (or use 0.0.0.0/0 for development)
2. **CORS**: Update `server.ts` to include your frontend domain
3. **OAuth Callbacks**: Update GitHub/Google OAuth apps with Cloud Run URL
4. **Secrets**: Never commit secrets to git (already in `.gitignore`)

## 🔄 Update Deployment

```bash
# Rebuild and redeploy
cd backend
./deploy-cloud-run.sh
```

## 📚 Full Documentation

See `CLOUD-RUN-DEPLOYMENT.md` for detailed instructions.


