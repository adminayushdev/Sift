# Sift MVP Checklist

Phase-wise build plan from `docs/PRD.md`. Mark each item `[x]` when done and tested.

Out of scope for MVP: Google login.

## Current Status (2026-12-17)

- Phase 0 local items are verified (2026-12-17): `server/.env` has all required keys and values (`MONGODB_URI` uses DB `sift`, `JWT_SECRET` is 64 chars, `CLIENT_URL=http://localhost:5173`, `PORT=3001`), MongoDB connect succeeds, Upstash Redis `ping` returns `PONG`, client at `http://localhost:5173` returns 200, and `GET /api/health` returns 200 `{"status":"ok"}`. Vercel env vars are still pending deploy: no `.vercel` project or Vercel CLI is set up locally, so that item cannot be checked yet.
- Google login is removed from MVP docs, env and setup steps.
- Phase 1 is split into small tasks in `docs/tasks/PHASE_1_TASKS.md`. Scaffold has `error.js`, `ratelimit.js`, `auth.js` stubs; models and auth middleware update are still pending.
- Next: finish `docs/tasks/PHASE_1_TASKS.md` (T1-T10), then Phase 2 (email + password auth and `Login.jsx`).

## Phase 0: Keys and env

Guide: `docs/plans/KEYS_SETUP.md`

- [x] Create MongoDB Atlas free cluster and database user
- [x] Allow network access and copy `MONGODB_URI` (DB name `sift`)
- [x] Create Upstash Redis database and copy URL + token
- [x] Generate `JWT_SECRET`
- [x] Create `server/.env` from `server/.env.example` and fill all values
- [x] Start server and check `GET /api/health`
- [ ] Add Vercel env vars before deploy

## Phase 1: Backend foundation

Task breakdown: `docs/tasks/PHASE_1_TASKS.md`

- [ ] Mongoose models: `User`, `Video`, `Playlist`, `Note`
- [ ] Video belongs to one user. Note belongs to one video.
- [ ] Playlist belongs to one user. Video can link to many playlists.
- [ ] Auth middleware: read JWT from httpOnly cookie, set `user` on request
- [ ] Apply rate limit: 100/min general routes, 10/min auth routes
- [ ] Apply central error handler on all routes (shape `{ error: { code, message } }`)
- [x] Validate env vars on server start

## Phase 2: Account and auth

- [ ] `POST /api/auth/signup` (email + password, bcrypt hash)
- [ ] Signup creates default playlist **Learning**
- [ ] `POST /api/auth/login` (email + password) sets httpOnly JWT cookie
- [ ] `POST /api/auth/logout` clears the cookie
- [ ] `GET /api/auth/me` returns current user
- [ ] All user data queries filter by current user
- [ ] `Login.jsx`: signup form, login form, error and loading states
- [ ] `api.js`: send cookies with every request (`credentials: 'include'`)
- [ ] App header: show user or logout button
- [ ] Test: signup, login, wrong password rejected, logout

## Phase 3: Library

- [ ] `POST /api/videos`: save YouTube link, fetch title + thumbnail via oEmbed
- [ ] Show clear error if oEmbed fails. Do not save the video.
- [ ] Optional `playlistId` on add. If empty, add to **Learning**.
- [ ] `GET /api/videos`: flat list, newest first
- [ ] `DELETE /api/videos/:id`: also delete notes and playlist links
- [ ] `PATCH /api/videos/:id/watch`: toggle watched / unwatched
- [ ] `Library.jsx`: add form, list, live search by title, watched toggle, delete
- [ ] Loading, empty and error states
- [ ] Test: add valid link, add bad link, search, delete, toggle reload ke baad bhi save rahe

## Phase 4: Playlists

- [ ] `GET /api/playlists`: list all playlists with video counts
- [ ] `POST /api/playlists`: create playlist (name required)
- [ ] `PATCH /api/playlists/:id`: rename playlist
- [ ] `DELETE /api/playlists/:id`: videos move to **Learning**. **Learning** cannot be deleted.
- [ ] `GET /api/playlists/:id`: videos inside a playlist
- [ ] `POST /api/playlists/:id/videos`: add a video to a playlist
- [ ] `DELETE /api/playlists/:id/videos/:videoId`: remove video from playlist
- [ ] Removing from **Learning** deletes the video from the library
- [ ] Removing from another playlist keeps the video in the library
- [ ] `Playlists.jsx`: create, rename, delete, open playlist, remove video
- [ ] Loading, empty and error states
- [ ] Test: playlist CRUD, video in many playlists, delete playlist moves videos to Learning

## Phase 5: Player and progress

- [ ] Player page uses YouTube IFrame Player API
- [ ] Save progress every 5 seconds, on pause, on tab hide, and on close
- [ ] Auto-pause when tab becomes hidden
- [ ] Resume from saved position on return
- [ ] Auto-mark video complete at 95% or more
- [ ] Show progress bar and watched state
- [ ] Clean layout: video with no extra clutter
- [ ] Loading and error states
- [ ] Test: reload resumes at same time, tab switch pauses, 95% marks complete

## Phase 6: Timestamped notes

- [ ] `GET /api/videos/:id/notes`
- [ ] `POST /api/videos/:id/notes`: save time + text
- [ ] `DELETE /api/notes/:id`
- [ ] Note list inside Player page
- [ ] Add note at current video time
- [ ] Tap note seeks player to that time
- [ ] Delete note
- [ ] Test: notes save per user and video, tap seeks, delete works

## Phase 7: PWA

- [ ] Icons in `client/public`: `icon-192.png`, `icon-512.png`, `favicon.svg`
- [ ] Manifest name, short name and description match Sift
- [ ] Service worker caches app shell
- [ ] Install on Android shows browser install prompt
- [ ] Install on iOS from Share > Add to Home Screen
- [ ] Installed app opens fullscreen
- [ ] App shell loads without network

## Phase 8: Final test and deploy

- [ ] Manual test: signup, email login, logout
- [ ] Manual test: add video, playlist CRUD, progress/resume, notes
- [ ] Manual test: same account on two devices shows same data
- [ ] Check error shapes: 400, 401, 403, 404, 429, 500
- [ ] Confirm `.env`, keys and secrets are not in git
- [ ] Deploy on Vercel with env vars
- [ ] Check `GET /api/health` on production domain
- [ ] Run full manual test on production
