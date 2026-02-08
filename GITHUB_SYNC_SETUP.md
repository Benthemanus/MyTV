# Automatic GitHub Sync Setup

This guide explains how to set up **automatic GitHub synchronization** so that every checkpoint in any Manus account automatically updates the GitHub repository. This makes it trivial to migrate between accounts.

## Overview

**Goal**: Every time you save a checkpoint in Manus, the code automatically pushes to GitHub.

**Benefit**: Seamlessly move between multiple Manus accounts without manual git commands.

```
Account A → Save Checkpoint → Auto-push to GitHub
                                        ↓
Account B → Import from GitHub → Has latest code
                                        ↓
Account C → Import from GitHub → Has all updates
```

## One-Time Setup (First Account)

### Step 1: Create GitHub Personal Access Token

1. Go to: https://github.com/settings/tokens/new
2. Click **"Generate new token"** → **"Generate new token (classic)"**
3. Fill in:
   - **Token name**: `MyTV Auto-Sync`
   - **Expiration**: 90 days (or "No expiration" if preferred)
   - **Scopes**: Check only `repo` (full control of private repositories)
4. Click **"Generate token"**
5. **Copy the token** (you won't see it again!)
   - Format: `ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`

### Step 2: Add Token to Manus Environment

In your Manus project:

1. Go to **Management UI** → **Settings** → **Secrets**
2. Click **"Add Secret"**
3. Create new secret:
   - **Key**: `GITHUB_TOKEN`
   - **Value**: Paste your token from Step 1
4. Click **"Save"**

### Step 3: Initialize Git in Project

Run this command in the project directory:

```bash
bash setup-github-sync.sh
```

This script:
- Verifies git is configured
- Checks for `GITHUB_TOKEN`
- Installs a post-commit hook
- Enables auto-push on every commit

### Step 4: Test Auto-Sync

1. Make a small change to any file (e.g., add a comment)
2. Save a checkpoint in Manus
3. Check GitHub: https://github.com/benthemanus/mytv/commits
4. You should see a new commit with your changes

✓ If you see the commit, auto-sync is working!

## Using Auto-Sync in New Accounts

### When Importing to a New Manus Account

1. **Create new Manus project** with "web-db-user" features
2. **Import from GitHub**:
   - Paste: `https://github.com/benthemanus/mytv`
   - Manus clones the repo and sets up the project
3. **Add GITHUB_TOKEN to new account**:
   - Management UI → Settings → Secrets
   - Add `GITHUB_TOKEN` with your GitHub token
4. **Run setup script**:
   ```bash
   bash setup-github-sync.sh
   ```
5. **Continue development** — all checkpoints auto-sync!

### Workflow Across Multiple Accounts

```
┌─────────────────────────────────────────────────────────┐
│ Account A (Original)                                    │
│ - Make changes                                          │
│ - Save checkpoint → Auto-pushes to GitHub               │
└─────────────────────────────────────────────────────────┘
                           ↓
                    GitHub Repository
                    (Always up-to-date)
                           ↓
┌─────────────────────────────────────────────────────────┐
│ Account B (New)                                         │
│ - Import from GitHub                                    │
│ - Add GITHUB_TOKEN                                      │
│ - Make changes                                          │
│ - Save checkpoint → Auto-pushes to GitHub               │
└─────────────────────────────────────────────────────────┘
                           ↓
                    GitHub Repository
                    (Updated with B's changes)
                           ↓
┌─────────────────────────────────────────────────────────┐
│ Account C (Another New)                                 │
│ - Import from GitHub (has A + B's changes)              │
│ - Add GITHUB_TOKEN                                      │
│ - Continue development...                               │
└─────────────────────────────────────────────────────────┘
```

## How It Works

### The Git Hook

When you save a checkpoint in Manus:

1. Manus creates a git commit with your changes
2. `.git/hooks/post-commit` hook runs automatically
3. Hook executes: `git push origin main` (or `master`)
4. Your code is pushed to GitHub

### What Gets Synced

✓ All code changes
✓ Database schema updates
✓ Configuration files
✓ Documentation

✗ Database data (each account has its own database)
✗ Uploaded media files (stored in S3, not git)
✗ `.env` files (secrets stay local)

## Troubleshooting

### "Push failed" or "Permission denied"

**Problem**: GITHUB_TOKEN not set or invalid

**Solution**:
1. Verify token is set: `echo $GITHUB_TOKEN` (should show `ghp_...`)
2. Regenerate token if expired: https://github.com/settings/tokens
3. Update token in Manus Secrets
4. Run setup script again: `bash setup-github-sync.sh`

### "fatal: 'origin' does not appear to be a 'git' repository"

**Problem**: Git remote not configured

**Solution**:
```bash
git remote add origin https://github.com/benthemanus/mytv.git
bash setup-github-sync.sh
```

### Checkpoint saved but GitHub not updated

**Problem**: Post-commit hook not running

**Solution**:
1. Verify hook exists: `ls -la .git/hooks/post-commit`
2. Check hook is executable: `chmod +x .git/hooks/post-commit`
3. Check git logs: `git log --oneline | head -5`
4. Re-run setup: `bash setup-github-sync.sh`

### Token keeps expiring

**Problem**: GitHub token has expiration date

**Solution**:
1. Create new token with "No expiration" option
2. Update GITHUB_TOKEN in Manus Secrets
3. Regenerate token before expiration (GitHub sends email reminder)

## Security Best Practices

### Protecting Your Token

1. **Never commit the token** to git (it's in Manus Secrets, not `.env`)
2. **Use minimal scopes** (only `repo` scope needed)
3. **Rotate tokens regularly** (every 90 days recommended)
4. **Revoke old tokens**: https://github.com/settings/tokens
5. **Different tokens per account** (optional, but safer)

### If Token is Compromised

1. Go to: https://github.com/settings/tokens
2. Click **"Delete"** on the compromised token
3. Create a new token
4. Update all Manus accounts with new token
5. GitHub will automatically revoke the old token

## Advanced: Multiple Tokens Per Account

If you want different tokens for different Manus accounts:

1. Create separate tokens for each account
2. Add each token to its Manus project Secrets
3. Each account will push with its own token
4. All push to the same GitHub repository

This is useful for:
- Audit trails (see which account made which changes)
- Revoking access to specific accounts
- Compliance/security requirements

## Disabling Auto-Sync

If you want to stop auto-pushing:

### Option 1: Delete the hook
```bash
rm .git/hooks/post-commit
```

### Option 2: Unset the token
```bash
# In Manus Management UI → Settings → Secrets
# Delete or clear GITHUB_TOKEN
```

### Option 3: Disable temporarily
```bash
chmod -x .git/hooks/post-commit  # Disable
chmod +x .git/hooks/post-commit  # Re-enable
```

## Monitoring Sync Status

### Check GitHub Commits

Visit: https://github.com/benthemanus/mytv/commits

You should see:
- Recent commits from each Manus account
- Timestamps matching when you saved checkpoints
- Commit messages like "Update MyTV project"

### Check Local Git Status

```bash
# See last commit
git log -1 --oneline

# See all commits
git log --oneline | head -20

# Check remote status
git remote -v
```

## FAQ

**Q: Do I need to do this setup in every new account?**
A: Yes, but it's just running `bash setup-github-sync.sh` after importing the repo.

**Q: What if I forget to add GITHUB_TOKEN?**
A: Auto-sync will be skipped silently. You can add it later and re-run the setup script.

**Q: Can I use this with a private GitHub repository?**
A: Yes! The token has `repo` scope which includes private repos.

**Q: What if two accounts try to push at the same time?**
A: Git handles this gracefully. If there's a conflict, you'll need to manually resolve it (rare in practice).

**Q: Can I use SSH keys instead of tokens?**
A: Yes, but tokens are simpler for Manus. SSH requires additional setup.

**Q: Does this work with GitHub Organizations?**
A: Yes! Just ensure your token has access to the organization's repositories.

## Next Steps

1. ✓ Create GitHub personal access token
2. ✓ Add GITHUB_TOKEN to Manus Secrets
3. ✓ Run `bash setup-github-sync.sh`
4. ✓ Test by saving a checkpoint
5. ✓ Verify commit appears on GitHub
6. ✓ Ready to migrate between accounts!

---

**You're all set!** Your MyTV project is now portable across unlimited Manus accounts.
