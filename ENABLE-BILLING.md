# Enable Billing for Google Cloud Project

## Current Issue

Your project `smart-shoreline-458403-t1` does not have billing enabled. This is required for:
- Secret Manager API
- Some Cloud Run features

## Quick Fix (2 minutes)

### Step 1: Enable Billing

1. **Open the billing page:**
   ```
   https://console.cloud.google.com/billing?project=smart-shoreline-458403-t1
   ```

2. **Link a billing account:**
   - If you don't have a billing account, create one
   - Your $300 free credits will be automatically applied
   - Link it to your project

3. **Verify billing is enabled:**
   ```bash
   gcloud services enable secretmanager.googleapis.com
   ```
   If this works without errors, billing is enabled!

## Alternative: Use Environment Variables Instead of Secrets

If you want to deploy without Secret Manager (not recommended for production), you can pass environment variables directly:

```bash
gcloud run deploy os-atlas-backend \
  --image gcr.io/$(gcloud config get-value project)/os-atlas-backend \
  --region us-central1 \
  --set-env-vars="MONGO_URI=your-uri,JWT_SECRET=your-secret,..."
```

**⚠️ Warning**: This exposes secrets in the deployment command history. Use Secret Manager for production.

## After Enabling Billing

Once billing is enabled, run:

```bash
cd backend
./deploy-all.sh
```

This will:
1. ✅ Enable all required APIs
2. ✅ Create secrets from your .env file
3. ✅ Build and deploy your Docker image
4. ✅ Deploy to Cloud Run

## Cost Estimate

With $300 free credits:
- **First 2 million requests**: FREE
- **First 360,000 GB-seconds**: FREE
- **Estimated monthly cost**: $0-10 for small-medium traffic

Your credits should last **months to years**!


