# MyTV — Personal Channel Surfing Platform

A retro-futuristic personal media server that simulates TV channel surfing. Upload your films, TV series, audiobooks, and personal videos—each becomes a virtual channel with continuous playback simulation. Flip through your media library like you're surfing satellite TV.

## Features

- **Virtual Channel Surfing**: Every media file is a channel playing continuously in the background
- **Real-time Timeline**: See exactly where each channel is playing (e.g., "Die Hard - 34 minutes in")
- **Automatic Device Login**: No account friction—just open and use
- **S3 Cloud Storage**: Upload media directly to cloud storage, access from any device
- **Channel Organization**: Individual channels, series grouping, or custom playlists
- **Viewing Analytics**: Track watch time and content preferences
- **Retro-Futuristic UI**: Scanlines, chromatic aberration, neon cyan/magenta aesthetic

## Tech Stack

- **Frontend**: React 19 + TypeScript + Tailwind CSS 4
- **Backend**: Node.js + Express + tRPC 11
- **Database**: MySQL/TiDB (Drizzle ORM)
- **Storage**: S3 (via Manus Forge API)
- **Auth**: Device-based (no OAuth required)

## Quick Start in Manus

### Option 1: Import from GitHub (Recommended)

1. **Create a new Manus project**
   - Go to Manus dashboard
   - Click "Create Project"
   - Select "Web App with Database"
   - Choose "Import from GitHub"

2. **Connect your GitHub repo**
   - Enter repository URL: `https://github.com/benthemanus/mytv`
   - Manus will auto-detect the project type and scaffold everything

3. **Deploy**
   - Manus automatically installs dependencies
   - Database schema is applied
   - Dev server starts on first boot

### Option 2: Manual Setup

1. **Create a new Manus project**
   - Select "Web App with Database" template
   - Choose "web-db-user" features

2. **Copy project files**
   - Download this repository as ZIP
   - Extract into your Manus project directory
   - Replace the default files

3. **Install dependencies**
   ```bash
   pnpm install
   pnpm db:push
   ```

4. **Start development**
   ```bash
   pnpm dev
   ```

## Environment Variables

All environment variables are **automatically injected** by Manus. No manual setup needed:

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | MySQL/TiDB connection string |
| `JWT_SECRET` | Session signing key |
| `VITE_APP_ID` | Manus OAuth app ID |
| `BUILT_IN_FORGE_API_URL` | S3 storage endpoint |
| `BUILT_IN_FORGE_API_KEY` | S3 authentication token |

## Project Structure

```
mytv/
├── client/                 # React frontend
│   ├── src/
│   │   ├── pages/         # Page components (Home, Dashboard)
│   │   ├── components/    # Reusable UI components
│   │   ├── contexts/      # React contexts (DeviceAuth)
│   │   └── lib/           # Utilities (tRPC client)
│   └── public/            # Static assets
├── server/                # Node.js backend
│   ├── routers.ts         # tRPC procedure definitions
│   ├── db.ts              # Database helpers
│   ├── device-auth.ts     # Device authentication
│   ├── presigned-upload.ts # S3 presigned URLs
│   └── _core/             # Framework internals
├── drizzle/               # Database schema & migrations
│   └── schema.ts          # Table definitions
└── storage.ts             # S3 storage helpers
```

## Key Workflows

### Uploading Media

1. Click **"+ ADD MEDIA"** button
2. Drag-and-drop or select a video/audio file
3. Enter channel title and optional description
4. Click **"UPLOAD & CREATE CHANNEL"**
5. Browser uploads directly to S3 (no server payload limits)
6. Media record created in database
7. Channel automatically created and appears in guide

### Watching Channels

1. **Channel Guide** (left sidebar) shows all channels with real-time progress
2. Click any channel to select it
3. **Player** (right side) syncs to virtual timeline and starts playing
4. Playback position calculated from channel start time (continuous loop)
5. Switch channels instantly—each resumes from its virtual position

### Creating Series/Playlists

1. Upload multiple episodes/videos
2. Go to **Dashboard** → **Channels** tab
3. Create new channel with type "series" or "playlist"
4. Add media in sequence
5. Channel plays episodes back-to-back on loop

## Virtual Timeline Engine

The core innovation: **channels never stop playing**. Each channel has a `virtualStartTime` (when it was created). Current playback position is calculated as:

```
elapsedTime = now - virtualStartTime
currentPosition = elapsedTime % totalDurationOfAllMedia
```

This means:
- Die Hard (2h) created at midnight → at 10:34 AM, it's 34 minutes in
- Persists across sessions and devices
- Multiple users see different positions (each has own device ID)

## Database Schema

### Core Tables

- **users**: Device-based user profiles (no OAuth)
- **media**: Uploaded files with S3 URLs and metadata
- **channels**: Virtual TV channels with timeline info
- **channelMedia**: Mapping of media to channels (sequence order)
- **viewingHistory**: User watch time tracking
- **playlists**: Custom user-created playlists
- **analytics**: Aggregated viewing statistics

## Testing

Run all tests:
```bash
pnpm test
```

Tests cover:
- Virtual timeline calculations (edge cases, looping, multi-media sequences)
- Device authentication (user creation, persistence)
- Auth logout flow

## Deployment

### To a New Manus Account

1. **Create new Manus project** with "web-db-user" features
2. **Import from GitHub**:
   - Paste repo URL: `https://github.com/benthemanus/mytv`
   - Manus auto-configures everything
3. **Deploy**:
   - Click "Publish" button in Management UI
   - Custom domain support available in Settings

### To External Hosting (Railway, Render, etc.)

1. **Clone the repository**:
   ```bash
   git clone https://github.com/benthemanus/mytv.git
   cd mytv
   ```

2. **Set environment variables** on your hosting platform:
   - `DATABASE_URL`: Your MySQL/TiDB connection
   - `JWT_SECRET`: Generate a random string
   - `VITE_APP_ID`: Create OAuth app (if using OAuth)
   - S3 credentials for file storage

3. **Build and deploy**:
   ```bash
   pnpm install
   pnpm build
   pnpm start
   ```

## Migrating Between Manus Accounts

### Step 1: Export Current Project
- In current Manus account, go to Management UI → Settings → GitHub
- Click "Export to GitHub" (or use this repo as source)

### Step 2: Create New Project in New Account
- New Manus account → Create Project → "Web App with Database"
- Select "Import from GitHub"
- Paste: `https://github.com/benthemanus/mytv`

### Step 3: Restore Data (Optional)
- Old database data doesn't migrate automatically
- You'll start with a fresh library in the new account
- Media files remain in S3 (can re-link if needed)
- To preserve data: export database dump before switching

## Development

### Adding Features

1. **Update database schema** in `drizzle/schema.ts`
2. **Run migrations**: `pnpm db:push`
3. **Add database helpers** in `server/db.ts`
4. **Create tRPC procedures** in `server/routers.ts`
5. **Build frontend** in `client/src/pages/` or `client/src/components/`
6. **Write tests** in `server/*.test.ts`
7. **Run tests**: `pnpm test`

### Styling

- Global theme in `client/src/index.css`
- Component styling with Tailwind + shadcn/ui
- Retro-futuristic aesthetic: scanlines, cyan/magenta neon, monospace fonts

## Troubleshooting

### Media Upload Fails
- Check browser console for errors
- Verify S3 credentials are set (automatic in Manus)
- Ensure file size is reasonable (tested up to 1GB+)

### Channels Not Appearing
- Refresh page (Ctrl+R)
- Check Dashboard → Analytics to verify media was created
- Look at browser Network tab for API errors

### Device Auth Not Working
- Clear localStorage and reload
- Check browser console for "Device authentication failed" errors
- Verify `VITE_APP_ID` environment variable is set

## Future Enhancements

- [ ] Batch upload with progress tracking
- [ ] Series grouping UI improvements
- [ ] Keyboard navigation (arrow keys, spacebar)
- [ ] Watch history timeline scrubber
- [ ] Personalized playlist recommendations
- [ ] Multi-device sync improvements
- [ ] Mobile app (React Native)

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review server logs in Manus Management UI
3. Check browser console for client-side errors
4. Contact Manus support: https://help.manus.im

## License

MIT

---

**Created with Manus** — Build, deploy, and migrate web apps effortlessly.
