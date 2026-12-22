# Sift MVP Checklist

Ordered build plan from `docs/PRD.md` (backend) and `report/plan.md` (mobile UI).
Work top to bottom. Mark a task `[x]` only after it is tested.
Every task has a stable ID (`P1.1`, `M1.1`, ...). Use the ID in commits and notes.

Out of scope for MVP: Google login.

## How to read this file

- **Priority:** P0 = blocks everything, P1 = next, P2 = polish.
- **Order:** Stages 1-14 follow the dependency order: backend route first, then the matching mobile screen.
- **Labels:** `[BE]` = server only, `[FE]` = client only, `[BE+FE]` = both.
- **Status:** `[ ]` = not done, `[x]` = done and tested.
- **Tests:** server tests use Vitest in `server/test/*.test.js`. Client tests use Vitest in `client/src/**/*.test.jsx`. Run all with `npm test`. Real viewport and visual checks use the browser (`agent-browser`).

## Current Status (2026-12-21)

- Phase 0 local items are verified (2026-12-17): `server/.env` has all required keys and values (`MONGODB_URI` uses DB `sift`, `JWT_SECRET` is 64 chars, `CLIENT_URL=http://localhost:5173`, `PORT=3001`), MongoDB connect succeeds, Upstash Redis `ping` returns `PONG`, client at `http://localhost:5173` returns 200, and `GET /api/health` returns 200 `{"status":"ok"}`. Vercel env vars are still pending deploy.
- **Stage 1 (Backend foundation) is done and tested (2026-12-17).** Models `User`, `Video`, `Playlist`, `Note` are in `server/src/models/`. `requireAuth` now rejects a token with no `userId`. Server Vitest suite: 39 tests pass. `npm --prefix server run check` passes. Live checks: `/api/health` 200, 11th `/api/auth/*` request in a minute returns 429 `RATE_LIMITED`, `connectDb()` pings Atlas `sift` DB.
- **Stage 2 (Mobile gate and shell, M1) is done and tested (2026-12-17).** `useIsMobile`, `ComingSoonModal`, `AppHeader`, `BottomNav`, `@theme` tokens, and the gate in `App.jsx` are in place. Client Vitest suite: 18 tests pass. `npm run build` passes. Browser checks with `agent-browser`: 390x844 shows the app with 54px nav targets and no horizontal scroll; 768x1024 and 1440x900 show the modal, lock body scroll, keep focus inside the dialog, and hide the app (`inert`, `aria-hidden`); live resize switches both ways.
- **Stage 3 (Auth API) is done and tested (2026-12-21).** `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me` are live in `server/src/routes/auth.js`. Server Vitest suite: 56 tests pass (17 new in `server/test/auth-routes.test.js`, DB models mocked). `npm --prefix server run check` passes. Live curl checks pass: signup 201 (httpOnly token cookie, Learning playlist created), duplicate email 400 `EMAIL_TAKEN`, login 200, wrong password 401, me 200 with cookie and 401 without, logout 200 (cookie cleared), bad JSON 400 `INVALID_JSON`. The test user was deleted from Atlas after the check.
- **Auth UI is done and tested (2026-12-21): M2.2, M3.1, M3.2, M3.3.** `AuthContext` (`client/src/lib/auth.jsx`), Login/Signup page with tabs, field errors, server error banner, loading state, and redirect; protected routes; header shows user initial and a logout button. Client Vitest suite: 34 tests pass. `npm run build` passes. Headed browser (agent-browser, 390x844 and 320x568): logged-out `/` goes to `/login`; empty and short-password errors show inline; signup lands on Library; reload keeps the session; Account page shows email and logout; wrong password shows the banner; login lands on Library; no horizontal scroll; all visible buttons/links are at least 44px tall; no console errors. Test user was removed from Atlas.
- **Stage 4 (Library API) is done and tested (2026-12-21).** `GET /api/videos`, `POST /api/videos`, `PATCH /api/videos/:id/watch`, and `DELETE /api/videos/:id` are live in `server/src/routes/videos.js`; URL parsing and oEmbed live in `server/src/lib/youtube.js`. All queries filter by the current user (P2.6 applied here). Server Vitest suite: 93 tests pass (22 in `youtube.test.js`, 15 in `videos.test.js`, DB models and oEmbed mocked). `npm --prefix server run check` passes. Live curl checks pass: add valid link 201 with real oEmbed title/thumbnail and Learning playlist id; invalid link 400 `INVALID_YOUTUBE_URL`; unavailable video 400 `VIDEO_UNAVAILABLE`; list 200; watch toggle persists in list; no auth 401; delete 200 and list empty. Test users and their data were deleted from Atlas. Re-verified (2026-12-21): server 93 tests pass, client 34 tests pass, `npm --prefix server run check` passes, `npm run build` passes.
- **Stage 5 (Mobile page skeletons) is done and tested (2026-12-22): M2.1, M2.2, M2.3-M2.9.** Shared components `PageHeader`, `EmptyState`, `ErrorBanner`, `Spinner`, `SkeletonCard`, `Sheet`, `ProgressBar`, and `VideoCard` are in `client/src/components/`. Mobile layouts with local sample data (`client/src/lib/sampleData.js`, no API calls) are in `Library.jsx`, `Playlists.jsx`, `PlaylistDetail.jsx` (route `/playlists/:id`), and `Player.jsx`. Client Vitest suite: 86 tests pass (19 files). `npm run build` passes. Browser checks with `agent-browser` at 390x844 and 320x568: no horizontal scroll, touch targets at least 44px, no clipped text, bottom nav on Library and Playlists and hidden on Player, add video/New playlist/Rename/Delete/Remove sheets open and close (button, backdrop, Escape), search shows the no-results state, Learning detail shows the warning text and no delete action. Test user was removed from Atlas. Re-verified step by step (2026-12-22): every server test file passes on its own (`auth` 8, `auth-routes` 17, `error` 4, `health` 1, `models` 24, `ratelimit` 2, `videos` 15, `youtube` 22 = 93 tests); every client test file passes on its own (19 files = 86 tests: `App` 5, `AppHeader` 3, `BottomNav` 5, `ComingSoonModal` 4, `EmptyState` 1, `ErrorBanner` 2, `PageHeader` 2, `ProgressBar` 2, `Sheet` 4, `SkeletonCard` 1, `Spinner` 2, `VideoCard` 7, `auth` 6, `useIsMobile` 4, `Library` 8, `Login` 8, `Player` 9, `PlaylistDetail` 7, `Playlists` 6); full `npm test` exit 0 (server 93/93, client 86/86); `npm --prefix server run check` exit 0; `npm run build` exit 0.
- No playlist or note routes exist yet. Client pages use local sample data until Stage 6+ wiring.
- `docs/tasks/PHASE_1_TASKS.md` was removed from this repo; the task list now lives in this file.
- Next task: **M3.4** (Stage 6, P1): wire the Library list to `GET /api/videos`, then M3.5-M3.8.

## Stage 0: Keys and env [DONE]

- [x] P0.1 Create MongoDB Atlas free cluster and database user
- [x] P0.2 Allow network access and copy `MONGODB_URI` (DB name `sift`)
- [x] P0.3 Create Upstash Redis database and copy URL + token
- [x] P0.4 Generate `JWT_SECRET`
- [x] P0.5 Create `server/.env` from `server/.env.example` and fill all values
- [x] P0.6 Start server and check `GET /api/health`
- [x] P0.7 Validate env vars on server start (`assertEnv`)
- [ ] P0.8 Add Vercel env vars before deploy (done in Stage 14)

## Stage 1: Backend foundation (PRD Phase 1) [BE]

Goal: models, auth guard, error shape and rate limit ready for all routes.

- [x] P1.1 Models in `server/src/models/`: `User` (`users`), `Video` (`videos`), `Playlist` (`playlists`), `Note` (`notes`)
- [x] P1.2 `User`: email unique, lowercase, trimmed; password hash field; timestamps; `passwordHash` hidden in JSON
- [x] P1.3 `Video`: belongs to one user (`userId`), YouTube id and url, title, thumbnail, watched flag, saved progress in seconds, timestamps
- [x] P1.4 `Playlist`: belongs to one user, name required + trimmed, default flag for **Learning**, unique per user + name, `videos` list; timestamps
- [x] P1.5 `Note`: belongs to one user and one video (`videoId`), time in seconds, text required + trimmed, timestamps
- [x] P1.6 `requireAuth`: read `token` httpOnly cookie, verify JWT, set `c.set('userId', ...)`; missing, bad, expired, or `sub`-less token returns 401 `UNAUTHORIZED`
- [x] P1.7 Apply rate limit: 100/min general routes, 10/min `/api/auth/*`; live curl shows 429 `RATE_LIMITED` on the 11th request
- [x] P1.8 Apply central error handler and 404 handler; tests cover AppError shape, 404 shape, and hidden message in production
- [x] P1.9 Call `connectDb()` before DB work in every route that touches MongoDB (`await connectDb()` is called in `routes/auth.js` and `routes/videos.js` before each DB call). `connectDb()` itself verified against Atlas `sift` DB.
- [x] P1.10 Verify: `npm --prefix server test` passes (39 tests); `npm --prefix server run check` passes; curl `/api/health` returns 200; bad auth returns 401; too many requests returns 429
- [x] P1.11 Update `AGENTS.md` API table if any route path changes (no route path changed in Stage 1)

## Stage 2: Mobile gate and shell (M1, P0) [FE]

Goal: phone users see the app; tablet/desktop users see the modal. Can run in parallel with Stage 1.

- [x] M1.1 `useIsMobile` hook in `client/src/lib/useIsMobile.js`: `matchMedia('(max-width: 767px)')`, updates live on resize and rotation
- [x] M1.2 `ComingSoonModal`: centered card, app icon, "Sift is built for mobile. The desktop version is coming soon." message, no close button
- [x] M1.3 Modal accessibility: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, focus stays inside, page scroll blocked
- [x] M1.4 Gate in `App.jsx`: desktop/tablet shows modal and hides the app from screen readers (`inert` + `aria-hidden`); mobile shows the app
- [x] M1.5 Design tokens in `client/src/index.css` (`@theme` colors, radius, spacing, shadow) and base mobile styles (system font, focus ring, reduced motion); visual CSS check in browser
- [x] M1.6 `BottomNav`: 3 tabs (Library, Playlists, Account), 44px targets (54px live), safe-area bottom padding, active state; hidden on `/login` and `/watch/:videoId`
- [x] M1.7 `AppHeader`: small brand row, account placeholder circle link
- [x] M1.8 Verify: 390x844 shows app; 768x1024 and 1440x900 show modal; live resize switches both ways; scroll locked behind modal; no horizontal scroll

## Stage 3: Auth API (PRD Phase 2 backend) [BE]

Needs Stage 1.

- [x] P2.1 `POST /api/auth/signup`: validate email + password (zod), hash with bcrypt, create user, create default playlist **Learning**
- [x] P2.2 Signup sets httpOnly JWT cookie (sameSite lax, secure in production, maxAge)
- [x] P2.3 `POST /api/auth/login`: check email + password, reject wrong password with 401, set cookie
- [x] P2.4 `POST /api/auth/logout`: clear cookie
- [x] P2.5 `GET /api/auth/me`: return current user with `requireAuth`; 401 when logged out
- [x] P2.6 Every user data query filters by current user; helper or query pattern applied everywhere (applied in auth and video routes; tests cover cross-user 404 and list filtering)
- [x] P2.7 Verify with curl: signup, duplicate email 400, login, wrong password 401, me, logout, bad JSON 400

## Stage 4: Library API (PRD Phase 3 backend) [BE]

Needs Stage 3.

- [x] P3.1 Parse YouTube link: accept `watch?v=`, `youtu.be/`, `shorts/`, `embed/`; reject non-YouTube or bad links with 400
- [x] P3.2 `POST /api/videos`: fetch title + thumbnail from YouTube oEmbed; if oEmbed fails, return clear error and do not save
- [x] P3.3 Optional `playlistId` on add; if empty, add to **Learning**
- [x] P3.4 `GET /api/videos`: flat list for current user, newest first, with playlist links if needed by UI
- [x] P3.5 `PATCH /api/videos/:id/watch`: toggle watched / unwatched; only own videos; 404 otherwise
- [x] P3.6 `DELETE /api/videos/:id`: delete video, its notes, and its links in all playlists
- [x] P3.7 Verify with curl: valid link saved with correct title/thumbnail, bad link rejected, search data returns, delete cleans notes and links, toggle persists after reload

## Stage 5: Mobile page skeletons (M2, P1) [FE]

Needs Stage 2. No API calls in this stage. Use local static data only.

- [x] M2.1 Shared components: `PageHeader`, `EmptyState`, `ErrorBanner`, `Spinner`, `SkeletonCard`, `Sheet`, `ProgressBar`
- [x] M2.2 Login layout: brand mark, Log in / Sign up tabs, email and password fields, submit loading state, inline errors, switch link
- [x] M2.3 Library layout: sticky title + search + Add video button, add video bottom sheet shell with playlist picker
- [x] M2.4 `VideoCard`: 16:9 thumbnail, 2-line title, playlist chips, watched toggle and style, overflow menu with Delete confirm
- [x] M2.5 Library states: 3 skeleton cards, empty state, no search results, error banner with Retry
- [x] M2.6 Playlists list layout: name, video count, chevron, Learning lock badge, New playlist sheet
- [x] M2.7 Playlist detail page `/playlists/:id`: back bar, name, rename/delete actions, video list with remove action, Learning warning text
- [x] M2.8 Player layout: back bar with title, 16:9 player placeholder, progress bar, watched toggle, notes section with empty state and note composer
- [x] M2.9 Verify at 390x844 and 320x568: bottom nav, sheets open and close, touch targets 44px, no clipped text, no horizontal scroll

## Stage 6: Connect auth and Library UI (PRD Phase 2+3 frontend / M3, P1) [FE]

Needs Stage 3, Stage 4 and Stage 5.

- [x] M3.1 `AuthContext` (`client/src/lib/auth.jsx`): user, loading, login, signup, logout, refresh; calls `/api/auth/me` on load
- [x] M3.2 Login page wired to signup and login API: loading, field errors, server error banner, redirect to `/` on success, return to previous page
- [x] M3.3 Protected routes: logged-out users go to `/login`; header shows user initial and logout action
- [ ] M3.4 Library list wired to `GET /api/videos` with loading, empty, and error states
- [ ] M3.5 Add video sheet wired to `POST /api/videos` and playlist picker (default Learning); show oEmbed error inline and keep sheet open
- [ ] M3.6 Live title search, watched toggle (`PATCH /api/videos/:id/watch`), delete with confirm (`DELETE /api/videos/:id`)
- [ ] M3.7 Verify: signup, login, wrong password rejected, logout, add valid link, add bad link, search, delete, toggle persists after reload
- [ ] M3.8 Check off matching Phase 2 and Phase 3 items in this file

## Stage 7: Playlists API (PRD Phase 4 backend) [BE]

Needs Stage 3 and Stage 4.

- [ ] P4.1 `GET /api/playlists`: list playlists for current user with video counts
- [ ] P4.2 `POST /api/playlists`: create playlist, name required and trimmed, 400 on empty
- [ ] P4.3 `PATCH /api/playlists/:id`: rename playlist; allow Learning rename, reject blank name
- [ ] P4.4 `DELETE /api/playlists/:id`: move its videos to **Learning**; **Learning** cannot be deleted (400/403)
- [ ] P4.5 `GET /api/playlists/:id`: videos inside a playlist; only own playlist
- [ ] P4.6 `POST /api/playlists/:id/videos`: add a video to a playlist; one video can be in many playlists
- [ ] P4.7 `DELETE /api/playlists/:id/videos/:videoId`: removing from **Learning** deletes the video from the library and its notes; removing from another playlist keeps the video
- [ ] P4.8 Verify with curl: playlist CRUD, video in many playlists, delete playlist moves videos to Learning, remove from Learning deletes video, another user's playlist returns 404/403

## Stage 8: Playlists UI (M4, P1) [FE]

Needs Stage 7.

- [ ] M4.1 Playlists list wired to `GET /api/playlists` with video counts
- [ ] M4.2 Create and rename playlists through bottom sheet (`POST` / `PATCH /api/playlists`), name required and trimmed
- [ ] M4.3 Delete playlist with confirm; Learning cannot be deleted; message says videos move to Learning
- [ ] M4.4 Playlist detail wired to `GET /api/playlists/:id`, add and remove videos, Learning remove warning says video is deleted from library
- [ ] M4.5 Loading, empty, and error states for list and detail
- [ ] M4.6 Verify: playlist CRUD, video in many playlists, delete moves videos to Learning, remove from Learning deletes video
- [ ] M4.7 Check off matching Phase 4 items in this file

## Stage 9: Player progress API (PRD Phase 5 backend) [BE]

Needs Stage 4. The progress save route is not in the `AGENTS.md` API table yet, so add it there when built.

- [ ] P5.1 Add progress save route (for example `PATCH /api/videos/:id/progress` with seconds): validate range, save per user, only own videos
- [ ] P5.2 Auto-mark watched at 95% or more (same rule as `PATCH /api/videos/:id/watch`)
- [ ] P5.3 `GET /api/videos/:id` or include progress in `GET /api/videos` so the player can resume
- [ ] P5.4 Verify with curl: save progress, resume value returns, 95% marks video watched, another user's video returns 404

## Stage 10: Player UI (PRD Phase 5 frontend / M5, P2) [FE]

Needs Stage 9 and Stage 5.

- [ ] M5.1 Player uses YouTube IFrame Player API for `/watch/:videoId` with loading and error states
- [ ] M5.2 Save progress every 5 seconds, on pause, tab hide, and close; resume from saved position
- [ ] M5.3 Auto-pause when tab is hidden; auto-mark complete at 95%; progress bar and watched toggle wired
- [ ] M5.4 Player top bar: back button to Library or playlist, single-line title
- [ ] M5.5 Verify: reload resumes at same time, tab switch pauses, 95% marks complete
- [ ] M5.6 Check off matching Phase 5 items in this file

## Stage 11: Notes API (PRD Phase 6 backend) [BE]

Needs Stage 4.

- [ ] P6.1 `GET /api/videos/:id/notes`: notes for current user and video, sorted by time or newest
- [ ] P6.2 `POST /api/videos/:id/notes`: validate time + text, text required and trimmed, save per user and video
- [ ] P6.3 `DELETE /api/notes/:id`: delete own note only
- [ ] P6.4 Verify with curl: notes save per user and video, another user's note cannot be deleted, empty text returns 400

## Stage 12: Notes UI (M6, P2) [FE]

Needs Stage 11 and Stage 10.

- [ ] M6.1 Notes list wired to `GET /api/videos/:id/notes` with loading, empty, and error states
- [ ] M6.2 Add note composer: current timestamp prefilled, text field, saves with `POST /api/videos/:id/notes`
- [ ] M6.3 Tap timestamp chip seeks player to that time; delete note with `DELETE /api/notes/:id`
- [ ] M6.4 Verify: notes per user and video, seek, delete
- [ ] M6.5 Check off matching Phase 6 items in this file

## Stage 13: PWA and final mobile polish (PRD Phase 7 / M7, P2) [FE]

- [ ] P7.1 Icons in `client/public`: `icon-192.png`, `icon-512.png`, `favicon.svg`
- [ ] P7.2 Manifest name, short name and description match Sift
- [ ] P7.3 Service worker caches app shell
- [ ] P7.4 Install on Android shows browser install prompt
- [ ] P7.5 Install on iOS from Share > Add to Home Screen
- [ ] P7.6 Installed app opens fullscreen
- [ ] P7.7 App shell loads without network
- [ ] M7.1 Theme color matches mobile header
- [ ] M7.2 Final mobile check at 390x844 and 320x568; modal check at 768x1024 and 1440x900
- [ ] M7.3 Update `report/CHECKLIST.md` and `report/plan.md` with test results and any decision changes

## Stage 14: Final test and deploy (PRD Phase 8) [BE+FE]

- [ ] P8.1 Manual test: signup, email login, logout
- [ ] P8.2 Manual test: add video, playlist CRUD, progress/resume, notes
- [ ] P8.3 Manual test: same account on two devices shows same data
- [ ] P8.4 Check error shapes: 400, 401, 403, 404, 429, 500
- [ ] P8.5 Confirm `.env`, keys and secrets are not in git
- [ ] P8.6 P0.8: Add Vercel env vars before deploy
- [ ] P8.7 Deploy on Vercel
- [ ] P8.8 Check `GET /api/health` on production domain
- [ ] P8.9 Run full manual test on production

## Reference: mobile priority order

- **P0:** Stage 2 (M1) - mobile gate and shell. This blocks all other UI work.
- **P1:** Stage 5 (M2), Stage 6 (M3), Stage 8 (M4)
- **P2:** Stage 10 (M5), Stage 12 (M6), Stage 13 (M7, PWA)
- Defaults from `report/plan.md` until changed: mobile is width `< 768px`, landscape phones under 768px stay mobile, accent color is calm indigo.
