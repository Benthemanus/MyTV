# MyTV Project TODO

## Core Infrastructure
- [x] Project initialization with web-db-user scaffold
- [x] Database schema design (media, channels, viewing history, playlists)
- [x] Virtual timeline engine implementation
- [ ] S3 integration for media file storage

## Authentication & User Management
- [x] User authentication system (already scaffolded via Manus OAuth)
- [ ] User profile management
- [ ] Cross-device sync for media library

## Media Management
- [x] Media upload interface with metadata extraction
- [x] S3 file upload and storage (backend ready, enhanced frontend with duration extraction)
- [x] Media metadata storage (title, duration, file type, S3 URL)
- [x] Media deletion and management endpoints
- [x] Support for video and audio file types

## Channel System
- [x] Channel creation from media files
- [x] Virtual timeline calculation and persistence
- [x] Individual channel mode (one file per channel)
- [ ] Series mode (grouped episodes on single channel)
- [x] Custom playlist creation
- [x] Channel organization and management

## Frontend UI - Retro-Futuristic Design
- [x] Global styling with scanlines, chromatic aberration, and system failure aesthetic
- [x] Channel guide interface with real-time progress indicators
- [x] Channel surfing UI with smooth transitions
- [x] Video/audio player with timeline sync
- [x] Media upload form with drag-and-drop
- [x] Channel management dashboard
- [x] Responsive design (desktop primary, mobile support)

## Playback & Timeline
- [x] Virtual timeline engine (calculate current position)
- [x] Player timestamp synchronization
- [ ] Continuous looping for channels (basic implementation done, needs refinement)
- [x] Progress indicator updates

## Analytics & Recommendations
- [x] Viewing history tracking (backend ready)
- [x] Watch time analytics (backend ready)
- [ ] Personalized playlist suggestions
- [ ] Content grouping recommendations

## Notifications
- [ ] Owner notification on new user signup
- [ ] Owner notification on media library milestones
- [x] In-app notification system setup (via sonner toast)

## Testing & Deployment
- [ ] Unit tests for virtual timeline logic
- [ ] Integration tests for media upload flow
- [ ] End-to-end testing of channel surfing
- [ ] Performance optimization
- [ ] Final checkpoint and deployment


## Authentication Overhaul
- [x] Implement device-based automatic authentication
- [x] Generate and store unique device ID in localStorage
- [x] Create anonymous user endpoint for device-based login
- [x] Remove OAuth login page and redirect
- [x] Update Home page to skip login and go directly to app
- [x] Test automatic authentication flow

## Bug Fixes
- [x] Remove OAuth redirect logic from main.tsx
- [x] Disable OAuth error handling that redirects to login
- [x] Ensure device auth is only authentication method

## Current Issues
- [x] Implement S3 presigned URL for direct browser upload (fixes out of memory error)
- [x] Update media upload component to use presigned URLs
- [x] Add backend endpoint to generate presigned URLs
- [x] Fix all TypeScript errors and endpoint references
