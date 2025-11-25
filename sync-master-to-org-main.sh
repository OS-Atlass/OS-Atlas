#!/bin/bash

# Sync Script: Personal repo (master) → Organization repo (main)
# This script syncs deployment fixes from personal repo's master branch
# to organization repo's main branch so developers have the latest code

set -e

echo "🔄 Syncing Personal repo (master) → Organization repo (main)"
echo "============================================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if org remote exists
if ! git remote | grep -q "^org$"; then
    echo -e "${RED}❌ Error: 'org' remote not found${NC}"
    echo ""
    echo "Please run ./setup-git-workflow.sh first to set up the workflow"
    exit 1
fi

# Get current branch
CURRENT_BRANCH=$(git branch --show-current)
echo -e "${BLUE}📍 Current branch: $CURRENT_BRANCH${NC}"

# Ensure we're on master branch
if [ "$CURRENT_BRANCH" != "master" ]; then
    echo -e "${YELLOW}⚠️  Not on master branch${NC}"
    read -p "Switch to master branch? (y/n): " SWITCH_BRANCH
    if [ "$SWITCH_BRANCH" = "y" ]; then
        git checkout master
        CURRENT_BRANCH="master"
        echo -e "${GREEN}✅ Switched to master branch${NC}"
    else
        echo "Exiting..."
        exit 1
    fi
fi

# Fetch latest from both repos
echo ""
echo -e "${GREEN}🔄 Fetching latest from both repos...${NC}"
git fetch origin
git fetch org

# Show what will be synced
echo ""
echo -e "${BLUE}📊 Changes to sync:${NC}"
echo "  From: origin/master (personal repo)"
echo "  To:   org/main (organization repo)"
echo ""

# Check if there are commits to sync
COMMITS_AHEAD=$(git rev-list --count org/main..master 2>/dev/null || echo "0")
if [ "$COMMITS_AHEAD" != "0" ]; then
    echo -e "${GREEN}📝 Commits to sync ($COMMITS_AHEAD):${NC}"
    git log org/main..master --oneline --no-decorate | head -20
    if [ "$COMMITS_AHEAD" -gt 20 ]; then
        echo "  ... and $((COMMITS_AHEAD - 20)) more"
    fi
    echo ""
    echo -e "${YELLOW}⚠️  This will update organization repo's main branch with deployment fixes${NC}"
    read -p "Continue with sync? (y/n): " CONFIRM
    if [ "$CONFIRM" != "y" ]; then
        echo "Sync cancelled"
        exit 0
    fi
else
    echo -e "${GREEN}✅ No new commits to sync (org/main is up to date)${NC}"
    exit 0
fi

# Push master to org/main
echo ""
echo -e "${GREEN}📤 Pushing master to organization repo (main branch)...${NC}"
if git push org master:main; then
    echo -e "${GREEN}✅ Successfully synced master → org/main${NC}"
    echo -e "${GREEN}✅ Organization repo now has all deployment fixes${NC}"
else
    echo -e "${RED}❌ Failed to sync${NC}"
    echo ""
    echo "Possible issues:"
    echo "  1. Organization repo might have commits that aren't in master"
    echo "  2. Permission issues with organization repo"
    echo ""
    echo "To force sync (use with caution):"
    echo "  git push org master:main --force"
    exit 1
fi

echo ""
echo -e "${GREEN}✅ Sync Complete!${NC}"
echo ""
echo -e "${BLUE}📝 Next Steps:${NC}"
echo "  - Developers can now pull latest changes from organization repo main branch"
echo "  - All deployment fixes are now available for development"
echo ""

