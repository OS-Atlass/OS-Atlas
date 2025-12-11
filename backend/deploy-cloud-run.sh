#!/bin/bash

# Google Cloud Run Deployment Script
# This script helps deploy the OS Atlas backend to Google Cloud Run

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
PROJECT_ID=${GOOGLE_CLOUD_PROJECT:-$(gcloud config get-value project 2>/dev/null)}
REGION=${CLOUD_RUN_REGION:-us-central1}
SERVICE_NAME="os-atlas-backend"
IMAGE_NAME="gcr.io/${PROJECT_ID}/${SERVICE_NAME}"

echo -e "${GREEN}🚀 Deploying OS Atlas Backend to Google Cloud Run${NC}"
echo ""

# Check if gcloud is installed
if ! command -v gcloud &> /dev/null; then
    echo -e "${RED}❌ Error: gcloud CLI is not installed${NC}"
    echo "Install it from: https://cloud.google.com/sdk/docs/install"
    exit 1
fi

# Check if project is set
if [ -z "$PROJECT_ID" ]; then
    echo -e "${YELLOW}⚠️  No project ID set. Please set it:${NC}"
    echo "  gcloud config set project YOUR_PROJECT_ID"
    exit 1
fi

echo -e "${GREEN}✓ Project ID: ${PROJECT_ID}${NC}"
echo -e "${GREEN}✓ Region: ${REGION}${NC}"
echo -e "${GREEN}✓ Service Name: ${SERVICE_NAME}${NC}"
echo ""

# Check if user is logged in
if ! gcloud auth list --filter=status:ACTIVE --format="value(account)" | grep -q .; then
    echo -e "${YELLOW}⚠️  Not logged in. Logging in...${NC}"
    gcloud auth login
fi

# Enable required APIs
echo -e "${GREEN}📦 Enabling required APIs...${NC}"
gcloud services enable cloudbuild.googleapis.com --quiet
gcloud services enable run.googleapis.com --quiet
gcloud services enable containerregistry.googleapis.com --quiet
gcloud services enable secretmanager.googleapis.com --quiet

# Build and deploy
echo -e "${GREEN}🔨 Building Docker image...${NC}"
cd "$(dirname "$0")"
docker build -t ${IMAGE_NAME}:latest .

echo -e "${GREEN}📤 Pushing image to Container Registry...${NC}"
docker push ${IMAGE_NAME}:latest

# Check if secrets exist, if not, prompt to create them
echo -e "${YELLOW}📝 Checking secrets...${NC}"
REQUIRED_SECRETS=(
    "mongodb-uri"
    "jwt-secret"
    "session-secret"
    "github-client-id"
    "github-client-secret"
    "github-token"
    "github-token-enc-key"
    "google-client-id"
    "google-client-secret"
    "supabase-url"
    "supabase-anon-key"
    "supabase-service-role-key"
    "smtp-host"
    "smtp-user"
    "smtp-pass"
    "smtp-from"
)

MISSING_SECRETS=()
for secret in "${REQUIRED_SECRETS[@]}"; do
    if ! gcloud secrets describe ${secret} &>/dev/null; then
        MISSING_SECRETS+=("${secret}")
    fi
done

if [ ${#MISSING_SECRETS[@]} -gt 0 ]; then
    echo -e "${YELLOW}⚠️  Missing secrets:${NC}"
    for secret in "${MISSING_SECRETS[@]}"; do
        echo "  - ${secret}"
    done
    echo ""
    echo -e "${YELLOW}Create them using:${NC}"
    echo "  gcloud secrets create SECRET_NAME --data-file=- <<< 'your-secret-value'"
    echo ""
    read -p "Continue with deployment anyway? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Deploy to Cloud Run
echo -e "${GREEN}🚀 Deploying to Cloud Run...${NC}"

# Get the service URL if it exists
EXISTING_URL=$(gcloud run services describe ${SERVICE_NAME} --region=${REGION} --format='value(status.url)' 2>/dev/null || echo "")

gcloud run deploy ${SERVICE_NAME} \
    --image ${IMAGE_NAME}:latest \
    --region ${REGION} \
    --platform managed \
    --allow-unauthenticated \
    --port 8080 \
    --memory 512Mi \
    --cpu 1 \
    --min-instances 0 \
    --max-instances 10 \
    --timeout 300 \
    --set-secrets="MONGO_URI=mongodb-uri:latest,JWT_SECRET=jwt-secret:latest,SESSION_SECRET=session-secret:latest,GITHUB_CLIENT_ID=github-client-id:latest,GITHUB_CLIENT_SECRET=github-client-secret:latest,GITHUB_TOKEN=github-token:latest,GITHUB_TOKEN_ENC_KEY=github-token-enc-key:latest,GOOGLE_CLIENT_ID=google-client-id:latest,GOOGLE_CLIENT_SECRET=google-client-secret:latest,SUPABASE_URL=supabase-url:latest,SUPABASE_ANON_KEY=supabase-anon-key:latest,SUPABASE_SERVICE_ROLE_KEY=supabase-service-role-key:latest,SMTP_HOST=smtp-host:latest,SMTP_USER=smtp-user:latest,SMTP_PASS=smtp-pass:latest,SMTP_FROM=smtp-from:latest" \
    --set-env-vars="NODE_ENV=production,SMTP_PORT=587,SMTP_SECURE=false" \
    --quiet

# Get the service URL
SERVICE_URL=$(gcloud run services describe ${SERVICE_NAME} --region=${REGION} --format='value(status.url)')

echo ""
echo -e "${GREEN}✅ Deployment successful!${NC}"
echo ""
echo -e "${GREEN}Service URL: ${SERVICE_URL}${NC}"
echo ""
echo -e "${YELLOW}📝 Next steps:${NC}"
echo "1. Update your FRONTEND_URL and BACKEND_URL environment variables"
echo "2. Update CORS settings in server.ts to include your frontend domain"
echo "3. Test the health endpoint: ${SERVICE_URL}/health"
echo ""
echo -e "${YELLOW}To update environment variables:${NC}"
echo "  gcloud run services update ${SERVICE_NAME} --region=${REGION} \\"
echo "    --update-env-vars FRONTEND_URL=https://your-frontend.com,BACKEND_URL=${SERVICE_URL}"


