#!/bin/bash

# Sync Script: Organization repo (main) → Personal repo (dev)
# This script syncs changes from organization repo's main branch
# to personal repo's dev branch for code review

set -e

echo "🔄 Syncing Organization repo (main) → Personal repo (dev)"
echo "=========================================================="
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

# Fetch latest from organization repo
echo ""
echo -e "${GREEN}🔄 Fetching latest from organization repo...${NC}"
git fetch org

# Check if dev branch exists locally
if ! git show-ref --verify --quiet refs/heads/dev; then
    echo -e "${YELLOW}⚠️  'dev' branch doesn't exist locally${NC}"
    read -p "Create dev branch from master? (y/n): " CREATE_DEV
    if [ "$CREATE_DEV" = "y" ]; then
        git checkout -b dev master
        echo -e "${GREEN}✅ Created dev branch${NC}"
    else
        echo "Exiting..."
        exit 1
    fi
fi

# Switch to dev branch
echo ""
echo -e "${GREEN}🌿 Switching to dev branch...${NC}"
git checkout dev

# Show what will be synced
echo ""
echo -e "${BLUE}📊 Changes to sync:${NC}"
echo "  From: org/main"
echo "  To:   origin/dev (local dev branch)"
echo ""

# Show commits that will be synced
COMMITS_AHEAD=$(git rev-list --count dev..org/main 2>/dev/null || echo "0")
if [ "$COMMITS_AHEAD" != "0" ]; then
    echo -e "${GREEN}📝 Commits to sync ($COMMITS_AHEAD):${NC}"
    git log dev..org/main --oneline --no-decorate | head -10
    if [ "$COMMITS_AHEAD" -gt 10 ]; then
        echo "  ... and $((COMMITS_AHEAD - 10)) more"
    fi
    echo ""
    read -p "Continue with sync? (y/n): " CONFIRM
    if [ "$CONFIRM" != "y" ]; then
        echo "Sync cancelled"
        exit 0
    fi
else
    echo -e "${GREEN}✅ No new commits to sync (dev is up to date)${NC}"
    git checkout "$CURRENT_BRANCH" 2>/dev/null || true
    exit 0
fi

# Merge org/main into dev
echo ""
echo -e "${GREEN}🔄 Merging org/main into dev branch...${NC}"
if git merge org/main --no-edit; then
    echo -e "${GREEN}✅ Successfully merged org/main into dev${NC}"
else
    echo -e "${RED}❌ Merge conflict detected!${NC}"
    echo ""
    echo "Please resolve conflicts manually:"
    echo "  1. Resolve conflicts in the files"
    echo "  2. Run: git add ."
    echo "  3. Run: git commit"
    echo "  4. Run: git push origin dev"
    exit 1
fi

# Push to personal repo dev branch
echo ""
echo -e "${GREEN}📤 Pushing dev branch to personal repo...${NC}"
read -p "Push to origin/dev? (y/n): " PUSH_CONFIRM
if [ "$PUSH_CONFIRM" = "y" ]; then
    git push origin dev
    echo -e "${GREEN}✅ Pushed dev branch to personal repo${NC}"
else
    echo -e "${YELLOW}⚠️  Skipped push. You can push manually later with: git push origin dev${NC}"
fi

# Switch back to original branch
if [ "$CURRENT_BRANCH" != "dev" ]; then
    echo ""
    echo -e "${GREEN}🔄 Switching back to $CURRENT_BRANCH branch...${NC}"
    git checkout "$CURRENT_BRANCH"
fi

echo ""
echo -e "${GREEN}✅ Sync Complete!${NC}"
echo ""
echo -e "${BLUE}📝 Next Steps:${NC}"
echo "  1. Review changes in personal repo 'dev' branch"
echo "  2. Test the changes"
echo "  3. Create PR: dev → master in personal repo"
echo "  4. After PR merge, master will deploy to production"
echo ""

