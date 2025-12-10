# Enable Billing for create-a-project-a5c4c

## Quick Steps (2 minutes)

### 1. Enable Billing

**Click this link to enable billing:**
👉 **https://console.cloud.google.com/billing?project=create-a-project-a5c4c**

**Steps:**
1. Click the link above
2. Click "Link a billing account"
3. If you don't have one, create a new billing account
4. Your **$300 free credits** will be automatically applied
5. Link it to your project

### 2. Verify Billing is Enabled

After enabling billing, run this command:

```bash
cd backend
gcloud services enable secretmanager.googleapis.com
```

If it works without errors, billing is enabled! ✅

### 3. Deploy

Once billing is enabled, run:

```bash
cd backend
./deploy-all.sh
```

This will automatically:
- ✅ Enable all required APIs
- ✅ Create secrets from your .env file
- ✅ Build Docker image
- ✅ Push to Container Registry
- ✅ Deploy to Cloud Run

## Cost Estimate

With $300 free credits:
- **First 2 million requests**: FREE
- **First 360,000 GB-seconds**: FREE
- **Estimated monthly cost**: $0-10 for small-medium traffic

Your credits should last **months to years**!

## Need Help?

If you encounter any issues:
1. Make sure billing is linked to the project
2. Wait 1-2 minutes after enabling billing
3. Try enabling an API manually to verify


