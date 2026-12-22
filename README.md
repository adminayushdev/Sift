# Sift

Sift is a personal learning library for YouTube videos. Save any YouTube link, organize videos into playlists, and watch them in a clean player with no distractions. Sift saves your progress, so you always continue from where you stopped. It is a mobile-first installable web app (PWA). The app is phone-only for now; tablet and desktop show a "Coming soon" message.

## Features

- **Account:** Sign up and log in with email + password. Each account has private data.
- **Library:** Add a YouTube link and Sift fetches the title and thumbnail automatically. Search, mark watched, and delete videos.
- **Playlists:** Create, rename, and delete playlists. One video can be in many playlists. Every user has a default **Learning** playlist. If no playlist is chosen, a new video goes to **Learning**, and deleting a playlist moves its videos to **Learning**. **Learning** cannot be deleted.
- **Progress:** Sift saves your position every 5 seconds, on pause, on tab hide, and on close. It pauses when you switch tabs and marks a video complete at 95%.
- **Notes (planned):** Add a note at the current video time. Tap a note to jump to that time. Delete notes you no longer need. (The player shows a local notes skeleton until Stage 12.)
- **PWA (planned):** Install Sift on Android or iOS. The app shell loads without network.

## Tech Stack

| Part | Tools |
| --- | --- |
| Client | React, React Router, Vite, Tailwind CSS, vite-plugin-pwa |
| Server | Hono, Mongoose, Zod, JWT, bcryptjs |
| Data | MongoDB Atlas (database), Upstash Redis (rate limiting) |
| Auth | Email + password |
| Video | YouTube oEmbed (title + thumbnail), YouTube IFrame Player API |

## Getting Started

### Requirements

- Node.js 20 or newer
- A MongoDB Atlas account
- An Upstash Redis account

### 1. Install dependencies

```bash
npm run install:all
```

### 2. Set up env vars

Copy the example file and fill every value:

```bash
cp server/.env.example server/.env
```

```env
MONGODB_URI=mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/sift?retryWrites=true&w=majority
JWT_SECRET=<random hex from openssl rand -hex 32>
CLIENT_URL=http://localhost:5173
UPSTASH_REDIS_REST_URL=<from Upstash>
UPSTASH_REDIS_REST_TOKEN=<from Upstash>
PORT=3001
```

### 3. Run locally

Start the server and the client in two terminals:

```bash
npm run dev:server
npm run dev:client
```

- Client: http://localhost:5173
- Server health check: http://localhost:3001/api/health

### 4. Build the client

```bash
npm run build
```

### 5. Run tests

Tests use Vitest (server and client):

```bash
npm test
```

Run one side only:

```bash
npm --prefix server test
npm --prefix client test
```

Syntax check the server:

```bash
npm --prefix server run check
```

## Project Structure

```
sift/
├── client/              # React + Vite PWA frontend
│   ├── public/          # Icons and manifest assets
│   └── src/
│       ├── components/  # App shell, shared UI components, and tests
│       ├── lib/         # apiFetch, AuthContext, useIsMobile, YouTube API loader
│       ├── pages/       # Login, Library, Playlists, PlaylistDetail, Player
│       └── test/        # Test setup, fetch mock, matchMedia fake
├── server/              # Hono backend
│   ├── api/             # Vercel server entry
│   ├── test/            # Vitest tests
│   └── src/
│       ├── lib/         # Database, env, validation, YouTube, video JSON helpers
│       ├── middleware/  # Auth, error handler, rate limit
│       ├── models/      # User, Video, Playlist, Note
│       └── routes/      # health, auth, videos, playlists
├── docs/                # Product requirements (PRD)
├── report/              # Build checklist and mobile UI plan
└── package.json         # Root scripts
```

## API Overview

All routes live under `/api`. Errors use the shape `{ "error": { "code", "message" } }`. Health, auth, videos, and playlists routes are implemented. Notes routes are planned for Stage 11. `Library`, `Playlists`, `PlaylistDetail`, and `Player` use the real API; player notes stay local until Stage 12.

| Method | Route | Purpose | Status |
| --- | --- | --- | --- |
| GET | `/api/health` | Health check | Implemented |
| POST | `/api/auth/signup` | Create an account | Implemented |
| POST | `/api/auth/login` | Log in and set a cookie | Implemented |
| POST | `/api/auth/logout` | Clear the session cookie | Implemented |
| GET | `/api/auth/me` | Get the current user | Implemented |
| GET / POST | `/api/videos` | List or add videos | Implemented |
| GET | `/api/videos/:id` | Get one video with progress and duration | Implemented |
| PATCH | `/api/videos/:id/watch` | Toggle watched state | Implemented |
| PATCH | `/api/videos/:id/progress` | Save watch progress, auto-mark at 95% | Implemented |
| DELETE | `/api/videos/:id` | Delete a video and its notes | Implemented |
| GET / POST | `/api/playlists` | List or create playlists | Implemented |
| GET / PATCH / DELETE | `/api/playlists/:id` | View, rename, or delete a playlist | Implemented |
| POST | `/api/playlists/:id/videos` | Add a video to a playlist | Implemented |
| DELETE | `/api/playlists/:id/videos/:videoId` | Remove a video from a playlist | Implemented |
| GET / POST | `/api/videos/:id/notes` | List or add notes for a video | Planned |
| DELETE | `/api/notes/:id` | Delete a note | Planned |

## Notes

- YouTube title and thumbnail use oEmbed. The player uses the YouTube IFrame Player API. Both need no key.
- Rate limits: 100 requests per minute for general routes, 10 per minute for auth routes.
- `server/.env` is ignored by git. Never commit secrets.

## License

This project is licensed under the MIT License. See [`LICENSE`](LICENSE).
