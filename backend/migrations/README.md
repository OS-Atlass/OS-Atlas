# Database Migrations

This directory contains database migrations for the OS-Atlas project.

## Running Migrations

### Local Development

```bash
cd backend
npx tsx migrations/fix-github-urls.ts
```

### Production/Staging

```bash
# SSH into the server
ssh your-server

# Navigate to backend directory
cd /path/to/OS-Atlas/backend

# Run the migration
npx tsx migrations/fix-github-urls.ts
```

## Available Migrations

### `fix-github-urls.ts`

**Purpose:** Fixes missing GitHub URLs for GSoC organizations

**What it does:**

- Updates CHAOSS organization to `https://github.com/chaoss`
- Updates Fedora Project (dora-rs) to `https://github.com/dora-rs`
- Updates Stichting SU2 to `https://github.com/su2code`
- Updates SymPy to `https://github.com/sympy`
- Updates Checkstyle to `https://github.com/checkstyle`

**When to run:**

- After deploying the analytics fix
- On any new database instance
- If analytics are showing zeros for users with contributions to these organizations

**Safe to run multiple times:** Yes, the migration is idempotent and will only update organizations that are missing GitHub URLs.

## Creating New Migrations

1. Create a new file in this directory: `migrations/your-migration-name.ts`
2. Follow the pattern in `fix-github-urls.ts`
3. Document the migration in this README
4. Test locally before running in production
