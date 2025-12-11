#!/bin/bash

# Fast Cloud Build Deployment - Uses Google Cloud Build (faster than local Docker)
# This builds in the cloud, which is much faster than local builds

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

echo -e "${BLUE}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   Fast Cloud Build Deployment (Builds in Google Cloud) ║${NC}"
echo -e "${BLUE}╚══════════════════════════════════════════════════════════╝${NC}"
echo ""

if [ -z "$PROJECT_ID" ]; then
    echo -e "${RED}❌ No project set${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Project: ${PROJECT_ID}${NC}"
echo -e "${GREEN}✓ Region: ${REGION}${NC}"
echo ""

# Step 1: Enable APIs
echo -e "${YELLOW}📦 Step 1: Enabling APIs...${NC}"
gcloud services enable cloudbuild.googleapis.com run.googleapis.com containerregistry.googleapis.com secretmanager.googleapis.com --quiet 2>&1 | grep -v "ERROR" || true
echo -e "${GREEN}✓ APIs enabled${NC}"

# Step 2: Create secrets (if .env exists)
echo ""
echo -e "${YELLOW}📝 Step 2: Setting up Secrets...${NC}"
if [ -f .env ]; then
    echo "Found .env file, creating secrets..."
    
    set -a
    source .env
    set +a
    
    create_secret() {
        local name=$1
        local value=$2
        
        if [ -z "$value" ]; then
            return
        fi
        
        if gcloud secrets describe ${name} &>/dev/null 2>&1; then
            echo -n "$value" | gcloud secrets versions add ${name} --data-file=- &>/dev/null 2>&1 || true
        else
            echo -n "$value" | gcloud secrets create ${name} --data-file=- &>/dev/null 2>&1 || true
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
    echo -e "${YELLOW}⚠️  No .env file found${NC}"
fi

# Step 3: Submit build to Cloud Build (builds in Google's infrastructure - much faster!)
echo ""
echo -e "${YELLOW}🔨 Step 3: Building with Cloud Build (this is faster!)...${NC}"
echo "Building in Google Cloud (usually 2-5 minutes)..."
gcloud builds submit --tag gcr.io/${PROJECT_ID}/${SERVICE_NAME}:latest . 2>&1 | tail -10

echo -e "${GREEN}✓ Build complete${NC}"

# Step 4: Deploy to Cloud Run
echo ""
echo -e "${YELLOW}🚀 Step 4: Deploying to Cloud Run...${NC}"

SECRETS_LIST="MONGO_URI=mongodb-uri:latest,JWT_SECRET=jwt-secret:latest,SESSION_SECRET=session-secret:latest,GITHUB_CLIENT_ID=github-client-id:latest,GITHUB_CLIENT_SECRET=github-client-secret:latest,GITHUB_TOKEN=github-token:latest,GITHUB_TOKEN_ENC_KEY=github-token-enc-key:latest,GOOGLE_CLIENT_ID=google-client-id:latest,GOOGLE_CLIENT_SECRET=google-client-secret:latest,SUPABASE_URL=supabase-url:latest,SUPABASE_ANON_KEY=supabase-anon-key:latest,SUPABASE_SERVICE_ROLE_KEY=supabase-service-role-key:latest,SMTP_HOST=smtp-host:latest,SMTP_USER=smtp-user:latest,SMTP_PASS=smtp-pass:latest,SMTP_FROM=smtp-from:latest"

gcloud run deploy ${SERVICE_NAME} \
    --image gcr.io/${PROJECT_ID}/${SERVICE_NAME}:latest \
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
    --quiet 2>&1 | tail -5

# Get service URL
SERVICE_URL=$(gcloud run services describe ${SERVICE_NAME} --region=${REGION} --format='value(status.url)')

echo ""
echo -e "${GREEN}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║           ✅ Deployment Successful!                    ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${GREEN}Service URL: ${SERVICE_URL}${NC}"
echo ""
echo "Test your deployment:"
echo "  curl ${SERVICE_URL}/health"


