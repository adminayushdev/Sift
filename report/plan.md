# Sift Mobile-First UI Plan

Status: In progress (2026-12-23: backend Stages 1-4, 7, 9, and 11, M1 shell, auth UI M2.2/M3.1-M3.3, Stage 5 page skeletons M2.1/M2.3-M2.9, Stage 6 Library wiring M3.4-M3.8, Stage 8 Playlists UI M4.1-M4.7, Stage 10 Player UI M5.1-M5.6, and Stage 12 Notes UI M6.1-M6.5 are done; Stages 11-12 verified; server 142/142 and client 125/125 tests pass; next is Stage 13 PWA and final mobile polish)
Date: 2026-12-17
Scope: Frontend only (`client/`). Backend routes and data model follow `docs/PRD.md`.

## 1. Goal

- Sift is used on phones only for now.
- On non-mobile screens, the app shows a "Coming soon" modal and blocks the app.
- On mobile screens, the app gets a complete mobile UI/UX design: bottom navigation, touch-friendly layout, clean player, and clear loading, empty, and error states.
- Desktop and tablet layouts are deferred. The modal is the only desktop UI in this phase.

## 2. Decisions

| Topic | Decision | Reason |
| --- | --- | --- |
| Mobile rule | Phone width: viewport width `< 768px` | Matches Tailwind `md` breakpoint. Simple and easy to test. |
| Detection | `window.matchMedia('(max-width: 767px)')` with a React hook | Updates live on resize and rotation. No user-agent sniffing. |
| Tablet and desktop | Show `ComingSoonModal` over the app | One gate for all non-mobile screens. |
| PWA standalone on desktop | Same gate applies | The rule is width-based, not browser-based. |
| Landscape phone | Treated as mobile if width `< 768px` | Layout stays usable. |
| Backend | No change | The gate and mobile UI are client-only. |
| State and data | Same API and pages as `docs/PRD.md` | Mobile design does not change data rules. |
| Auth screens | Mobile design, not gated away by route | Login is a normal mobile page. |

## 3. Architecture

### 3.1 Component tree

```
main.jsx
└─ BrowserRouter
   └─ App
      ├─ useIsMobile()            // matchMedia hook, re-renders on change
      ├─ !isMobile → ComingSoonModal (full-screen overlay)
      └─ isMobile  → MobileShell
         ├─ AppHeader             // small brand row, current user or logout
         ├─ <Routes>
         │  ├─ /            → Library
         │  ├─ /login       → Login
         │  ├─ /playlists   → Playlists
         │  ├─ /playlists/:id → PlaylistDetail
         │  └─ /watch/:videoId → Player
         └─ BottomNav             // hidden on /watch/:videoId and /login
```

- The gate sits in `App.jsx`, so every route is covered.
- `ComingSoonModal` renders on top of the app when `!isMobile`. It uses `role="dialog"`, `aria-modal="true"`, and `aria-labelledby`. It has no close button because there is nothing usable behind it on desktop.
- Page scroll and keyboard focus are blocked while the modal is open. On mobile the modal is not rendered at all.
- The modal shows a short message: "Sift is built for mobile. The desktop version is coming soon." It also shows an app icon and a hint to open Sift on a phone. Content is centered in a card.
- Use CSS classes to hide the app from screen readers on desktop (`aria-hidden` on the shell) so the modal is the only active content.
- If the window is resized to mobile width, the modal disappears and the app appears. No reload needed.

### 3.2 File layout

```
client/src/
├─ App.jsx                      // gate + router shell
├─ index.css                    // Tailwind v4 import + @theme tokens + base styles
├─ lib/
│  ├─ api.js                    // existing fetch helper
│  ├─ auth.jsx                  // AuthContext: user, loading, login, signup, logout, refresh
│  ├─ useIsMobile.js            // matchMedia hook
│  └─ youtubePlayer.js          // loads the YouTube IFrame API script once
├─ components/
│  ├─ ComingSoonModal.jsx       // non-mobile overlay
│  ├─ BottomNav.jsx             // mobile tab bar with safe-area padding
│  ├─ AppHeader.jsx             // brand + logout / user
│  ├─ PageHeader.jsx            // title + action row
│  ├─ VideoCard.jsx             // thumbnail, title, watched toggle, menu
│  ├─ EmptyState.jsx            // icon + message + primary action
│  ├─ ErrorBanner.jsx           // inline error with retry
│  ├─ Spinner.jsx               // loading indicator
│  ├─ SkeletonCard.jsx          // list loading placeholder
│  ├─ Sheet.jsx                 // bottom sheet (add video, playlist picker)
│  └─ ProgressBar.jsx           // watch progress bar
└─ pages/
   ├─ Login.jsx
   ├─ Library.jsx
   ├─ Playlists.jsx
   ├─ PlaylistDetail.jsx
   └─ Player.jsx
```

- Built in M1: `App.jsx`, `index.css`, `lib/useIsMobile.js`, `components/ComingSoonModal.jsx`, `components/AppHeader.jsx`, `components/BottomNav.jsx`.
- Built in M3.1-M3.3: `lib/auth.jsx`, `pages/Login.jsx`, protected routes in `App.jsx`, account/logout in `components/AppHeader.jsx`.
- Built in Stage 5 (M2.1, M2.3-M2.9): shared components `PageHeader`, `EmptyState`, `ErrorBanner`, `Spinner`, `SkeletonCard`, `Sheet`, `ProgressBar`, `VideoCard`; mobile layouts for `Library`, `Playlists`, `PlaylistDetail` (`/playlists/:id`), and `Player` with local sample data in `lib/sampleData.js`.
- Built in Stage 6 (M3.4-M3.8): `Library.jsx` wired to `/api/videos` (list, add, watch toggle, delete) through `lib/api.js`.
- Built in Stage 8 (M4.1-M4.7): `Playlists.jsx` and `PlaylistDetail.jsx` wired to `/api/playlists` (list, create, rename, delete, add/remove videos); `Library.jsx` playlist picker lists the user playlists from `/api/playlists`. `sampleData.js` removed.
- Built in Stage 10 (M5.1-M5.6): `Player.jsx` wired to `/api/videos/:id`, YouTube IFrame player through `lib/youtubePlayer.js`, progress save/resume, auto-pause, 95% complete, watched toggle, and player links in `VideoCard`.
- Built in Stage 12 (M6.1-M6.5): `Player.jsx` notes wired to `GET/POST /api/videos/:id/notes` and `DELETE /api/notes/:id` (loading, empty, and error states with Retry, composer with prefilled current timestamp, timestamp tap seeks the player, delete with error banner on failure).
- Keep components small and local. Add a component only when two pages use it or the page gets hard to read.
- No new runtime dependencies. Use React, React Router, Tailwind CSS v4, and `lucide-react`, as the PRD states. Test-only devDependencies (Vitest, jsdom, Testing Library) are allowed for client tests.

### 3.3 Navigation model

- Bottom tab bar with 3 tabs: Library, Playlists, Account. Each tab has an icon and a short label. Active tab uses the dark accent color. Each target is at least 44x44px.
- Account tab opens `/login` for logged-out users and shows a logout action for logged-in users. No separate profile page in MVP.
- Bottom nav is hidden on `/watch/:videoId` (distraction-free player) and on `/login` (focused form). Those pages use a top back button instead.
- On `/playlists/:id` (playlist detail), the Playlists tab stays active.
- Keep browser back working normally. Do not trap history.

### 3.4 Auth state

- Add a small `AuthContext` in `client/src/lib/auth.jsx` when Phase 2 starts:
  - `user`, `loading`, `login()`, `signup()`, `logout()`, `refresh()`.
  - Calls `GET /api/auth/me` once on load to restore the session.
- Logged-out users on `/`, `/playlists`, `/playlists/:id` go to `/login` with a short message.
- The header shows the user's email initial in a circle and a logout icon button.
- Built in Stage 3 / M3.1-M3.3 (`client/src/lib/auth.jsx`, `Login.jsx`, `App.jsx`, `AppHeader.jsx`).

## 4. Mobile UI/UX Design

### 4.1 Design direction

- Clean, calm, distraction-free, mobile-first. Content first, no decoration around the player.
- Look: white cards on a very light slate background, dark slate text, one strong accent color, soft rounded corners (12-16px), thin borders instead of heavy shadows.
- Dark accents are used for primary actions. Use a single indigo or teal accent for active, progress, and focus states. Pick one and keep it in Tailwind theme tokens.
- Typography: system font stack (no web font request). Title 20-24px semibold, section labels 12px uppercase tracking-wide, body 15-16px, helper text 13px.
- Touch rules: all tappable targets at least 44px high; 12-16px gap between adjacent actions; no hover-only controls.
- Safe areas: use `env(safe-area-inset-bottom)` on the bottom nav and `env(safe-area-inset-top)` on headers. `viewport-fit=cover` is already in `index.html`.
- Motion: short 150-200ms transitions for sheets and tabs. Respect `prefers-reduced-motion`.
- Accessibility: labels on all inputs, `aria-label` on icon buttons, visible focus rings, color contrast at WCAG AA, status messages announced with `role="status"` or `role="alert"`.

### 4.2 Design tokens (Tailwind v4 `@theme`)

Define tokens in `client/src/index.css` instead of scattering hex values:

- Colors: `--color-bg`, `--color-surface`, `--color-text`, `--color-muted`, `--color-border`, `--color-accent`, `--color-accent-soft`, `--color-danger`, `--color-success`.
- Radius: card `16px`, input/button `12px`, chip `9999px`.
- Spacing: page padding `16px`, section gap `20px`, list gap `12px`.
- Shadows: one soft card shadow token.
- Keep using Tailwind utilities for layout. Use tokens only for repeated brand values.

### 4.3 Screen designs

#### Login / Signup (`/login`)
- Centered brand mark and short tagline at top.
- Segmented control or tabs: "Log in" and "Sign up".
- Fields: email, password. Signup adds a "Confirm password" field only if needed; otherwise keep it to 2 fields.
- Full-width primary button with loading state ("Logging in...").
- Inline field errors below inputs. Server error in an error banner above the button.
- Link to switch between login and signup. After success, go to `/` (or the page the user came from).
- Keyboard: correct `inputMode`, `autoComplete` values, and `enterKeyHint="go"`.

#### Library (`/`)
- Sticky top area: page title "Library", search input, and an "Add video" primary button.
- Add video opens a bottom sheet: paste link field, optional playlist picker (defaults to **Learning**), "Save" button with loading state, inline error if oEmbed fails or link is invalid. Sheet closes on success and the new video appears at the top.
- Video list: flat list, newest first. Each card shows a 16:9 thumbnail on the left (or full width for large cards), title (2-line clamp), playlist chips if any, watched toggle, and a small overflow menu with Delete and "Add to playlist". Known gap (2026-12-22): the "Add to playlist" menu item is shown in Library but is not wired yet; it only closes the menu. Use the Add videos sheet on the playlist detail page to add a video to another playlist.
- Search filters by title as the user types, with a clear button. Show "No videos match" empty state when the filter has no results.
- Watched state: clear visual change (dimmed thumbnail, check badge, "Watched" label). Toggle uses an accessible switch or button with `aria-pressed`.
- Delete asks for confirmation (small confirm sheet or dialog). Deleted item is removed from the list.
- Empty state: friendly icon, "No videos yet", and an "Add your first video" button.
- Loading state: 3 skeleton cards, not a centered spinner.
- Error state: error banner at the top with a Retry button.
- Pull-to-refresh is not required. Reload is enough for MVP.

#### Playlists (`/playlists`)
- Header with title and a "New playlist" ghost button or icon.
- List of playlists: name, video count, chevron. **Learning** shows a lock badge and cannot be deleted or renamed if the PRD forbids deleting only; rename is allowed, delete is not.
- Tap a playlist to open `/playlists/:id`.
- Create and rename use a bottom sheet with a single name field (required, trimmed, max length). Delete asks for confirmation and explains that videos move to **Learning**.
- Playlist detail page (`/playlists/:id`): top bar with back button, playlist name, rename and delete actions (except **Learning**). Video list uses `VideoCard` without playlist chips. Each item has "Remove from playlist" in its menu. For **Learning**, the confirmation says the video will be deleted from the library (per PRD).
- Empty states: no playlists yet; playlist has no videos yet.
- Loading: skeleton rows. Error: banner with retry.

#### Player (`/watch/:videoId`)
- Full-screen, minimal layout. No bottom nav.
- Top bar: back button to Library or the playlist the user came from, and the video title (single line, truncated).
- 16:9 YouTube IFrame Player at the top. Below it: thin progress bar and watched state toggle.
- Saves progress every 5 seconds, on pause, tab hide, and close. Auto-pause when the tab is hidden. Resume from saved position. Auto-mark complete at 95%. These behaviors follow the PRD.
- Notes section below the player:
  - "Add note" button opens an inline composer with the current timestamp prefilled (e.g. `04:12`) and a text field.
  - Note list: timestamp chip on the left, text, and a delete icon. Tapping the timestamp seeks the player to that time.
  - Empty state: "No notes yet. Add one at the current time."
- Keep the player area free of extra controls and text. Notes sit below and scroll normally.
- Loading: video player placeholder with the title skeleton. Error: clear message with a back button if the video is missing or not owned by the user.

### 4.4 Shared states and feedback

- Every screen has: loading, empty (where a list can be empty), and error states.
- Errors use inline banners near the action that failed. Toast only for short success confirmations such as "Video added".
- Disable submit buttons while a request runs to prevent double submits.
- Confirm destructive actions (delete video, delete playlist, remove from **Learning**).

## 5. Implementation Phases

Status: Phase 1 (mobile gate and shell), stages 3-12 (auth API/UI, Library API/UI, Playlists API/UI, Player progress API/UI, and Notes API/UI) are done. On 2026-12-23 the full suites pass (server 142/142 in 10 files, client 125/125 in 19 files), `npm --prefix server run check` and `npm run build` pass, live curl checks cover the notes routes, and a live `agent-browser` check at 390x844 covers Player notes (empty state, add, reload persistence, seek, delete). Stages 11-12 were verified against tests and live checks, and all Stages 1-12 items were re-verified on 2026-12-23 against the code, tests, and checklist (server 142/142, client 125/125, server check and build exit 0; only P0.8 stays open until Stage 14). The Library "Add to playlist" menu item is still not wired. Next is Stage 13 PWA and final mobile polish, then Stage 14 deploy. See `report/CHECKLIST.md`.

1. **Mobile gate and shell**
   - Add `useIsMobile`, `ComingSoonModal`, `BottomNav`, `AppHeader`.
   - Wire tokens in `index.css` and base mobile styles.
   - Verify: at 390x844 the app shows; at 768px+ the modal blocks the app; resizing switches live.
2. **Mobile page skeletons**
   - Restyle `Login`, `Library`, `Playlists`, `Player` placeholders into the mobile layouts above with local state and no API calls yet.
   - Verify: layout, navigation, safe areas, touch targets, empty/loading/error visuals.
3. **Connect backend by PRD phase**
   - Phase 2: auth (`Login`, auth context, header).
   - Phase 3: library (add, list, search, watched, delete).
   - Phase 4: playlists (CRUD, detail, add/remove video).
   - Phase 5: player (IFrame API, progress, resume, auto-pause, 95% complete).
   - Phase 6: notes.
   - Each step updates `report/CHECKLIST.md`.
4. **PWA polish**
   - Confirm manifest, install prompt, fullscreen, offline shell on phone.
   - Check theme color matches the mobile header.

## 6. Testing Plan

- Manual browser test with agent-browser:
  - Mobile viewport (390x844): every page renders its mobile layout, bottom nav works, sheets open and close, no horizontal scroll.
  - Desktop viewport (1440x900): `ComingSoonModal` covers the app, no scroll behind it, focus stays in the modal.
  - Resize desktop to mobile and back: modal toggles without reload.
  - Tablet viewport (768x1024): modal shows.
  - Small phone (320x568): no clipped text or overlapping controls.
- Server API and model tests use Vitest (`server/test/*.test.js`). Client component and hook tests use Vitest with jsdom and Testing Library (`client/src/**/*.test.jsx`). Run both with `npm test`. Write the test first, then the code. Real viewport checks use the browser (`agent-browser`).
- Follow the task order and test steps in `report/CHECKLIST.md`.
- Record test results in `report/CHECKLIST.md` and update this plan if a decision changes.

## 7. Open Points

- Confirm the exact max-width breakpoint (default 767px / `< 768px`).
- Confirm whether landscape phones narrower than 768px should stay in the mobile layout (plan: yes).
- Confirm the accent color direction (indigo vs teal) before building tokens; the plan defaults to a calm indigo.
