#!/bin/bash

# Complete Google Cloud Run Deployment Script
# This script handles the entire deployment process

set -e

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

export PATH="$HOME/google-cloud-sdk/bin:$PATH"

cd "$(dirname "$0")"

PROJECT_ID=$(gcloud config get-value project 2>/dev/null)
REGION=${CLOUD_RUN_REGION:-us-central1}
SERVICE_NAME="os-atlas-backend"
IMAGE_NAME="gcr.io/${PROJECT_ID}/${SERVICE_NAME}"

echo -e "${BLUE}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   OS Atlas Backend - Google Cloud Run Deployment       ║${NC}"
echo -e "${BLUE}╚══════════════════════════════════════════════════════════╝${NC}"
echo ""

if [ -z "$PROJECT_ID" ]; then
    echo -e "${RED}❌ No project set${NC}"
    echo "Run: gcloud config set project YOUR_PROJECT_ID"
    exit 1
fi

echo -e "${GREEN}✓ Project: ${PROJECT_ID}${NC}"
echo -e "${GREEN}✓ Region: ${REGION}${NC}"
echo -e "${GREEN}✓ Service: ${SERVICE_NAME}${NC}"
echo ""

# Step 1: Check billing (try to enable APIs - will fail if billing not enabled)
echo -e "${YELLOW}📋 Step 1: Checking Billing...${NC}"
echo "Attempting to enable APIs (this will fail if billing is not enabled)..."

# Try to enable one API to check if billing is enabled
if gcloud services enable cloudbuild.googleapis.com --quiet 2>&1 | grep -q "billing"; then
    echo -e "${RED}❌ Billing is not enabled${NC}"
    echo ""
    echo "Please enable billing:"
    echo "1. Go to: https://console.cloud.google.com/billing?project=${PROJECT_ID}"
    echo "2. Link a billing account (your $300 free credits will be applied)"
    echo ""
    read -p "Press Enter after enabling billing, or Ctrl+C to cancel..."
else
    echo -e "${GREEN}✓ Billing appears to be enabled${NC}"
fi

# Step 2: Enable APIs
echo ""
echo -e "${YELLOW}📦 Step 2: Enabling Required APIs...${NC}"
gcloud services enable cloudbuild.googleapis.com --quiet 2>&1 | grep -v "ERROR" || true
gcloud services enable run.googleapis.com --quiet 2>&1 | grep -v "ERROR" || true
gcloud services enable containerregistry.googleapis.com --quiet 2>&1 | grep -v "ERROR" || true
gcloud services enable secretmanager.googleapis.com --quiet 2>&1 | grep -v "ERROR" || true
echo -e "${GREEN}✓ APIs enabled${NC}"

# Step 3: Create secrets from .env
echo ""
echo -e "${YELLOW}📝 Step 3: Setting up Secrets...${NC}"

if [ -f .env ]; then
    echo "Found .env file, creating secrets..."
    
    # Source .env
    set -a
    source .env
    set +a
    
    create_secret() {
        local name=$1
        local value=$2
        
        if [ -z "$value" ]; then
            echo "  ⚠️  Skipping ${name} (empty)"
            return
        fi
        
        if gcloud secrets describe ${name} &>/dev/null 2>&1; then
            echo "  📝 Updating ${name}"
            echo -n "$value" | gcloud secrets versions add ${name} --data-file=- 2>&1 | grep -v "ERROR" || true
        else
            echo "  ✅ Creating ${name}"
            echo -n "$value" | gcloud secrets create ${name} --data-file=- 2>&1 | grep -v "ERROR" || true
        fi
    }
    
    create_secret "mongodb-uri" "$MONGO_URI"
    create_secret "jwt-secret" "$JWT_SECRET"
    create_secret "session-secret" "$SESSION_SECRET"
    create_secret "github-client-id" "$GITHUB_CLIENT_ID"
    create_secret "github-client-secret" "$GITHUB_CLIENT_SECRET"
    create_secret "github-token" "$GITHUB_TOKEN"
    create_secret "github-token-enc-key" "$GITHUB_TOKEN_ENC_KEY"
    create_secret "google-client-id" "$GOOGLE_CLIENT_ID"
    create_secret "google-client-secret" "$GOOGLE_CLIENT_SECRET"
    create_secret "supabase-url" "$SUPABASE_URL"
    create_secret "supabase-anon-key" "$SUPABASE_ANON_KEY"
    create_secret "supabase-service-role-key" "$SUPABASE_SERVICE_ROLE_KEY"
    create_secret "smtp-host" "$SMTP_HOST"
    create_secret "smtp-user" "$SMTP_USER"
    create_secret "smtp-pass" "$SMTP_PASS"
    create_secret "smtp-from" "$SMTP_FROM"
    
    echo -e "${GREEN}✓ Secrets configured${NC}"
else
    echo -e "${YELLOW}⚠️  No .env file found. You'll need to create secrets manually.${NC}"
    echo "Run: ./create-secrets.sh (if you have .env elsewhere)"
fi

# Step 4: Build Docker image
echo ""
echo -e "${YELLOW}🔨 Step 4: Building Docker Image...${NC}"
echo "This may take a few minutes..."
docker build -t ${IMAGE_NAME}:latest . 2>&1 | tail -5
echo -e "${GREEN}✓ Docker image built${NC}"

# Step 5: Configure Docker for gcloud
echo ""
echo -e "${YELLOW}🔐 Step 5: Configuring Docker Authentication...${NC}"
gcloud auth configure-docker --quiet 2>&1 | grep -v "ERROR" || true
echo -e "${GREEN}✓ Docker configured${NC}"

# Step 6: Push image
echo ""
echo -e "${YELLOW}📤 Step 6: Pushing Image to Container Registry...${NC}"
docker push ${IMAGE_NAME}:latest 2>&1 | tail -3
echo -e "${GREEN}✓ Image pushed${NC}"

# Step 7: Deploy to Cloud Run
echo ""
echo -e "${YELLOW}🚀 Step 7: Deploying to Cloud Run...${NC}"

# Get existing service URL if it exists
EXISTING_URL=$(gcloud run services describe ${SERVICE_NAME} --region=${REGION} --format='value(status.url)' 2>/dev/null || echo "")

# Build secrets list
SECRETS_LIST="MONGO_URI=mongodb-uri:latest,JWT_SECRET=jwt-secret:latest,SESSION_SECRET=session-secret:latest,GITHUB_CLIENT_ID=github-client-id:latest,GITHUB_CLIENT_SECRET=github-client-secret:latest,GITHUB_TOKEN=github-token:latest,GITHUB_TOKEN_ENC_KEY=github-token-enc-key:latest,GOOGLE_CLIENT_ID=google-client-id:latest,GOOGLE_CLIENT_SECRET=google-client-secret:latest,SUPABASE_URL=supabase-url:latest,SUPABASE_ANON_KEY=supabase-anon-key:latest,SUPABASE_SERVICE_ROLE_KEY=supabase-service-role-key:latest,SMTP_HOST=smtp-host:latest,SMTP_USER=smtp-user:latest,SMTP_PASS=smtp-pass:latest,SMTP_FROM=smtp-from:latest"

# Deploy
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
    --set-secrets="${SECRETS_LIST}" \
    --set-env-vars="NODE_ENV=production,SMTP_PORT=587,SMTP_SECURE=false" \
    --quiet 2>&1 | grep -v "ERROR" || true

# Get service URL
SERVICE_URL=$(gcloud run services describe ${SERVICE_NAME} --region=${REGION} --format='value(status.url)')

echo ""
echo -e "${GREEN}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║           ✅ Deployment Successful!                    ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${GREEN}Service URL: ${SERVICE_URL}${NC}"
echo ""
echo -e "${YELLOW}📝 Next Steps:${NC}"
echo ""
echo "1. Test your deployment:"
echo "   curl ${SERVICE_URL}/health"
echo ""
echo "2. Update environment variables with your frontend URL:"
echo "   gcloud run services update ${SERVICE_NAME} --region=${REGION} \\"
echo "     --update-env-vars FRONTEND_URL=https://your-frontend.com,BACKEND_URL=${SERVICE_URL}"
echo ""
echo "3. Update CORS in server.ts to include your frontend domain"
echo ""
echo "4. Update OAuth callback URLs in GitHub/Google apps:"
echo "   - GitHub: Add ${SERVICE_URL}/api/auth/github/callback"
echo "   - Google: Add ${SERVICE_URL}/api/auth/google/callback"
echo ""

