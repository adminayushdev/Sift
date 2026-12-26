# Sift

## Summary

Sift is a distraction-free YouTube learning app. Users save YouTube links, organize them into playlists, watch them in a clean player, save progress, and write timestamped notes. It is a mobile-first PWA built with React 19 (Vite, JavaScript, Tailwind CSS v4) in `client/` and Hono on Vercel serverless functions in `server/`. Data lives in MongoDB Atlas (Mongoose) and rate limits use Upstash Redis.

Stages 1-12 are done and the 3 open issues are fixed: auth, Library, Playlists, the Player (progress, resume, watched toggle), timestamped notes, the `/account` page, and the PWA manifest, icons, and service worker (`dist/sw.js`). Stage 13 is open on 4 install/offline items (`P7.4`-`P7.7`) and `M7.2`, which need a real phone or a final browser pass. Server 144/144 and client 140/140 tests pass. Next: finish Stage 13 and do Stage 14 deploy. Open checks are in `report/issue.md`. Follow the stage order in `report/CHECKLIST.md`, the requirements in `docs/PRD.md`, and the mobile UI plan in `report/plan.md`.

The app is mobile-only for now. Phone width (`< 768px`) gets the mobile UI. Tablet and desktop show a "Coming soon" modal (`ComingSoonModal`) and cannot use the app. Do not build desktop or tablet layouts until asked.

## Must-read documents

- `docs/PRD.md` - product requirements, scope, data rules, and non-functional requirements.
- `report/plan.md` - mobile-first UI plan: gate, component tree, design tokens, and screen designs.
- `report/issue.md` - fixed issues and the open checks.
- `report/CHECKLIST.md` - open tasks only (Stage 13 checks and Stage 14 deploy). Stages 0-12 and the code fixes are done. Task IDs stay stable (`P7.4`, `M7.2`, ...).

## Setup commands

- Install all dependencies: `npm run install:all`
- Start the API server (port 3001): `npm run dev:server`
- Start the Vite client (port 5173): `npm run dev:client`
- Build the client: `npm run build`
- Run all tests: `npm test` (server, then client)
- Run server tests: `npm --prefix server test` (Vitest, one run)
- Watch server tests: `npm --prefix server run test:watch`
- Run client tests: `npm --prefix client test` (Vitest + jsdom + Testing Library)
- Watch client tests: `npm --prefix client run test:watch`
- Syntax check the server: `npm --prefix server run check`
- Health check: `curl http://localhost:3001/api/health`

Run the server and client in two separate terminals. Vite proxies `/api` to `http://localhost:3001`.

## Dev environment tips

- Server env vars live in `server/.env`. Copy from `server/.env.example`. Required: `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`. `PORT` defaults to 3001.
- Client env var: `VITE_API_URL` in `client/.env` (defaults to `/api`).
- Never commit `.env` files or secrets. They are gitignored.
- Server uses ES modules (`"type": "module"`) and imports with `.js` extensions.
- Shell is Git Bash on Windows. Use POSIX syntax and forward slashes.
- Server tests use Vitest (`server/test/*.test.js`). Client tests use Vitest with jsdom and Testing Library (`client/src/**/*.test.jsx`). No linter or formatter is installed. Verify with `npm test`, `npm --prefix server run check`, `npm run build`, and browser checks with `agent-browser`.

## Code style

- Single quotes, semicolons, 2-space indentation, trailing commas in multiline calls.
- Named exports for components and helpers. Use `export default` for pages and the Hono app.
- Tailwind v4: a single `@import "tailwindcss";` in `client/src/index.css`. No `tailwind.config` file. Use utility classes directly.
- Icons come from `lucide-react`.
- Client API calls go through `apiFetch` in `client/src/lib/api.js`. It sends cookies with `credentials: 'include'` and throws an `Error` with `code` and `status`.
- Every screen must show loading, empty, and error states.

## Backend conventions

- Routes live in `server/src/routes/` and are mounted in `server/src/app.js` under `/api`.
- Throw `new AppError(status, code, message)` for expected errors. The central handler in `server/src/middleware/error.js` returns `{ "error": { "code", "message" } }`. Never leak stack traces in production.
- Status codes: 400 validation, 401 auth, 403 forbidden, 404 not found, 429 rate limit, 500 server error.
- Read env values with `getEnv(name)` from `server/src/lib/env.js`.
- Connect to MongoDB with `connectDb()` from `server/src/lib/db.js`. It caches the connection for serverless use.
- Auth middleware `requireAuth` in `server/src/middleware/auth.js` reads the `token` httpOnly cookie and sets `c.set('userId', ...)`.
- Rate limits: 100 requests/min for general routes, 10 requests/min for `/api/auth/*`, keyed by client IP.
- Model and data rules from the PRD:
  - Models live in `server/src/models/`: `User.js`, `Video.js`, `Playlist.js`, `Note.js`.
  - `User`: unique, lowercase, trimmed `email`; `passwordHash` is hidden in JSON output.
  - `Video`: `userId`, `youtubeId`, `url`, `title`, `thumbnail`, `watched` (default false), `progress` (seconds, default 0), `duration` (seconds, default 0), timestamps.
  - `Playlist`: `userId`, `name` (trimmed, unique per user), `isDefault` (true for **Learning**), `videos` list of Video ids, timestamps.
  - `Note`: `userId`, `videoId`, `time` (seconds), `text` (trimmed), timestamps.
  - `User`, `Video`, `Playlist`, `Note` collections: `users`, `videos`, `playlists`, `notes`.
  - Every query filters by the current user. A user never sees another user's data.
  - Signup creates the default playlist **Learning**.
  - **Learning** cannot be deleted. Deleting another playlist moves its videos to **Learning**.
  - Removing a video from **Learning** deletes the video from the library. Removing it from another playlist keeps it in the library.
  - Deleting a video also deletes its notes and playlist links.
  - Video title and thumbnail come from YouTube oEmbed. If oEmbed fails, return an error and do not save.
  - Password hashes use bcryptjs (`bcryptjs` package). Login sets a JWT in an httpOnly cookie.

## API endpoints

All routes are under `/api`.

| Method | Route | Status |
| --- | --- | --- |
| GET | `/api/health` | Implemented |
| POST | `/api/auth/signup` | Implemented |
| POST | `/api/auth/login` | Implemented |
| POST | `/api/auth/logout` | Implemented |
| GET | `/api/auth/me` | Implemented |
| GET / POST | `/api/videos` | Implemented |
| GET | `/api/videos/:id` | Implemented |
| PATCH | `/api/videos/:id/watch` | Implemented |
| PATCH | `/api/videos/:id/progress` | Implemented |
| DELETE | `/api/videos/:id` | Implemented |
| GET / POST | `/api/playlists` | Implemented |
| GET / PATCH / DELETE | `/api/playlists/:id` | Implemented |
| POST | `/api/playlists/:id/videos` | Implemented |
| DELETE | `/api/playlists/:id/videos/:videoId` | Implemented |
| GET / POST | `/api/videos/:id/notes` | Implemented |
| DELETE | `/api/notes/:id` | Implemented |

`PATCH /api/videos/:id/progress` takes `{ progress, duration? }` in seconds (0-86400), clamps progress to duration, stores `duration` on the video, and sets `watched: true` when progress is at least 95% of duration. `Video.duration` defaults to 0 and `toVideoJson` includes it. Note routes: `GET /api/videos/:id/notes` returns `{ notes }` for the own video sorted by `time` (then `createdAt`); `POST /api/videos/:id/notes` takes `{ time, text }` (time 0-86400, text trimmed non-blank, max 2000) and returns 201 `{ note }`; `DELETE /api/notes/:id` deletes an own note and returns `{ ok: true }`. Notes for another user's video or note return 404 `NOT_FOUND`. Note JSON is `{ id, videoId, time, text }` via `server/src/lib/noteJson.js`.

Client routes: `/` (Library), `/login`, `/account` (Account), `/playlists`, `/playlists/:id` (PlaylistDetail), `/watch/:videoId` (Player).

## Mobile UI conventions

- Follow `report/plan.md` for the mobile UI. Do its tasks in priority order from `report/CHECKLIST.md`: M1 (P0, gate and shell), then M2-M4 (P1), then M5-M7 (P2).
- Mobile detection uses `window.matchMedia('(max-width: 767px)')` through the `useIsMobile` hook. No user-agent checks.
- Put the gate in `client/src/App.jsx` so all routes are covered. The modal has no close button, blocks scroll and focus, and uses `role="dialog"` and `aria-modal="true"`.
- Use the mobile design tokens from `client/src/index.css` (`@theme`): `bg`, `surface`, `text`, `muted`, `border`, `accent`, `accent-soft`, `danger`, `success`, `rounded-card`, `rounded-control`, `rounded-chip`, `p-page`, `p-section`, `gap-list`, `shadow-card`. No new runtime dependencies (test devDependencies are allowed).
- Mobile layout rules: bottom navigation (hidden on `/login` and `/watch/:videoId`), 44px minimum touch targets, safe-area padding, system font, inline error banners, and loading, empty, and error states on every page.
- Confirm destructive actions (delete video, delete playlist, remove from Learning).
- The plan defaults are breakpoint `< 768px`, landscape phones under 768px stay mobile, and a calm indigo accent. Change them only if the user asks.

## Testing instructions

- Server tests use Vitest. Put test files in `server/test/*.test.js`. Run them with `npm --prefix server test`. Current test files: `health.test.js`, `models.test.js`, `auth.test.js`, `auth-routes.test.js`, `youtube.test.js`, `videos.test.js`, `playlists.test.js`, `notes.test.js`, `error.test.js`, `ratelimit.test.js` (rate limit tests use a local fallback, not live Upstash). Route tests mock the Mongoose models and `connectDb`, so they never write to Atlas; oEmbed fetches are stubbed. Notes route tests live in `server/test/notes.test.js` (10 tests).
- Use Hono's `app.request(path, init)` to test routes without a running server.
- Client tests use Vitest with jsdom and Testing Library. Put test files next to the code as `*.test.jsx` / `*.test.js`. Setup is in `client/src/test/setup.js`. Current test files: `App.test.jsx`, `components/AppHeader.test.jsx`, `components/BottomNav.test.jsx`, `components/ComingSoonModal.test.jsx`, `components/EmptyState.test.jsx`, `components/ErrorBanner.test.jsx`, `components/PageHeader.test.jsx`, `components/ProgressBar.test.jsx`, `components/Sheet.test.jsx`, `components/SkeletonCard.test.jsx`, `components/Spinner.test.jsx`, `components/VideoCard.test.jsx`, `lib/api.test.js`, `lib/auth.test.jsx`, `lib/useIsMobile.test.js`, `pages/Account.test.jsx`, `pages/Library.test.jsx`, `pages/Login.test.jsx`, `pages/PlaylistDetail.test.jsx`, `pages/Playlists.test.jsx`, `pages/Player.test.jsx`. Fetch mocks in component tests use the `mockFetch` helper in `client/src/test/fetch.js`. Player tests fake the YouTube IFrame API with a `window.YT.Player` stub, so they never load YouTube. Note: `server/dev.js` does not watch files; restart `npm run dev:server` after server route changes.
- `window.matchMedia` is faked in `client/src/test/matchMedia.js`. Use `setMobile(true|false)` to change the viewport state live in tests; `resetMatchMedia()` runs before each test.
- Write the test first, watch it fail, then write the code (TDD).
- Test models without a database where possible (`doc.validate()`). Do not write test data to the real Atlas database.
- After client tests pass, check the real UI in the browser with `agent-browser` (start `npm run dev:client`, set the viewport, and check layout, scroll, and tap target sizes).
- Mark a checklist item `[x]` in `report/CHECKLIST.md` only after it is tested.
- For each feature, test the happy path, auth rejection, invalid input, and persistence after reload.
- Mobile UI tests use these viewports: 390x844 and 320x568 for mobile layouts; 768x1024 and 1440x900 for the "Coming soon" modal. Also test live resize between mobile and desktop width.

## Deployment

- One Vercel project serves both apps on the same domain. `vercel.json` rewrites `/api/*` to `api/index.js`, which re-exports `server/api/index.js` (a Web handler: `export default { fetch(request) }`), and all other paths to the client app. `installCommand` runs `npm run install:all` so server and client deps are installed.
- Set the server env vars on Vercel before deploy (task `P0.8`). `CLIENT_URL` is used for same-site cookies.
- Out of scope for MVP: Google login, sharing, social features, offline video, nested folders, email verification, password reset, native apps, notifications, admin panel, import/export.
