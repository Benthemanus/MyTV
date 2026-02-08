#!/bin/bash

# MyTV GitHub Auto-Sync Setup Script
# Run this once in each new Manus instance to enable automatic GitHub sync on checkpoints
# Usage: bash setup-github-sync.sh

set -e

echo "=========================================="
echo "MyTV GitHub Auto-Sync Setup"
echo "=========================================="
echo ""
echo "This script configures automatic GitHub sync for this Manus instance."
echo "Every checkpoint will be automatically pushed to GitHub."
echo ""

# Check if git is initialized
if [ ! -d .git ]; then
    echo "❌ Error: Not in a git repository"
    echo "This script must be run in the MyTV project root directory"
    exit 1
fi

# Get current git remote
CURRENT_REMOTE=$(git remote get-url origin 2>/dev/null || echo "")

if [ -z "$CURRENT_REMOTE" ]; then
    echo "❌ Error: No git remote configured"
    echo "Please run: git remote add origin https://github.com/benthemanus/mytv.git"
    exit 1
fi

echo "✓ Git remote configured: $CURRENT_REMOTE"
echo ""

# Check for GitHub token
if [ -z "$GITHUB_TOKEN" ]; then
    echo "⚠️  GITHUB_TOKEN environment variable not set"
    echo ""
    echo "To enable automatic pushes, set your GitHub personal access token:"
    echo ""
    echo "1. Go to: https://github.com/settings/tokens/new"
    echo "2. Create a new token with 'repo' scope"
    echo "3. Copy the token"
    echo "4. Set it in your Manus environment:"
    echo ""
    echo "   export GITHUB_TOKEN=ghp_xxxxxxxxxxxxx"
    echo ""
    echo "Or add to your Manus project secrets in Management UI → Settings → Secrets"
    echo ""
else
    echo "✓ GITHUB_TOKEN is set"
fi

# Create post-checkpoint hook
echo ""
echo "Setting up post-checkpoint hook..."
echo ""

# Create hooks directory if it doesn't exist
mkdir -p .git/hooks

# Create post-commit hook that pushes to GitHub
cat > .git/hooks/post-commit << 'EOF'
#!/bin/bash

# Auto-push to GitHub after every commit
# This runs after 'git commit' which Manus uses for checkpoints

if [ -n "$GITHUB_TOKEN" ]; then
    echo "[MyTV] Syncing checkpoint to GitHub..."
    git push origin main 2>/dev/null || git push origin master 2>/dev/null || echo "[MyTV] Push skipped (no upstream branch yet)"
else
    echo "[MyTV] Skipping GitHub sync (GITHUB_TOKEN not set)"
fi
EOF

chmod +x .git/hooks/post-commit

echo "✓ Post-commit hook installed"
echo ""

# Create setup instructions file
cat > .github-sync-status.txt << 'EOF'
MyTV GitHub Auto-Sync Status
=============================

Setup Date: $(date)
Git Remote: $(git remote get-url origin)
GitHub Token: $([ -n "$GITHUB_TOKEN" ] && echo "✓ Set" || echo "✗ Not set")

How It Works:
- Every checkpoint saved in Manus triggers a git commit
- The post-commit hook automatically pushes to GitHub
- Your code is always in sync across accounts

To verify sync is working:
1. Make a change to the code
2. Save a checkpoint in Manus
3. Check GitHub: https://github.com/benthemanus/mytv/commits

Troubleshooting:
- If push fails, check GITHUB_TOKEN is set correctly
- Verify you have push access to the repository
- Check git remote: git remote -v

To disable auto-sync:
- Delete .git/hooks/post-commit
- Or unset GITHUB_TOKEN environment variable
EOF

echo "✓ Sync status file created: .github-sync-status.txt"
echo ""

# Verify git configuration
echo "Verifying git configuration..."
echo ""
echo "Remote URL: $(git remote get-url origin)"
echo "Current branch: $(git branch --show-current)"
echo "Last commit: $(git log -1 --oneline)"
echo ""

echo "=========================================="
echo "✓ Setup Complete!"
echo "=========================================="
echo ""
echo "Next steps:"
echo "1. Set GITHUB_TOKEN in your Manus environment"
echo "2. Make a change to the code"
echo "3. Save a checkpoint"
echo "4. Check GitHub to verify auto-sync worked"
echo ""
echo "For help: See MIGRATION_GUIDE.md"
echo ""
