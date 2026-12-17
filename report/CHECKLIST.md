# Sift MVP Checklist

Phase-wise build plan from `docs/PRD.md`. Mark each item `[x]` when done and tested.

Out of scope for MVP: Google login.

## Current Status (2026-12-17)

- Phase 0 local items are verified (2026-12-17): `server/.env` has all required keys and values (`MONGODB_URI` uses DB `sift`, `JWT_SECRET` is 64 chars, `CLIENT_URL=http://localhost:5173`, `PORT=3001`), MongoDB connect succeeds, Upstash Redis `ping` returns `PONG`, client at `http://localhost:5173` returns 200, and `GET /api/health` returns 200 `{"status":"ok"}`. Vercel env vars are still pending deploy: no `.vercel` project or Vercel CLI is set up locally, so that item cannot be checked yet.
- Google login is removed from MVP docs, env and setup steps.
- Phase 1 is split into small tasks in `docs/tasks/PHASE_1_TASKS.md`. Scaffold has `error.js`, `ratelimit.js`, `auth.js` stubs; models and auth middleware update are still pending.
- Mobile UI plan is in `report/plan.md`, split into phases M1-M7 below. Frontend-only phases (M1, M2) can start now, in parallel with backend Phase 1. Phases M3+ need the matching backend phase first.
- Next: finish Phase 1 (T1-T10). Start M1 (mobile gate and shell) and M2 (mobile page skeletons) after that or in parallel.

## Mobile UI priority order

- **P0:** M1 - mobile gate and shell. This blocks all other UI work.
- **P1:** M2 - mobile page skeletons; M3 - auth; M4 - playlists.
- **P2:** M5 - player; M6 - notes; M7 - PWA polish and final test.
- Defaults from `report/plan.md` until changed: mobile is width `< 768px`, landscape phones under 768px stay mobile, accent color is calm indigo.

## Phase M1: Mobile gate and shell (P0)

Plan: `report/plan.md` sections 3.1-3.3 and 4.1-4.2

- [ ] M1.1 `useIsMobile` hook: `matchMedia('(max-width: 767px)')`, updates live on resize and rotation
- [ ] M1.2 `ComingSoonModal`: centered card, app icon, "Sift is built for mobile. The desktop version is coming soon." message, no close button
- [ ] M1.3 Modal accessibility: `role="dialog"`, `aria-modal`, `aria-labelledby`, focus stays inside, page scroll blocked
- [ ] M1.4 Gate in `App.jsx`: desktop/tablet shows modal and hides the app from screen readers; mobile shows the app
- [ ] M1.5 Design tokens in `client/src/index.css` (`@theme` colors, radius, spacing, shadow) and base mobile styles
- [ ] M1.6 `BottomNav`: 3 tabs (Library, Playlists, Account), 44px targets, safe-area bottom padding, active state; hidden on `/login` and `/watch/:videoId`
- [ ] M1.7 `AppHeader`: small brand row, user initial circle or logout button placeholder
- [ ] M1.8 Verify: 390x844 shows app; 768x1024 and 1440x900 show modal; live resize switches both ways; no scroll behind modal

## Phase M2: Mobile page skeletons (P1)

No API calls in this phase. Local static data only.

- [ ] M2.1 Shared components: `PageHeader`, `EmptyState`, `ErrorBanner`, `Spinner`, `SkeletonCard`, `Sheet`, `ProgressBar`
- [ ] M2.2 Login layout: brand mark, Log in / Sign up tabs, email and password fields, submit loading state, inline errors, switch link
- [ ] M2.3 Library layout: sticky title + search + Add video button, add video bottom sheet shell with playlist picker
- [ ] M2.4 `VideoCard`: 16:9 thumbnail, 2-line title, playlist chips, watched toggle and style, overflow menu with Delete confirm
- [ ] M2.5 Library states: 3 skeleton cards, empty state, no search results, error banner with Retry
- [ ] M2.6 Playlists list layout: name, video count, chevron, Learning lock badge, New playlist sheet
- [ ] M2.7 Playlist detail page `/playlists/:id`: back bar, name, rename/delete actions, video list with remove action, Learning warning text
- [ ] M2.8 Player layout: back bar with title, 16:9 player placeholder, progress bar, watched toggle, notes section with empty state and note composer
- [ ] M2.9 Verify at 390x844 and 320x568: bottom nav, sheets open and close, touch targets 44px, no clipped text, no horizontal scroll

## Phase M3: Connect auth and Library (P1)

Needs backend Phase 2 and Phase 3 done first.

- [ ] M3.1 `AuthContext` (`client/src/lib/auth.jsx`): user, loading, login, signup, logout, refresh; calls `/api/auth/me` on load
- [ ] M3.2 Login page wired to signup and login API: loading, field errors, server error banner, redirect to `/` on success, return to previous page
- [ ] M3.3 Protected routes: logged-out users go to `/login`; header shows user initial and logout action
- [ ] M3.4 Library list wired to `GET /api/videos` with loading, empty, and error states
- [ ] M3.5 Add video sheet wired to `POST /api/videos` and playlist picker (default Learning); show oEmbed error inline and keep sheet open
- [ ] M3.6 Live title search, watched toggle (`PATCH /api/videos/:id/watch`), delete with confirm (`DELETE /api/videos/:id`)
- [ ] M3.7 Test on mobile viewport and check off matching Phase 2 and Phase 3 items

## Phase M4: Playlists (P1)

Needs backend Phase 4 done first.

- [ ] M4.1 Playlists list wired to `GET /api/playlists` with video counts
- [ ] M4.2 Create and rename playlists through bottom sheet (`POST` / `PATCH /api/playlists`), name required and trimmed
- [ ] M4.3 Delete playlist with confirm; Learning cannot be deleted; message says videos move to Learning
- [ ] M4.4 Playlist detail wired to `GET /api/playlists/:id`, add and remove videos, Learning remove warning says video is deleted from library
- [ ] M4.5 Loading, empty, and error states for list and detail
- [ ] M4.6 Test playlist CRUD, video in many playlists, delete moves videos to Learning, and check off matching Phase 4 items

## Phase M5: Player and progress (P2)

Needs backend Phase 5 done first.

- [ ] M5.1 Player uses YouTube IFrame Player API for `/watch/:videoId` with loading and error states
- [ ] M5.2 Save progress every 5 seconds, on pause, tab hide, and close; resume from saved position
- [ ] M5.3 Auto-pause when tab is hidden; auto-mark complete at 95%; progress bar and watched toggle wired
- [ ] M5.4 Player top bar: back button to Library or playlist, single-line title
- [ ] M5.5 Test: reload resumes at same time, tab switch pauses, 95% marks complete, and check off matching Phase 5 items

## Phase M6: Notes (P2)

Needs backend Phase 6 done first.

- [ ] M6.1 Notes list wired to `GET /api/videos/:id/notes` with loading, empty, and error states
- [ ] M6.2 Add note composer: current timestamp prefilled, text field, saves with `POST /api/videos/:id/notes`
- [ ] M6.3 Tap timestamp chip seeks player to that time; delete note with `DELETE /api/notes/:id`
- [ ] M6.4 Test notes per user and video, seek, delete, and check off matching Phase 6 items

## Phase M7: PWA polish and final mobile test (P2)

- [ ] M7.1 Theme color matches mobile header; manifest, icons, install prompt, fullscreen, offline app shell checked on phone
- [ ] M7.2 Final mobile check at 390x844 and 320x568; modal check at 768x1024 and 1440x900
- [ ] M7.3 Update `report/CHECKLIST.md` and `report/plan.md` with test results and any decision changes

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
