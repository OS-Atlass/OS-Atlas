# Initial Setup Instructions

## Repository Information

- **Personal Private Repo**: https://github.com/guptapratykshh/OS-Atlas-main
- **Organization Private Repo**: https://github.com/OS-Atlass/OS-Atlas.git

## Step-by-Step Setup Guide

### PART 1: Initial Setup in Personal Repo

#### Step 1: Run the Setup Script

In your personal repo (current directory), run:

```bash
./setup-git-workflow.sh https://github.com/OS-Atlass/OS-Atlas.git
```

**What this does:**
1. Adds organization repo as `org` remote
2. Fetches from organization repo
3. Syncs your current `master` branch → organization repo's `main` branch
4. Creates `dev` branch in personal repo
5. Pushes `dev` branch to personal repo

**Expected output:**
- ✅ Added 'org' remote
- ✅ Fetched from organization repo
- ✅ Synced master → org/main
- ✅ Created dev branch
- ✅ Pushed dev branch to personal repo

#### Step 2: Verify Setup

Check that everything is set up correctly:

```bash
# Check remotes
git remote -v
# Should show:
# origin  https://github.com/guptapratykshh/OS-Atlas-main.git
# org     https://github.com/OS-Atlass/OS-Atlas.git

# Check branches
git branch -a
# Should show:
# * master
#   dev
#   remotes/origin/master
#   remotes/origin/dev
#   remotes/org/main
```

### PART 2: Verify Organization Repo

#### Step 1: Check Organization Repo on GitHub

1. Go to: https://github.com/OS-Atlass/OS-Atlas
2. Verify that:
   - The `main` branch exists
   - It has all your commits from personal repo's `master`
   - All your deployment fixes are there

#### Step 2: Clone Organization Repo (for development)

If you haven't already, clone the organization repo for development:

```bash
# Navigate to your development directory
cd ~/Desktop  # or wherever you want to keep it

# Clone organization repo
git clone https://github.com/OS-Atlass/OS-Atlas.git OS-Atlas-org
cd OS-Atlas-org

# Check that main branch has all commits
git log --oneline -10
```

### PART 3: Daily Workflow

#### For Development (Organization Repo)

```bash
# Work in organization repo
cd ~/Desktop/OS-Atlas-org
git checkout main
git pull origin main

# Make your changes
# ... edit files ...

# Commit and push
git add .
git commit -m "feat: Add new feature"
git push origin main
```

#### For Syncing to Personal Repo (Personal Repo)

```bash
# In personal repo
cd ~/Desktop/OS-Atlas-main
./sync-org-to-dev.sh
```

This syncs organization repo's `main` → personal repo's `dev` branch.

#### For Review and Deployment (Personal Repo)

1. Review changes in personal repo's `dev` branch on GitHub
2. Test the changes
3. Create PR: `dev` → `master` in personal repo
4. After PR merge, `master` deploys to production

### PART 4: Syncing Deployment Fixes (When Needed)

If you make deployment fixes in personal repo `master`:

```bash
# In personal repo
cd ~/Desktop/OS-Atlas-main
./sync-master-to-org-main.sh
```

This syncs personal repo's `master` → organization repo's `main` so developers have the latest fixes.

## Quick Reference

| Action | Command | Location |
|--------|---------|----------|
| **Initial Setup** | `./setup-git-workflow.sh <org-url>` | Personal repo |
| **Sync deployment fixes** | `./sync-master-to-org-main.sh` | Personal repo |
| **Develop** | `git push origin main` | Organization repo |
| **Sync for review** | `./sync-org-to-dev.sh` | Personal repo |
| **Review** | Review `dev` branch | Personal repo (GitHub) |
| **Deploy** | Create PR: `dev → master` | Personal repo (GitHub) |

## Troubleshooting

### If setup script fails:

1. **Permission denied**: Make sure scripts are executable
   ```bash
   chmod +x setup-git-workflow.sh sync-org-to-dev.sh sync-master-to-org-main.sh
   ```

2. **Remote already exists**: The script will ask if you want to update it

3. **Merge conflicts**: Resolve manually and continue

### If organization repo doesn't have commits:

1. Check if you have push access to organization repo
2. Verify the organization repo URL is correct
3. Try pushing manually:
   ```bash
   git push org master:main
   ```

## Next Steps After Setup

1. ✅ Setup complete
2. 🔧 Start developing in organization repo `main` branch
3. 🔄 Sync to personal repo `dev` when ready for review
4. 👀 Review in personal repo `dev` branch
5. 🚀 Create PR `dev → master` for deployment

