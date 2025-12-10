#!/bin/bash

# Check billing and deploy script
# This script checks if billing is enabled, and if so, proceeds with deployment

set -e

export PATH="$HOME/google-cloud-sdk/bin:$PATH"

cd "$(dirname "$0")"

PROJECT_ID=$(gcloud config get-value project 2>/dev/null)

echo "🔍 Checking billing status for project: ${PROJECT_ID}..."
echo ""

# Try to enable an API to check billing
if gcloud services enable secretmanager.googleapis.com --quiet 2>&1 | grep -q "billing"; then
    echo "❌ Billing is NOT enabled"
    echo ""
    echo "Please enable billing first:"
    echo "👉 https://console.cloud.google.com/billing?project=${PROJECT_ID}"
    echo ""
    echo "After enabling billing, run this script again:"
    echo "   ./check-and-deploy.sh"
    exit 1
else
    echo "✅ Billing is enabled!"
    echo ""
    echo "🚀 Starting deployment..."
    echo ""
    ./deploy-all.sh
fi

