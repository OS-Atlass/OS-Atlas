#!/bin/bash

# Simplest deployment - uses gcloud run deploy --source
# This builds in Google Cloud automatically, no local Docker needed!

set -e

export PATH="$HOME/google-cloud-sdk/bin:$PATH"

cd "$(dirname "$0")"

PROJECT_ID=$(gcloud config get-value project 2>/dev/null)
REGION=${CLOUD_RUN_REGION:-us-central1}
SERVICE_NAME="os-atlas-backend"

echo "🚀 Deploying from source (builds in Google Cloud automatically)..."
echo "Project: ${PROJECT_ID}"
echo "Region: ${REGION}"
echo ""

# Enable APIs
echo "📦 Enabling APIs..."
gcloud services enable run.googleapis.com secretmanager.googleapis.com cloudbuild.googleapis.com --quiet 2>&1 | grep -v "ERROR" || true

# Create secrets if .env exists
if [ -f .env ]; then
    echo "📝 Setting up secrets..."
    set -a
    source .env
    set +a
    
    create_secret() {
        local name=$1
        local value=$2
        [ -z "$value" ] && return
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
fi

# Deploy from source (builds automatically in Google Cloud)
echo "🔨 Building and deploying (this takes 3-5 minutes)..."
echo ""

SECRETS_LIST="MONGO_URI=mongodb-uri:latest,JWT_SECRET=jwt-secret:latest,SESSION_SECRET=session-secret:latest,GITHUB_CLIENT_ID=github-client-id:latest,GITHUB_CLIENT_SECRET=github-client-secret:latest,GITHUB_TOKEN=github-token:latest,GITHUB_TOKEN_ENC_KEY=github-token-enc-key:latest,GOOGLE_CLIENT_ID=google-client-id:latest,GOOGLE_CLIENT_SECRET=google-client-secret:latest,SUPABASE_URL=supabase-url:latest,SUPABASE_ANON_KEY=supabase-anon-key:latest,SUPABASE_SERVICE_ROLE_KEY=supabase-service-role-key:latest,SMTP_HOST=smtp-host:latest,SMTP_USER=smtp-user:latest,SMTP_PASS=smtp-pass:latest,SMTP_FROM=smtp-from:latest"

gcloud run deploy ${SERVICE_NAME} \
    --source . \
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
    2>&1

SERVICE_URL=$(gcloud run services describe ${SERVICE_NAME} --region=${REGION} --format='value(status.url)' 2>/dev/null || echo "")

echo ""
echo "✅ Deployment complete!"
if [ -n "$SERVICE_URL" ]; then
    echo "Service URL: ${SERVICE_URL}"
    echo ""
    echo "Test: curl ${SERVICE_URL}/health"
fi

