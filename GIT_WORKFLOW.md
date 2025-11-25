# Git Workflow Documentation

## Overview

This project uses a dual-repository workflow to separate development from production deployment:

- **Organization Private Repo**: Development environment (`main` branch)
- **Personal Private Repo**: Review and deployment (`dev` branch for review, `master` branch for production)

## Repository Structure

### Organization Repo
- **Branch**: `main`
- **Purpose**: All development work happens here
- **Workflow**: Developers commit directly to `main` branch

### Personal Repo
- **Branch**: `dev`
  - **Purpose**: Receives synced changes from organization repo for code review
  - **Source**: Synced from `org/main`
  
- **Branch**: `master`
  - **Purpose**: Production/deployment branch
  - **Source**: Receives PRs from `dev` branch after review

## Workflow Steps

### 0. Initial Sync (One-time or when needed)
If you have deployment fixes in personal repo `master` that need to be synced to organization repo:

```bash
# In personal repo
cd /path/to/personal-repo
./sync-master-to-org-main.sh
```

This ensures organization repo has all the latest deployment fixes before development continues.

### 1. Development Phase
Work in the **organization repo** on the `main` branch:

```bash
# Clone organization repo (if not already)
git clone <organization-repo-url>
cd OS-Atlas-main
git checkout main

# Make your changes
# ... edit files ...

# Commit and push to organization repo
git add .
git commit -m "Feature: Add new functionality"
git push origin main
```

### 2. Sync to Personal Repo
Sync changes from organization repo to personal repo's `dev` branch:

```bash
# In personal repo
cd /path/to/personal-repo
./sync-org-to-dev.sh
```

This script:
- Fetches latest from organization repo
- Merges `org/main` into local `dev` branch
- Pushes `dev` branch to personal repo

### 3. Code Review
Review the changes in personal repo's `dev` branch:

```bash
# In personal repo
git checkout dev
git pull origin dev

# Review changes, test, etc.
```

### 4. Deploy to Production
After review and testing, create a PR in personal repo:

1. **Create PR on GitHub**:
   - Base branch: `master`
   - Compare branch: `dev`
   - Add reviewers, description, etc.

2. **After PR approval and merge**:
   - Changes are merged into `master`
   - `master` branch auto-deploys to production (`osatlas.tech`)

## Setup Instructions

### Initial Setup

1. **Run the setup script**:
   ```bash
   chmod +x setup-git-workflow.sh
   ./setup-git-workflow.sh <organization-repo-url>
   ```

   This will:
   - Add organization repo as `org` remote
   - Sync current `master` to organization repo's `main` branch
   - Create `dev` branch in personal repo
   - Push `dev` branch to personal repo

2. **Verify setup**:
   ```bash
   git remote -v
   # Should show:
   # origin  <personal-repo-url>
   # org    <organization-repo-url>
   
   git branch -a
   # Should show master and dev branches
   ```

### Daily Workflow

#### For Development (Organization Repo)
```bash
# Work in organization repo
cd /path/to/org-repo
git checkout main
# ... make changes ...
git add .
git commit -m "Your commit message"
git push origin main
```

#### For Syncing (Personal Repo)
```bash
# Sync organization changes to personal repo
cd /path/to/personal-repo
./sync-org-to-dev.sh
```

#### For Deployment (Personal Repo)
```bash
# After review, create PR on GitHub:
# dev → master

# Or manually merge (if you have permissions):
git checkout master
git pull origin master
git merge dev
git push origin master
```

## Scripts

### `setup-git-workflow.sh`
Initial setup script that:
- Adds organization repo as remote
- Syncs current state to organization repo
- Creates `dev` branch structure

**Usage**:
```bash
./setup-git-workflow.sh <organization-repo-url>
```

### `sync-master-to-org-main.sh`
Syncs deployment fixes from personal repo's `master` branch to organization repo's `main` branch.
Use this when you have deployment fixes that need to be available for development.

**Usage**:
```bash
./sync-master-to-org-main.sh
```

### `sync-org-to-dev.sh`
Syncs changes from organization repo's `main` branch to personal repo's `dev` branch.

**Usage**:
```bash
./sync-org-to-dev.sh
```

## Branch Protection Rules (Recommended)

### Personal Repo

1. **`master` branch**:
   - Require PR reviews before merging
   - Require status checks to pass
   - Require branches to be up to date
   - Do not allow force pushes

2. **`dev` branch**:
   - Allow direct pushes (for syncing)
   - Optional: Require PR reviews for major changes

### Organization Repo

1. **`main` branch**:
   - Allow direct pushes (development branch)
   - Optional: Require PR reviews for major features

## Troubleshooting

### Merge Conflicts During Sync

If you get merge conflicts when running `sync-org-to-dev.sh`:

```bash
# Resolve conflicts manually
git status  # See conflicted files
# Edit files to resolve conflicts
git add .
git commit
git push origin dev
```

### Out of Sync Branches

If branches get out of sync:

```bash
# Reset dev from master (if needed)
git checkout dev
git reset --hard master
git push origin dev --force  # Use with caution!
```

### Check Sync Status

```bash
# See commits in org/main that aren't in dev
git fetch org
git log dev..org/main --oneline

# See commits in dev that aren't in master
git log master..dev --oneline
```

## Best Practices

1. **Always sync before creating PR**: Run `sync-org-to-dev.sh` before creating PR from `dev` to `master`

2. **Keep commits atomic**: Make small, focused commits in organization repo

3. **Write clear commit messages**: Use conventional commit format:
   ```
   feat: Add new feature
   fix: Fix bug
   refactor: Refactor code
   docs: Update documentation
   ```

4. **Test before syncing**: Test changes in organization repo before syncing to personal repo

5. **Review before deploying**: Always review changes in `dev` branch before creating PR to `master`

## Quick Reference

| Action | Command | Location |
|--------|---------|----------|
| Sync deployment fixes | `./sync-master-to-org-main.sh` | Personal repo |
| Develop | `git push origin main` | Organization repo |
| Sync for review | `./sync-org-to-dev.sh` | Personal repo |
| Review | Review `dev` branch | Personal repo (GitHub) |
| Deploy | Create PR: `dev → master` | Personal repo (GitHub) |

