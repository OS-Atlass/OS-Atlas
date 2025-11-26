#!/bin/bash

# Setup script for cron-based keep-alive service
# This script sets up a cron job to ping your Render service every 14 minutes

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
KEEPALIVE_SCRIPT="$SCRIPT_DIR/external-keepalive.js"
CRON_ENTRY="0,14,28,42,56 * * * * /usr/bin/node $KEEPALIVE_SCRIPT --single >> /tmp/keepalive.log 2>&1"

echo "Setting up cron job for Render keep-alive service..."

# Check if Node.js is available
if ! command -v node &> /dev/null; then
    echo "Error: Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if the keep-alive script exists
if [ ! -f "$KEEPALIVE_SCRIPT" ]; then
    echo "Error: Keep-alive script not found at $KEEPALIVE_SCRIPT"
    exit 1
fi

# Make the script executable
chmod +x "$KEEPALIVE_SCRIPT"

# Add cron job (check if it already exists first)
if crontab -l 2>/dev/null | grep -q "external-keepalive.js"; then
    echo "Cron job already exists. Updating..."
    # Remove existing entry and add new one
    (crontab -l 2>/dev/null | grep -v "external-keepalive.js"; echo "$CRON_ENTRY") | crontab -
else
    echo "Adding new cron job..."
    (crontab -l 2>/dev/null; echo "$CRON_ENTRY") | crontab -
fi

echo "✓ Cron job setup complete!"
echo "The service will ping https://os-atlas-main-xnp6.onrender.com/health every 14 minutes"
echo "Logs will be written to /tmp/keepalive.log"
echo ""
echo "To view current cron jobs: crontab -l"
echo "To view logs: tail -f /tmp/keepalive.log"
echo "To remove the cron job: crontab -e (then delete the line with external-keepalive.js)"
