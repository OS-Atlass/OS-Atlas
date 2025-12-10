# ✅ Google Cloud SDK Installation Complete

## Installation Status

✅ Google Cloud SDK has been installed successfully using the direct installation method.

## Next Steps

### 1. Login to Google Cloud

```bash
gcloud auth login
```

This will open a browser window for you to authenticate.

### 2. Create or Select a Project

```bash
# Create a new project
gcloud projects create os-atlas-backend --name="OS Atlas Backend"

# Or use an existing project
gcloud config set project YOUR_PROJECT_ID
```

### 3. Enable Billing

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to **Billing** → **Link a billing account**
3. Link your billing account (the $300 free credits will be applied automatically)

### 4. Enable Required APIs

```bash
gcloud services enable cloudbuild.googleapis.com
gcloud services enable run.googleapis.com
gcloud services enable containerregistry.googleapis.com
gcloud services enable secretmanager.googleapis.com
```

### 5. Store Your Secrets

Before deploying, you need to store all your secrets in Google Secret Manager:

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

### 6. Deploy to Cloud Run

```bash
cd backend
./deploy-cloud-run.sh
```

Or manually:

```bash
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

## Important Notes

1. **PATH**: The gcloud command has been added to your PATH. If you open a new terminal, it will be available automatically.

2. **If gcloud command not found**: Run:
   ```bash
   export PATH="$HOME/google-cloud-sdk/bin:$PATH"
   ```

3. **Docker**: Make sure Docker is installed and running:
   ```bash
   docker --version
   ```

4. **MongoDB Atlas**: Update your MongoDB Atlas IP whitelist to allow Cloud Run (or use 0.0.0.0/0 for development)

## Quick Verification

```bash
# Check gcloud is working
gcloud --version

# Check if you're logged in
gcloud auth list

# Check current project
gcloud config get-value project
```

## Cost Optimization

With $300 free credits:
- **First 2 million requests**: FREE
- **First 360,000 GB-seconds**: FREE  
- **Estimated monthly cost**: $0-10 for small-medium traffic

Your credits should last **months to years** for a typical application!

## Documentation

- Full guide: `CLOUD-RUN-DEPLOYMENT.md`
- Quick start: `QUICK-START-CLOUD-RUN.md`


