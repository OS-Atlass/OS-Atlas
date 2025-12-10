# Google Cloud Run Deployment Guide

This guide will help you deploy your OS Atlas backend to Google Cloud Run using the $300 free credits.

## Prerequisites

1. **Google Cloud Account** with $300 free credits
2. **Google Cloud SDK (gcloud)** installed
3. **Docker** installed (for local testing)
4. **MongoDB Atlas** account (or other MongoDB instance)

## Step 1: Install Google Cloud SDK

### macOS
```bash
# Using Homebrew
brew install --cask google-cloud-sdk

# Or download from: https://cloud.google.com/sdk/docs/install
```

### Verify Installation
```bash
gcloud --version
```

## Step 2: Initialize Google Cloud Project

```bash
# Login to Google Cloud
gcloud auth login

# Create a new project (or use existing)
gcloud projects create os-atlas-project --name="OS Atlas"

# Set the project as default
gcloud config set project os-atlas-project

# Enable required APIs
gcloud services enable cloudbuild.googleapis.com
gcloud services enable run.googleapis.com
gcloud services enable containerregistry.googleapis.com
gcloud services enable secretmanager.googleapis.com
```

## Step 3: Configure Billing

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to **Billing** → **Link a billing account**
3. Link your billing account (the $300 free credits will be applied automatically)

## Step 4: Store Secrets in Secret Manager

Instead of hardcoding secrets, use Google Secret Manager:

```bash
# Set your secrets (replace with actual values)
gcloud secrets create mongodb-uri --data-file=- <<< "your-mongodb-connection-string"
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

## Step 5: Update Dockerfile for Cloud Run

Cloud Run requires the app to listen on the PORT environment variable. Update `server.ts` to use:

```typescript
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
});
```

## Step 6: Build and Deploy

### Option A: Using Cloud Build (Recommended)

```bash
# From the project root
gcloud builds submit --config=backend/cloudbuild.yaml
```

### Option B: Manual Deployment

```bash
# Build the Docker image
cd backend
docker build -t gcr.io/$(gcloud config get-value project)/os-atlas-backend .

# Push to Container Registry
docker push gcr.io/$(gcloud config get-value project)/os-atlas-backend

# Deploy to Cloud Run
gcloud run deploy os-atlas-backend \
  --image gcr.io/$(gcloud config get-value project)/os-atlas-backend \
  --region us-central1 \
  --platform managed \
  --allow-unauthenticated \
  --port 8080 \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 10 \
  --timeout 300 \
  --set-secrets="MONGO_URI=mongodb-uri:latest,JWT_SECRET=jwt-secret:latest,SESSION_SECRET=session-secret:latest,GITHUB_CLIENT_ID=github-client-id:latest,GITHUB_CLIENT_SECRET=github-client-secret:latest,GITHUB_TOKEN=github-token:latest,GITHUB_TOKEN_ENC_KEY=github-token-enc-key:latest,GOOGLE_CLIENT_ID=google-client-id:latest,GOOGLE_CLIENT_SECRET=google-client-secret:latest,SUPABASE_URL=supabase-url:latest,SUPABASE_ANON_KEY=supabase-anon-key:latest,SUPABASE_SERVICE_ROLE_KEY=supabase-service-role-key:latest,SMTP_HOST=smtp-host:latest,SMTP_USER=smtp-user:latest,SMTP_PASS=smtp-pass:latest,SMTP_FROM=smtp-from:latest" \
  --set-env-vars="NODE_ENV=production,FRONTEND_URL=https://your-frontend-domain.com,BACKEND_URL=https://os-atlas-backend-xxxxx-uc.a.run.app,SMTP_PORT=587,SMTP_SECURE=false"
```

## Step 7: Update Environment Variables

After deployment, get your Cloud Run URL:

```bash
gcloud run services describe os-atlas-backend --region us-central1 --format 'value(status.url)'
```

Update these environment variables:
- `BACKEND_URL`: Your Cloud Run service URL
- `FRONTEND_URL`: Your frontend domain

## Step 8: Configure CORS

Update your `server.ts` to include your Cloud Run URL in allowed origins:

```typescript
const allowedOrigins = [
  process.env.FRONTEND_URL,
  "https://your-frontend-domain.com",
  "http://localhost:3000", // For local development
];
```

## Step 9: Set Up Custom Domain (Optional)

```bash
# Map a custom domain
gcloud run domain-mappings create \
  --service os-atlas-backend \
  --domain api.yourdomain.com \
  --region us-central1
```

## Step 10: Monitor and Logs

```bash
# View logs
gcloud run services logs read os-atlas-backend --region us-central1

# Monitor in console
# https://console.cloud.google.com/run
```

## Cost Optimization Tips

1. **Use minimum instances**: Set `--min-instances 0` to scale to zero when not in use
2. **Memory**: Start with 512Mi, increase only if needed
3. **CPU**: Use 1 CPU for most workloads
4. **Timeout**: Set appropriate timeout (300s for API calls)
5. **Concurrency**: Default is 80 requests per instance (good for most cases)

## Estimated Monthly Costs (with free tier)

- **Cloud Run**: 
  - First 2 million requests: FREE
  - 360,000 GB-seconds: FREE
  - After free tier: ~$0.40 per million requests
- **Container Registry**: 
  - First 0.5 GB storage: FREE
  - After: ~$0.026 per GB/month
- **Secret Manager**: 
  - First 6 secrets: FREE
  - After: ~$0.06 per secret/month

**Total estimated cost**: $0-5/month for small to medium traffic (well within $300 free credits)

## Troubleshooting

### Issue: Container fails to start
- Check logs: `gcloud run services logs read os-atlas-backend --region us-central1`
- Verify PORT environment variable is set
- Check MongoDB connection string

### Issue: CORS errors
- Verify FRONTEND_URL is set correctly
- Check allowed origins in server.ts

### Issue: Secrets not found
- Verify secrets exist: `gcloud secrets list`
- Check secret names match in deployment command

### Issue: Out of memory
- Increase memory: `--memory 1Gi` or `--memory 2Gi`

## Continuous Deployment

Set up Cloud Build triggers for automatic deployment:

```bash
gcloud builds triggers create github \
  --repo-name=OS-Atlas \
  --repo-owner=your-github-username \
  --branch-pattern="^main$" \
  --build-config=backend/cloudbuild.yaml
```

## Security Best Practices

1. ✅ Use Secret Manager for all sensitive data
2. ✅ Enable Cloud Armor for DDoS protection
3. ✅ Use IAM roles with least privilege
4. ✅ Enable audit logging
5. ✅ Regularly rotate secrets

## Next Steps

1. Deploy your frontend (Vercel, Netlify, or Cloud Run)
2. Update frontend API URL to point to Cloud Run
3. Set up monitoring and alerts
4. Configure custom domain
5. Set up CI/CD pipeline


