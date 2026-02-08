# MyTV Migration Guide

This guide explains how to move MyTV between Manus accounts or self-hosted environments.

## Quick Migration (Manus to Manus)

### For New Manus Account Owners

**Goal**: Set up MyTV in your new Manus account and continue development.

#### Step 1: Create New Manus Project

1. Log into your **new Manus account**
2. Click **"Create Project"** or **"New Project"**
3. Select **"Web App with Database"** template
4. Choose features: **db**, **server**, **user**
5. Click **"Create"**

#### Step 2: Import from GitHub

1. In your new project, go to **Management UI** → **Settings** → **GitHub**
2. Click **"Import from GitHub"** or **"Connect Repository"**
3. Enter repository URL:
   ```
   https://github.com/benthemanus/mytv
   ```
4. Manus will auto-detect the project type and scaffold everything

#### Step 3: Verify Setup

1. **Dev server starts automatically** (check Management UI → Preview)
2. **Database schema applied** (Manus runs migrations automatically)
3. **Environment variables injected** (no manual setup needed)
4. Open the preview URL and you should see the MyTV interface

#### Step 4: Start Using

- Click **"+ ADD MEDIA"** to upload your first video/audio file
- Channels will appear in the guide automatically
- All data is stored in your new account's database

### Preserving Data Between Accounts

**Note**: Database data does NOT automatically migrate. Each Manus account has its own database.

#### Option A: Export and Re-upload Media

1. **In old account**:
   - Download all media files from S3 (via Dashboard or direct S3 access)
   - Note down channel names and descriptions

2. **In new account**:
   - Re-upload media files using the upload interface
   - Recreate channels with same names/descriptions
   - Viewing history will start fresh

#### Option B: Database Dump (Advanced)

1. **In old account**:
   - Access database via Management UI → Database panel
   - Export tables as SQL dump
   - Save locally

2. **In new account**:
   - Access database via Management UI → Database panel
   - Import SQL dump (or manually recreate key records)

#### Option C: Keep Both Accounts

- **Old account**: Archive/reference
- **New account**: Active development
- Access both via different URLs
- Media files in S3 are shared (if using same S3 bucket)

## Self-Hosting Migration

### Deploy to Railway

1. **Clone repository**:
   ```bash
   git clone https://github.com/benthemanus/mytv.git
   cd mytv
   ```

2. **Create Railway project**:
   - Go to https://railway.app
   - Click "New Project"
   - Select "Deploy from GitHub"
   - Connect your GitHub account
   - Select `benthemanus/mytv` repository

3. **Set environment variables** in Railway:
   ```
   DATABASE_URL=mysql://user:pass@host/dbname
   JWT_SECRET=your-random-secret-here
   VITE_APP_ID=your-app-id
   BUILT_IN_FORGE_API_URL=your-s3-endpoint
   BUILT_IN_FORGE_API_KEY=your-s3-key
   ```

4. **Deploy**:
   - Railway auto-builds and deploys
   - Your app is live at a Railway domain

### Deploy to Render

1. **Create Render account** and connect GitHub
2. **Create new Web Service**:
   - Repository: `benthemanus/mytv`
   - Build command: `pnpm install && pnpm build`
   - Start command: `pnpm start`

3. **Set environment variables** (same as Railway above)

4. **Deploy** — Render handles the rest

### Deploy to Vercel (Frontend Only)

**Note**: Vercel is frontend-only. You'll need a separate backend.

1. **Separate frontend and backend**:
   - Frontend: `client/` directory
   - Backend: Deploy separately to Railway/Render

2. **Connect to Vercel**:
   - Import `benthemanus/mytv` repository
   - Set root directory to `client/`
   - Set environment variables for backend API URL

## Troubleshooting Migration

### "Cannot find module" errors

**Solution**: Run migrations and reinstall dependencies
```bash
pnpm install
pnpm db:push
pnpm dev
```

### Database connection fails

**Solution**: Verify `DATABASE_URL` environment variable
- Check format: `mysql://user:password@host:port/database`
- Ensure SSL is enabled (if required)
- Test connection manually

### S3 upload fails

**Solution**: Verify S3 credentials
- Check `BUILT_IN_FORGE_API_KEY` and `BUILT_IN_FORGE_API_URL`
- Ensure S3 bucket permissions allow uploads
- Check browser console for specific error messages

### Device auth not working

**Solution**: Clear browser data and re-authenticate
```bash
# In browser console:
localStorage.clear()
sessionStorage.clear()
```
Then reload the page.

## Rollback to Previous Account

If you need to revert to your old Manus account:

1. **Keep both accounts active** (don't delete the old one)
2. **Access old account** via its unique Manus URL
3. **Switch projects** by changing the URL or using Manus dashboard
4. **Export data** before permanently deleting

## Keeping Code in Sync

### If You Fork the Repository

1. **Fork** `benthemanus/mytv` on GitHub
2. **Make changes** in your fork
3. **Push to your fork**
4. **Create Pull Request** to upstream (optional)
5. **New Manus projects** can import from your fork

### If You Clone and Modify

1. **Clone** the repository
2. **Make changes** locally
3. **Push to your own GitHub repo**
4. **Update Manus projects** to point to your repo URL

## Checklist for New Account

- [ ] Created new Manus project with "web-db-user" features
- [ ] Imported from GitHub (or manually copied files)
- [ ] Dev server is running (check Management UI)
- [ ] Database schema applied (no errors in logs)
- [ ] Uploaded first media file successfully
- [ ] Channel appears in guide with correct progress
- [ ] Player syncs to virtual timeline correctly
- [ ] Dashboard shows analytics data

## Support

For migration issues:
1. Check **Manus Management UI** → **Database** panel for connection status
2. Review **Dev Server Logs** for errors
3. Check **Browser Console** (F12) for frontend errors
4. Contact **Manus Support**: https://help.manus.im

---

**Happy migrating!** MyTV is designed to be portable—move it anywhere, anytime.
