#!/bin/bash

# Google Cloud Run Setup Script
# This script helps set up your project for Cloud Run deployment

set -e

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

export PATH="$HOME/google-cloud-sdk/bin:$PATH"

PROJECT_ID=$(gcloud config get-value project 2>/dev/null)

echo -e "${GREEN}🚀 Google Cloud Run Setup for OS Atlas Backend${NC}"
echo ""

if [ -z "$PROJECT_ID" ]; then
    echo -e "${RED}❌ No project set. Please set a project first:${NC}"
    echo "  gcloud config set project YOUR_PROJECT_ID"
    exit 1
fi

echo -e "${GREEN}✓ Project: ${PROJECT_ID}${NC}"
echo ""

# Check billing
echo -e "${YELLOW}📋 Step 1: Enable Billing${NC}"
BILLING_ENABLED=$(gcloud beta billing projects describe ${PROJECT_ID} --format="value(billingAccountName)" 2>/dev/null || echo "")

if [ -z "$BILLING_ENABLED" ]; then
    echo -e "${YELLOW}⚠️  Billing is not enabled for this project.${NC}"
    echo ""
    echo "To enable billing:"
    echo "1. Go to: https://console.cloud.google.com/billing"
    echo "2. Link a billing account to project: ${PROJECT_ID}"
    echo "3. Make sure your $300 free credits are applied"
    echo ""
    read -p "Press Enter after you've enabled billing, or Ctrl+C to cancel..."
else
    echo -e "${GREEN}✓ Billing is enabled${NC}"
fi

# Enable APIs
echo ""
echo -e "${YELLOW}📦 Step 2: Enabling Required APIs...${NC}"
gcloud services enable cloudbuild.googleapis.com --quiet
gcloud services enable run.googleapis.com --quiet
gcloud services enable containerregistry.googleapis.com --quiet
gcloud services enable secretmanager.googleapis.com --quiet
echo -e "${GREEN}✓ APIs enabled${NC}"

# Check if secrets exist
echo ""
echo -e "${YELLOW}📝 Step 3: Setting up Secrets${NC}"
echo ""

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

echo "Checking existing secrets..."
MISSING_SECRETS=()
for secret in "${REQUIRED_SECRETS[@]}"; do
    if gcloud secrets describe ${secret} &>/dev/null; then
        echo -e "  ${GREEN}✓${NC} ${secret} (exists)"
    else
        echo -e "  ${YELLOW}⚠${NC}  ${secret} (missing)"
        MISSING_SECRETS+=("${secret}")
    fi
done

if [ ${#MISSING_SECRETS[@]} -gt 0 ]; then
    echo ""
    echo -e "${YELLOW}You need to create ${#MISSING_SECRETS[@]} missing secrets.${NC}"
    echo ""
    echo "You can create them from your backend/.env file:"
    echo ""
    echo "Example:"
    echo '  gcloud secrets create mongodb-uri --data-file=- <<< "your-mongodb-uri"'
    echo ""
    echo "Or read from .env file (if you have one):"
    echo '  source backend/.env'
    echo '  gcloud secrets create mongodb-uri --data-file=- <<< "$MONGO_URI"'
    echo ""
    read -p "Press Enter to continue with deployment (you can add secrets later), or Ctrl+C to cancel..."
fi

echo ""
echo -e "${GREEN}✅ Setup complete!${NC}"
echo ""
echo "Next steps:"
echo "1. Create any missing secrets (see above)"
echo "2. Run: cd backend && ./deploy-cloud-run.sh"
echo ""


