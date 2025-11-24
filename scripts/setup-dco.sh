#!/bin/bash
#
# Setup script to configure DCO (Developer Certificate of Origin) sign-off
# This ensures all commits automatically include the required Signed-off-by line
#

set -e

echo "🔧 Setting up DCO sign-off configuration..."

# Get the repository root
REPO_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
HOOKS_DIR="$REPO_ROOT/.git/hooks"

# Check if we're in a git repository
if [ ! -d "$REPO_ROOT/.git" ]; then
  echo "❌ Error: Not in a git repository"
  exit 1
fi

# Ensure hooks directory exists
mkdir -p "$HOOKS_DIR"

# Check if commit-msg hook exists
if [ -f "$HOOKS_DIR/commit-msg" ]; then
  echo "✓ commit-msg hook already exists"
  
  # Check if it's the DCO hook
  if grep -q "DCO sign-off" "$HOOKS_DIR/commit-msg"; then
    echo "✓ DCO commit-msg hook is already installed"
  else
    echo "⚠️  Warning: commit-msg hook exists but doesn't appear to be the DCO hook"
    echo "   Backing up existing hook to commit-msg.backup"
    cp "$HOOKS_DIR/commit-msg" "$HOOKS_DIR/commit-msg.backup"
  fi
else
  echo "📝 Creating commit-msg hook..."
fi

# Create/update the commit-msg hook
cat > "$HOOKS_DIR/commit-msg" << 'HOOK_EOF'
#!/bin/sh
#
# Git commit-msg hook to automatically add DCO sign-off if missing
# This ensures all commits pass the DCO check, even when committing manually
#

# Get the commit message file path
commit_msg_file="$1"

# Check if the commit message already contains a Signed-off-by line
# Check for both start-of-line and any occurrence (more robust)
if grep -qE "^Signed-off-by:|Signed-off-by:" "$commit_msg_file" 2>/dev/null; then
  # Already has sign-off, nothing to do
  exit 0
fi

# Get the author's name and email from git config
# Try GIT_AUTHOR_NAME/EMAIL first (for --author flag), then fall back to user.name/email
author_name="${GIT_AUTHOR_NAME:-$(git config user.name)}"
author_email="${GIT_AUTHOR_EMAIL:-$(git config user.email)}"

# If we can't get author info, try to extract from GIT_AUTHOR_IDENT
if [ -z "$author_name" ] || [ -z "$author_email" ]; then
  git_author_ident=$(git var GIT_AUTHOR_IDENT 2>/dev/null)
  if [ -n "$git_author_ident" ]; then
    # Format: "Name <email> timestamp timezone"
    author_name=$(echo "$git_author_ident" | sed -n 's/^\(.*\) <.*/\1/p')
    author_email=$(echo "$git_author_ident" | sed -n 's/^.* <\([^>]*\)>.*/\1/p')
  fi
fi

# If we still don't have author info, skip (don't break the commit)
if [ -z "$author_name" ] || [ -z "$author_email" ]; then
  echo "⚠️  Warning: Could not determine author name/email for DCO sign-off"
  echo "   Please add 'Signed-off-by: Your Name <your.email@example.com>' manually"
  exit 0
fi

# Add the Signed-off-by line to the commit message
# Add it after the commit message body, before any existing trailers
{
  # Read the commit message
  cat "$commit_msg_file"
  
  # Add a blank line if the message doesn't end with one
  # Check if last character is a newline
  if [ "$(tail -c 1 "$commit_msg_file" 2>/dev/null | wc -l)" -eq 0 ]; then
    echo ""
  fi
  
  # Add the Signed-off-by line
  echo "Signed-off-by: $author_name <$author_email>"
} > "$commit_msg_file.tmp" && mv "$commit_msg_file.tmp" "$commit_msg_file"

# Debug output (only if GIT_DEBUG is set)
if [ -n "$GIT_DEBUG" ]; then
  echo "✓ Added DCO sign-off: Signed-off-by: $author_name <$author_email>"
fi

exit 0
HOOK_EOF

# Make the hook executable
chmod +x "$HOOKS_DIR/commit-msg"
echo "✓ Made commit-msg hook executable"

# Configure git to use signoff by default (optional, as backup)
# This can be overridden with --no-signoff if needed
if git config --get commit.gpgsign >/dev/null 2>&1; then
  echo "ℹ️  Note: GPG signing is configured. DCO hook will still work."
fi

# Verify git user configuration
user_name=$(git config user.name 2>/dev/null || echo "")
user_email=$(git config user.email 2>/dev/null || echo "")

if [ -z "$user_name" ] || [ -z "$user_email" ]; then
  echo ""
  echo "⚠️  Warning: Git user.name or user.email is not configured"
  echo "   Please run:"
  echo "   git config --global user.name 'Your Name'"
  echo "   git config --global user.email 'your.email@example.com'"
  echo ""
else
  echo "✓ Git user configured: $user_name <$user_email>"
fi

echo ""
echo "✅ DCO sign-off setup complete!"
echo ""
echo "From now on, all commits will automatically include the DCO sign-off."
echo "You can test it by making a commit - the 'Signed-off-by' line will be added automatically."
echo ""
echo "To verify the hook is working, you can run:"
echo "  GIT_DEBUG=1 git commit --allow-empty -m 'Test commit'"
echo ""

