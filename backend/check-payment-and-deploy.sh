#!/bin/bash

# Check if payment is fixed and deploy when ready

set -e

export PATH="$HOME/google-cloud-sdk/bin:$PATH"

cd "$(dirname "$0")"

PROJECT_ID=$(gcloud config get-value project 2>/dev/null)

echo "🔍 Checking if billing is fully active..."
echo ""

# Test if we can enable an API (this will fail if billing not active)
if gcloud services enable artifactregistry.googleapis.com --quiet 2>&1 | grep -q "BILLING_DISABLED\|billing"; then
    echo "❌ Billing is still not fully active"
    echo ""
    echo "The payment method needs to be verified."
    echo ""
    echo "👉 Go to: https://console.cloud.google.com/billing/016EE4-0228D3-DF5190/payment"
    echo ""
    echo "Steps:"
    echo "1. Click 'Add payment method'"
    echo "2. Add a credit/debit card"
    echo "3. Wait 2-3 minutes for verification"
    echo "4. Check that red warning is gone"
    echo "5. Run this script again"
    echo ""
    exit 1
else
    echo "✅ Billing is active!"
    echo ""
    echo "🚀 Starting deployment..."
    echo ""
    ./deploy-simple.sh
fi

