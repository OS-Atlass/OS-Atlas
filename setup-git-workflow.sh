#!/bin/bash

# Git Workflow Setup Script
# This script sets up the dual-repo workflow:
# - Organization repo: Development (main branch)
# - Personal repo: dev branch (synced from org/main) and master (production)

set -e

echo "🚀 Git Workflow Setup Script"
echo "=============================="
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if organization repo URL is provided
if [ -z "$1" ]; then
    echo -e "${YELLOW}⚠️  Organization repository URL not provided${NC}"
    echo ""
    echo "Usage: ./setup-git-workflow.sh <organization-repo-url>"
    echo ""
    echo "Example: ./setup-git-workflow.sh https://github.com/your-org/OS-Atlas-main.git"
    echo ""
    read -p "Enter organization repository URL: " ORG_REPO_URL
else
    ORG_REPO_URL=$1
fi

echo ""
echo -e "${BLUE}📋 Workflow Overview:${NC}"
echo "  Organization repo (main) → Personal repo (dev) → Personal repo (master)"
echo "  Development              → Review              → Deployment"
echo ""
echo -e "${GREEN}📋 Current Setup:${NC}"
echo "  - Personal repo (origin): $(git remote get-url origin)"
echo "  - Organization repo: $ORG_REPO_URL"
echo "  - Current branch: $(git branch --show-current)"
echo ""

# Check if organization remote already exists
if git remote | grep -q "^org$"; then
    echo -e "${YELLOW}⚠️  Remote 'org' already exists${NC}"
    read -p "Do you want to update it? (y/n): " UPDATE_REMOTE
    if [ "$UPDATE_REMOTE" = "y" ]; then
        git remote set-url org "$ORG_REPO_URL"
        echo -e "${GREEN}✅ Updated 'org' remote${NC}"
    else
        echo "Keeping existing 'org' remote"
    fi
else
    echo -e "${GREEN}➕ Adding organization repo as 'org' remote...${NC}"
    git remote add org "$ORG_REPO_URL"
    echo -e "${GREEN}✅ Added 'org' remote${NC}"
fi

echo ""
echo -e "${GREEN}🔄 Fetching from organization repo...${NC}"
git fetch org

# Check current branch and ensure we're on master
CURRENT_BRANCH=$(git branch --show-current)
if [ "$CURRENT_BRANCH" != "master" ]; then
    echo -e "${YELLOW}⚠️  Currently on '$CURRENT_BRANCH' branch${NC}"
    read -p "Switch to master branch? (y/n): " SWITCH_BRANCH
    if [ "$SWITCH_BRANCH" = "y" ]; then
        git checkout master
        echo -e "${GREEN}✅ Switched to master branch${NC}"
    fi
fi

echo ""
echo -e "${GREEN}📤 Step 1: Syncing personal repo master → organization repo main...${NC}"
echo "This syncs all your existing deployment changes to organization repo for development"
echo ""
echo -e "${BLUE}📊 Commits to sync:${NC}"
COMMITS_TO_SYNC=$(git rev-list --count org/main..master 2>/dev/null || echo "all")
if [ "$COMMITS_TO_SYNC" != "all" ] && [ "$COMMITS_TO_SYNC" != "0" ]; then
    echo "  - $COMMITS_TO_SYNC commits will be synced"
    git log org/main..master --oneline --no-decorate | head -10
    if [ "$COMMITS_TO_SYNC" -gt 10 ]; then
        echo "  ... and $((COMMITS_TO_SYNC - 10)) more"
    fi
else
    echo "  - All commits (initial sync)"
    git log --oneline --no-decorate | head -10
fi
echo ""
read -p "Continue with sync? (y/n): " SYNC_CONFIRM
if [ "$SYNC_CONFIRM" = "y" ]; then
    git push org master:main
    echo -e "${GREEN}✅ Synced master → org/main${NC}"
    echo -e "${GREEN}✅ Organization repo now has all deployment fixes for development${NC}"
else
    echo -e "${YELLOW}⚠️  Skipped sync. You can sync manually later with: git push org master:main${NC}"
fi

echo ""
echo -e "${GREEN}📤 Step 2: Creating/updating dev branch in personal repo...${NC}"
# Check if dev branch exists locally
if git show-ref --verify --quiet refs/heads/dev; then
    echo -e "${YELLOW}⚠️  'dev' branch already exists locally${NC}"
    read -p "Do you want to reset it from master? (y/n): " RESET_DEV
    if [ "$RESET_DEV" = "y" ]; then
        git checkout -B dev master
        echo -e "${GREEN}✅ Reset dev branch from master${NC}"
    else
        git checkout dev
        echo -e "${GREEN}✅ Switched to existing dev branch${NC}"
    fi
else
    echo -e "${GREEN}🌿 Creating 'dev' branch from master...${NC}"
    git checkout -b dev master
    echo -e "${GREEN}✅ Created and switched to dev branch${NC}"
fi

echo ""
echo -e "${GREEN}📤 Step 3: Pushing dev branch to personal repo...${NC}"
git push origin dev
echo -e "${GREEN}✅ Pushed dev branch to personal repo${NC}"

# Switch back to master
git checkout master
echo -e "${GREEN}✅ Switched back to master branch${NC}"

echo ""
echo -e "${GREEN}✅ Setup Complete!${NC}"
echo ""
echo -e "${BLUE}📝 Workflow Summary:${NC}"
echo ""
echo "  🔧 Development:"
echo "     → Work in organization repo on 'main' branch"
echo ""
echo "  🔄 Sync to Personal Repo:"
echo "     → Run: ./sync-org-to-dev.sh"
echo "     → This syncs org/main → personal repo dev branch"
echo ""
echo "  👀 Review:"
echo "     → Review code in personal repo 'dev' branch"
echo ""
echo "  🚀 Deploy:"
echo "     → Create PR in personal repo: dev → master"
echo "     → After merge, master branch deploys to production"
echo ""
echo "  See GIT_WORKFLOW.md for detailed instructions"
echo ""
