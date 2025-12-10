#!/bin/bash

# Script to create Google Cloud secrets from .env file

set -e

export PATH="$HOME/google-cloud-sdk/bin:$PATH"

cd "$(dirname "$0")"

if [ ! -f .env ]; then
    echo "❌ Error: .env file not found in backend directory"
    exit 1
fi

echo "📝 Creating secrets from .env file..."
echo ""

# Source the .env file
set -a
source .env
set +a

# Function to create or update secret
create_secret() {
    local secret_name=$1
    local secret_value=$2
    
    if [ -z "$secret_value" ]; then
        echo "⚠️  Skipping ${secret_name} (empty value)"
        return
    fi
    
    if gcloud secrets describe ${secret_name} &>/dev/null; then
        echo "📝 Updating existing secret: ${secret_name}"
        echo -n "$secret_value" | gcloud secrets versions add ${secret_name} --data-file=-
    else
        echo "✅ Creating new secret: ${secret_name}"
        echo -n "$secret_value" | gcloud secrets create ${secret_name} --data-file=-
    fi
}

# Create secrets from .env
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

echo ""
echo "✅ Secrets creation complete!"
echo ""
echo "Next: Run ./deploy-cloud-run.sh to deploy"


