# MyTV Quick Start Guide

**New to MyTV? Start here.**

## For New Manus Accounts

### 1. Import Project (2 minutes)

```
Manus Dashboard → Create Project → Web App with Database
→ Import from GitHub → https://github.com/benthemanus/mytv
```

Manus will automatically:
- Clone the repository
- Install dependencies
- Apply database schema
- Start the dev server

### 2. Enable GitHub Auto-Sync (1 minute)

```bash
# In your Manus project terminal:
bash setup-github-sync.sh
```

Then add your GitHub token in:
```
Management UI → Settings → Secrets → Add GITHUB_TOKEN
```

See [GITHUB_SYNC_SETUP.md](./GITHUB_SYNC_SETUP.md) for detailed instructions.

### 3. Start Using MyTV (30 seconds)

1. Click **"+ ADD MEDIA"** button
2. Upload a video or audio file
3. Enter a channel name
4. Click **"UPLOAD & CREATE CHANNEL"**
5. Channel appears in the guide!

## For Existing Users Migrating Accounts

### 1. Create New Manus Project

Same as above: Import from GitHub

### 2. Enable GitHub Sync

```bash
bash setup-github-sync.sh
```

### 3. Restore Your Library (Optional)

**Option A: Re-upload media**
- Upload your media files again
- Channels recreate automatically

**Option B: Export/import database**
- Export database from old account
- Import into new account
- (See MIGRATION_GUIDE.md for details)

## First Time Using MyTV?

### Understanding the Interface

```
┌─────────────────────────────────────────────────┐
│  [MYTV]              DASHBOARD    + ADD MEDIA   │
├──────────────────────────────────────────────────┤
│                                                   │
│  CHANNELS [3]        │  [NO CHANNEL SELECTED]   │
│  ─────────────────   │                          │
│  ✓ Die Hard          │  Select a channel to     │
│  ✓ Black Mirror      │  begin surfing           │
│  ✓ Audiobook 1       │                          │
│                      │                          │
└──────────────────────────────────────────────────┘
```

**Left Panel**: Channel guide showing all your channels with real-time progress
**Right Panel**: Video/audio player that syncs to the virtual timeline

### Key Concepts

**Virtual Timeline**: Each channel plays continuously, even when you're not watching. When you tune in, you see where it's currently playing.

Example: Die Hard (2 hours) created at midnight
- 10:34 AM → 34 minutes in
- 2:15 PM → 2 hours 15 min (loops back to start)
- Next day 12:00 AM → Back at start

**Channels**: Each media file is a channel. Upload a movie → it becomes a channel.

**Dashboard**: Manage your library, view analytics, upload new media

## Common Tasks

### Upload Media

1. Click **"+ ADD MEDIA"**
2. Drag-and-drop or select file
3. Enter channel title
4. Click **"UPLOAD & CREATE CHANNEL"**
5. Wait for upload to complete
6. Channel appears in guide

### Switch Channels

1. Click any channel in the left panel
2. Player automatically syncs to that channel's timeline
3. Playback starts from the calculated position

### Create a Series

1. Upload multiple episodes
2. Go to **Dashboard** → **Channels**
3. Create new channel with type "series"
4. Add episodes in order
5. Channel plays episodes back-to-back on loop

### View Analytics

1. Click **"DASHBOARD"**
2. Go to **Analytics** tab
3. See total media, channels, watch time, and recent activity

### Delete a Channel

1. Go to **Dashboard** → **Channels**
2. Find the channel
3. Click **"Delete"**
4. Confirm

## Troubleshooting

### Upload fails

- Check file size (should work up to 1GB+)
- Verify file is video/audio format
- Check browser console (F12) for errors
- Try a different file to test

### Channel doesn't appear

- Refresh page (Ctrl+R)
- Check Dashboard → Analytics to verify upload succeeded
- Check browser Network tab for API errors

### Player doesn't play

- Check file format is supported (MP4, WebM for video; MP3, WAV for audio)
- Try playing in browser's native player first
- Check browser console for errors

### GitHub sync not working

- Verify GITHUB_TOKEN is set in Manus Secrets
- Run `bash setup-github-sync.sh` again
- Check git status: `git status`
- See GITHUB_SYNC_SETUP.md for more help

## Next Steps

- **Read full README**: [README.md](./README.md)
- **Setup GitHub sync**: [GITHUB_SYNC_SETUP.md](./GITHUB_SYNC_SETUP.md)
- **Learn about migration**: [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md)
- **Check development guide**: [README.md#development](./README.md#development)

## Need Help?

1. Check the relevant guide above
2. Review browser console (F12) for error messages
3. Check Manus Management UI → Dev Server logs
4. Contact Manus Support: https://help.manus.im

---

**Enjoy your personal TV experience!** 📺
