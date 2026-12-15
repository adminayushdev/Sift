# Sift

Sift is a personal learning library for YouTube videos. Save any YouTube link, organize videos into playlists, and watch them in a clean player with no distractions. Sift saves your progress, so you always continue from where you stopped. It is a mobile-first installable web app (PWA) that also works on desktop.

## Features

- **Account:** Sign up and log in with email + password or Google. Each account has private data.
- **Library:** Add a YouTube link and Sift fetches the title and thumbnail automatically. Search, mark watched, and delete videos.
- **Playlists:** Create, rename, and delete playlists. One video can be in many playlists. Every user has a default **Learning** playlist that holds all videos not in another playlist. **Learning** cannot be deleted.
- **Progress:** Sift saves your position every 5 seconds, on pause, on tab hide, and on close. It pauses when you switch tabs and marks a video complete at 95%.
- **Notes:** Add a note at the current video time. Tap a note to jump to that time. Delete notes you no longer need.
- **PWA:** Install Sift on Android or iOS. The app shell loads without network.

## Tech Stack

| Part | Tools |
| --- | --- |
| Client | React, React Router, Vite, Tailwind CSS, vite-plugin-pwa |
| Server | Hono, Mongoose, Zod, JWT, bcryptjs |
| Data | MongoDB Atlas (database), Upstash Redis (rate limiting) |
| Auth | Email + password, Google OAuth redirect flow |
| Video | YouTube oEmbed (title + thumbnail), YouTube IFrame Player API |

## Getting Started

### Requirements

- Node.js 18 or newer
- A MongoDB Atlas account
- An Upstash Redis account
- A Google Cloud OAuth client

### 1. Install dependencies

```bash
npm run install:all
```

### 2. Set up env vars

Read the full guide in [`docs/plans/KEYS_SETUP.md`](docs/plans/KEYS_SETUP.md). Then copy the example file and fill every value:

```bash
cp server/.env.example server/.env
```

```env
MONGODB_URI=mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/sift?retryWrites=true&w=majority
JWT_SECRET=<random hex from openssl rand -hex 32>
GOOGLE_CLIENT_ID=<from Google Cloud>
GOOGLE_CLIENT_SECRET=<from Google Cloud>
CLIENT_URL=http://localhost:5173
UPSTASH_REDIS_REST_URL=<from Upstash>
UPSTASH_REDIS_REST_TOKEN=<from Upstash>
PORT=3001
```

Add this Google OAuth redirect URI: `http://localhost:3001/api/auth/google/callback`.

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

## Project Structure

```
sift/
├── client/              # React + Vite PWA frontend
│   ├── public/          # Icons and manifest assets
│   └── src/
│       ├── lib/         # API helper
│       └── pages/       # Login, Library, Playlists, Player
├── server/              # Hono backend
│   ├── api/             # Vercel server entry
│   └── src/
│       ├── lib/         # Database and env setup
│       ├── middleware/   # Auth, error handler, rate limit
│       └── routes/      # API routes
├── docs/                # PRD, plans, and task checklist
└── package.json         # Root scripts
```

## API Overview

All routes live under `/api`. Errors use the shape `{ "error": { "code", "message" } }`.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| POST | `/api/auth/signup` | Create an account |
| POST | `/api/auth/login` | Log in and set a cookie |
| POST | `/api/auth/logout` | Clear the session cookie |
| GET | `/api/auth/me` | Get the current user |
| GET | `/api/auth/google` | Start Google login |
| GET | `/api/auth/google/callback` | Google login callback |
| GET / POST | `/api/videos` | List or add videos |
| PATCH | `/api/videos/:id/watch` | Toggle watched state |
| DELETE | `/api/videos/:id` | Delete a video and its notes |
| GET / POST | `/api/playlists` | List or create playlists |
| GET / PATCH / DELETE | `/api/playlists/:id` | View, rename, or delete a playlist |
| POST | `/api/playlists/:id/videos` | Add a video to a playlist |
| DELETE | `/api/playlists/:id/videos/:videoId` | Remove a video from a playlist |
| GET / POST | `/api/videos/:id/notes` | List or add notes for a video |
| DELETE | `/api/notes/:id` | Delete a note |

## Notes

- YouTube title and thumbnail use oEmbed. The player uses the YouTube IFrame Player API. Both need no key.
- Rate limits: 100 requests per minute for general routes, 10 per minute for auth routes.
- `server/.env` is ignored by git. Never commit secrets.

## License

This project is licensed under the MIT License. See [`LICENSE`](LICENSE).
