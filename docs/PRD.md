# PRD: Sift v2

**Status:** Confirmed
**Version:** 1.1
**Last Updated:** 2026-12-15

## 1. Overview

- **What:** Sift v2 is a distraction-free YouTube learning app. Users save YouTube links, organize them into playlists, watch them in a clean player, track progress, and take timestamped notes. It is a mobile-first installable web app (PWA) and works on desktop too.
- **Why:** Learning videos get lost in browser tabs and get interrupted by YouTube distractions. Sift keeps all learning videos in one personal library. Progress is saved, so a user continues exactly where they left off.
- **Who:** Students and self-learners who study from YouTube, mostly on a phone.

## 2. Goals

- Give each user one personal library for YouTube learning videos.
- Give distraction-free watching with automatic resume.
- Let users track learning progress (watched / unwatched).
- Keep the same account data on phone and desktop.

## 3. Target Users

- **Who:** Students and self-learners who learn from YouTube.
- **Problem:** Videos are scattered, users lose their place, and YouTube distracts them.
- **Need:** One simple place to save, organize, watch, and track learning videos.

## 4. MVP Scope

### In Scope
- Account: signup, login with email + password, login with Google, logout. Each user has private data.
- Library: add YouTube link, auto fetch title and thumbnail. Home shows all videos in one flat list. Live search and delete video.
- Progress: mark video watched / unwatched, auto-complete at 95%.
- Playlists: create, rename, delete. Add a video to a playlist (optional at add time). One video can be in many playlists. View videos inside a playlist and remove a video from it. A default playlist named **Learning** holds every video that is not added to any other playlist. Learning cannot be deleted.
- Player: distraction-free player, progress saved every 5 seconds, smart pause on tab switch, resume from the exact position.
- Notes: add a note at the current time, tap a note to jump to that time, delete a note.
- PWA: installable on phone, offline app shell, fullscreen native feel.

### Out of Scope
- Sharing a library or playlist with other people.
- Social features (friends, comments, follows).
- Offline video download.
- Nested folders (folders inside folders).
- Email verification at signup (planned for later).
- Password reset / forgot password.
- Native mobile apps (Android / iOS APK) and app store release. The PWA is the only mobile app.
- Notifications and reminders.
- Admin panel.
- Data export / import.

## 5. Functional Requirements

### Feature 1: Account & Auth
- **Description:** Users create an account and log in. Data belongs to one user only.
- **User Actions:** Sign up with email + password. Log in with email + password or Google. Log out.
- **Expected Behavior:** On signup, the default playlist **Learning** is created automatically. Password is hashed with bcrypt. Login sets a JWT in an httpOnly cookie. Every API request checks the JWT. A user sees only their own data. Google login uses a redirect flow, not a popup, so it works in an installed PWA on iOS.
- **Acceptance Criteria:** A new user can sign up and log in. Wrong password is rejected. A user cannot see another user's data. Logout clears the session.

### Feature 2: Library (Video List)
- **Description:** The user saves YouTube links and sees them in one list on Home.
- **User Actions:** Paste a YouTube link to add a video. Search videos as they type. Delete a video.
- **Expected Behavior:** Home shows all videos in one flat list, newest first. On add, title and thumbnail are fetched from YouTube oEmbed. If oEmbed fails (private or age-restricted video), the app shows a clear error and does not save the video. Search filters the list instantly by title. Deleting a video also removes its notes and its links in all playlists.
- **Acceptance Criteria:** Adding a valid link shows the correct title and thumbnail. Search filters live. Delete removes only that user's video.

### Feature 3: Progress Tracking
- **Description:** The user marks progress on each video.
- **User Actions:** Toggle a video watched / unwatched.
- **Expected Behavior:** Progress state is saved per user. A video is auto-marked complete at 95%+ watch progress. Library shows watched and unwatched videos.
- **Acceptance Criteria:** Toggle persists after reload. A video that reaches 95% becomes complete automatically.

### Feature 4: Playlists
- **Description:** The user groups videos into playlists.
- **User Actions:** Create, rename, and delete a playlist. Add a video to a playlist. Open a playlist to see its videos. Remove a video from a playlist.
- **Expected Behavior:** Playlist name is required. Adding a video to a playlist is optional. If a video is added without a playlist, it is saved to the default playlist **Learning**. Learning is created automatically at signup. Once Learning exists it cannot be deleted. One video can belong to many playlists. Deleting a playlist does not delete its videos; those videos move to Learning. Removing a video from a playlist other than Learning keeps the video in the library. Removing a video from Learning deletes the video from the library.
- **Acceptance Criteria:** Playlist CRUD works. A video with no chosen playlist appears in Learning. A video appears in all playlists it was added to. Removing from a playlist keeps the video in the library.

### Feature 5: Player
- **Description:** A clean player for one video.
- **User Actions:** Play, pause, seek. Leave and come back.
- **Expected Behavior:** Uses the YouTube IFrame Player API. Progress saves every 5 seconds and on pause, tab switch, and close. Video auto-pauses when the tab is hidden. On return, playback resumes from the saved position.
- **Acceptance Criteria:** After closing and reopening, the video resumes at the saved time. Switching tabs pauses the video.

### Feature 6: Timestamped Notes
- **Description:** The user takes notes tied to a video time.
- **User Actions:** Add a note at the current time. Tap a note to seek. Delete a note.
- **Expected Behavior:** Each note stores its time and text. Tapping a note moves the player to that time.
- **Acceptance Criteria:** Notes save and load per user and per video. Tapping a note seeks correctly. Delete removes the note.

### Feature 7: PWA (Mobile Feel)
- **Description:** The app installs on a phone and feels native.
- **User Actions:** Add the app to the home screen. Open it fullscreen.
- **Expected Behavior:** Manifest and service worker are set up. App shell is cached for offline load. Installed app opens without the browser bar. On Android, the browser shows an install prompt. On iOS, the user installs from Share > Add to Home Screen.
- **Acceptance Criteria:** The app is installable on Android and iOS. Installed app opens fullscreen. App shell loads without network.

## 6. User Flow

1. User opens the app and signs up (or logs in with Google).
2. User pastes a YouTube link; title and thumbnail appear.
3. User optionally picks a playlist and saves. If no playlist is picked, the video goes to **Learning**.
4. User opens the video; the distraction-free player starts.
5. User watches; progress saves every 5 seconds; user adds a timestamped note.
6. User leaves and returns later; the video resumes from the saved time.
7. User marks the video watched (or it auto-completes at 95%).
8. **Expected outcome:** The library shows correct progress, and the user continues learning without losing place.

## 7. UI/UX Requirements

- **Design direction:** Clean, calm, distraction-free. Mobile-first. No clutter around the player.
- **Application pages:**
  - Login / Signup
  - Library (home): video list, search, watched toggle
  - Player: video, progress, notes
  - Playlists: playlist list, videos inside a playlist
  - Logout button (no separate profile page in MVP)
- **Responsive behavior:** Mobile-first. Works on desktop and phone. Installed PWA opens fullscreen.
- **States:** Show loading, empty and error states on every screen.

## 8. Non-Functional Requirements

- **Security and privacy:** Password hashing (bcrypt). JWT in httpOnly cookie (same-site, same domain). Every request checks the user. User data is isolated. HTTPS only.
- **API protection:** Rate limiting on all API routes with **Upstash Redis** (`@upstash/ratelimit`), because serverless functions have no shared memory. Upstash free tier: 500K commands/month, 250 MB, no card. Per-IP limits for MVP: 100 requests/min on general API routes, 10 requests/min on login and signup. Tune after first traffic. When the limit is hit, the API returns `429` with a clear JSON error.
- **Error handling:** One central error handler. Every error returns a consistent JSON shape `{ error: { code, message } }`. Validation errors return `400`, auth errors `401`, forbidden `403`, not found `404`, rate limit `429`, server errors `500`. No stack traces leak to the client.
- **Performance:** Fast first load. Progress save is light (every 5 seconds).
- **Accessibility:** Clear labels, keyboard support, good color contrast.
- **Reliability:** API errors are handled and shown to the user. Database connection is stable.
- **Browser and device compatibility:** Modern mobile and desktop browsers. Installable as a PWA.

## 9. Constraints & Assumptions

- **Frontend:** React 19 + Vite + JavaScript + Tailwind CSS, deployed on Vercel. Libraries: React Router, lucide-react, and `fetch` for API calls.
- **Backend:** **Serverless functions on Vercel** (free Hobby plan), written with **Hono** instead of a long-running Node + Express server. No server sleeps and no keep-alive is needed. Free Hobby limits: 1M function calls/month, 4 CPU-hours, 300s max per call. No credit card needed. Note: Hobby is for personal/non-commercial use.
- **Database:** MongoDB Atlas (free M0) with Mongoose. Collections: `users`, `videos`, `playlists`, `notes`. In serverless, the Mongoose connection is cached across function calls so connections are not exhausted.
- **Auth:** bcrypt + JWT (httpOnly cookie). Google login uses the OAuth redirect flow and needs a Google Cloud OAuth setup.
- **YouTube data:** oEmbed for title and thumbnail (no API key). YouTube IFrame Player API for playback.
- **PWA:** vite-plugin-pwa (Workbox).
- **Structure:** Separate `client/` and `server/` folders in one repo and one Vercel project, served on the same domain. Vercel rewrites send `/api/*` to the Hono serverless functions in `server/`; all other paths serve the React app from `client/`. The cookie is same-site, so it works without cross-site cookie settings. Each folder has its own `.gitignore`.
- **Assumption:** Single-file video model per user; one video can be in many playlists.

## 10. Open Questions

- None block the MVP. Rate limits are set (see section 8) and will be tuned after first traffic.
- Email verification is out of scope for MVP and is planned for later.

## 11. Success Criteria

- A new user can sign up and add a first video in under one minute.
- Saved progress resumes correctly on a second device with the same account.
- The app installs on a phone and opens fullscreen.
- Playlist CRUD and notes work without data loss.

## 12. Release Scope

- **MVP deliverables:** All in-scope features above (auth, library, progress, playlists, player, notes, PWA).
- **Testing requirements:** Manual test of signup, login (both methods), add video, playlist CRUD, progress save/resume, and notes.
- **Production launch requirements:** MongoDB Atlas cluster with allowlist. Upstash Redis database created for rate limiting. Google OAuth client set up. Env vars set on the Vercel project: client needs `VITE_API_URL` (same-origin `/api`, so it can be empty); server needs `MONGODB_URI`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `CLIENT_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`. Frontend and backend deployed on the same domain and connected.
