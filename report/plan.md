# Sift Mobile-First UI Plan

Status: In progress (2026-12-26). Only Stage 13 checks (`P7.4`-`P7.7`, `M7.2`) and Stage 14 deploy are open. Open tasks live in `report/CHECKLIST.md` and `report/issue.md`.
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
| Backend | No change for the gate and mobile UI | Those are client-only. |
| State and data | Same API and pages as `docs/PRD.md` | Mobile design does not change data rules. |
| Auth screens | Mobile design, not gated away by route | Login is a normal mobile page. |
| Account tab | `/account` route; `/login` redirects to `/` when a session exists | The URL always matches the screen. |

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
         │  ├─ /account     → Account
         │  ├─ /playlists   → Playlists
         │  ├─ /playlists/:id → PlaylistDetail
         │  └─ /watch/:videoId → Player
         └─ BottomNav             // hidden on /watch/:videoId and /login
```

- The gate sits in `App.jsx`, so every route is covered.
- `ComingSoonModal` renders on top of the app when `!isMobile`. It uses `role="dialog"`, `aria-modal="true"`, and `aria-labelledby`. It has no close button because there is nothing usable behind it on desktop.
- Page scroll is locked while the modal is open, and the dialog takes focus when it mounts (`tabindex="-1"` plus `focus()`), so keyboard and screen reader users start inside it. On mobile the modal is not rendered at all.
- The modal shows a short message: "Sift is built for mobile. The desktop version is coming soon." It also shows an app icon and a hint to open Sift on a phone. Content is centered in a card.
- Use CSS classes to hide the app from screen readers on desktop (`aria-hidden` on the shell) so the modal is the only active content.
- If the window is resized to mobile width, the modal disappears and the app appears. No reload needed.

### 3.2 File layout

```
client/src/
├─ App.jsx                      // gate + router shell
├─ index.css                    // Tailwind v4 import + @theme tokens + base styles
├─ lib/
│  ├─ api.js                    // fetch helper; network failure becomes NETWORK_ERROR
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
   ├─ Account.jsx
   ├─ Library.jsx
   ├─ Playlists.jsx
   ├─ PlaylistDetail.jsx
   └─ Player.jsx
```

- Stage and task status is in `report/CHECKLIST.md`.
- Keep components small and local. Add a component only when two pages use it or the page gets hard to read.
- No new runtime dependencies. Use React, React Router, Tailwind CSS v4, and `lucide-react`, as the PRD states. Test-only devDependencies (Vitest, jsdom, Testing Library) are allowed for client tests.

### 3.3 Navigation model

- Bottom tab bar with 3 tabs: Library, Playlists, Account. Each tab has an icon and a short label. Active tab uses the dark accent color. Each target is at least 44x44px.
- Account tab goes to `/account`. Logged-out users are sent to `/login`. Logged-in users see their email and a logout action. No profile page in MVP.
- `/login` redirects to `/` when a session exists, so a logged-in user never sees the login URL.
- Bottom nav is hidden on `/watch/:videoId` (distraction-free player) and on `/login` (focused form). Those pages use a top back button instead. The nav stays visible on `/account`.
- On `/playlists/:id` (playlist detail), the Playlists tab stays active.
- Keep browser back working normally. Do not trap history.

### 3.4 Auth state

- `AuthContext` lives in `client/src/lib/auth.jsx` and provides:
  - `user`, `loading`, `login()`, `signup()`, `logout()`, `refresh()`.
  - It calls `GET /api/auth/me` once on load to restore the session.
- Logged-out users on `/`, `/playlists`, `/playlists/:id` go to `/login` with a short message.
- The header shows the user's email initial in a circle and a logout icon button.

## 4. Mobile UI/UX Design

### 4.1 Design direction

- Clean, calm, distraction-free, mobile-first. Content first, no decoration around the player.
- Look: white cards on a very light slate background, dark slate text, one strong accent color, soft rounded corners (12-16px), thin borders instead of heavy shadows.
- Use the calm indigo accent for active, progress, and focus states. Keep it in the Tailwind theme tokens.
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
- Tabs: "Log in" and "Sign up".
- Fields: email and password. Signup requires a password of 8 characters or more.
- Full-width primary button with loading state ("Logging in...").
- Inline field errors below inputs. Server error in an error banner above the button.
- Link to switch between login and signup. After success, go to `/` (or the page the user came from).
- Keyboard: correct `inputMode`, `autoComplete` values, and `enterKeyHint="go"`.

#### Library (`/`)
- Sticky top area: page title "Library", search input, and an "Add video" primary button.
- Add video opens a bottom sheet: paste link field, optional playlist picker (defaults to **Learning**), "Save" button with loading state, inline error if oEmbed fails or link is invalid. Sheet closes on success and the new video appears at the top.
- Video list: flat list, newest first. Each card shows a 16:9 thumbnail on the left, title (2-line clamp, 44px tap target), playlist chips if any, watched toggle, and an overflow button that opens a `Video actions` bottom sheet with Add to playlist and Delete. Tapping a row in the sheet closes it and runs the action; Escape and backdrop close it. `Add to playlist` opens an `Add to playlist` sheet that lists only the playlists that do not already hold the video and posts to `POST /api/playlists/:id/videos`; it shows `Adding...` while it saves, says the video is already in all playlists when the list is empty, and keeps the sheet open with an inline error when the request fails. On success, a short toast confirms it, such as "Added to Design 2026".
- Search filters by title as the user types, with a clear button. Show "No videos match" empty state when the filter has no results.
- Watched state: clear visual change (dimmed thumbnail, check badge, "Watched" label). Toggle uses an accessible switch or button with `aria-pressed`.
- Delete asks for confirmation (small confirm sheet or dialog). Deleted item is removed from the list.
- Empty state: friendly icon, "No videos yet", and an "Add your first video" button.
- Loading state: 3 skeleton cards, not a centered spinner.
- Error state: error banner at the top with a Retry button.
- Pull-to-refresh is not required. Reload is enough for MVP.

#### Playlists (`/playlists`)
- Header with title and a "New playlist" ghost button or icon.
- List of playlists: name, video count, chevron. **Learning** shows a lock badge. It can be renamed, but not deleted.
- Tap a playlist to open `/playlists/:id`.
- Create and rename use a bottom sheet with a single name field (required, trimmed, max length). Delete asks for confirmation and explains that videos move to **Learning**.
- A name counts as a duplicate without regard to case: `learning` is rejected with `400 PLAYLIST_EXISTS` when **Learning** exists. This applies to create and rename. The stored name keeps the case the user typed.
- Playlist detail page (`/playlists/:id`): top bar with back button, playlist name, rename and delete actions (except **Learning**). Video list uses `VideoCard` without playlist chips. Each item opens the `Video actions` sheet with "Remove from playlist". For **Learning**, the confirmation says the video will be deleted from the library (per PRD).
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

## 5. Testing Plan

- Manual browser test with agent-browser:
  - Mobile viewport (390x844): every page renders its mobile layout, bottom nav works, sheets open and close, no horizontal scroll.
  - Desktop viewport (1440x900): `ComingSoonModal` covers the app, no scroll behind it, focus stays in the modal.
  - Resize desktop to mobile and back: modal toggles without reload.
  - Tablet viewport (768x1024): modal shows.
  - Small phone (320x568): no clipped text or overlapping controls.
- Server API and model tests use Vitest (`server/test/*.test.js`). Client component and hook tests use Vitest with jsdom and Testing Library (`client/src/**/*.test.jsx`). Run both with `npm test`. Write the test first, then the code. Real viewport checks use the browser (`agent-browser`).
- Follow the task order and test steps in `report/CHECKLIST.md`.
- Record test results in `report/CHECKLIST.md` and update this plan if a decision changes.
