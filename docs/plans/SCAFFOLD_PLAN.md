# Scaffold Plan: Sift v2

Goal: Create the project structure only (no features yet). App builds and runs locally and on Vercel. Approval needed before any code is written.

## 1. Root

- `package.json` (workspace scripts: `dev`, `build` for client; install helpers)
- `.gitignore`
- `vercel.json` (rewrites: `/api/*` -> server function, rest -> `client/dist`)
- `docs/PRD.md`, `docs/plans/SCAFFOLD_PLAN.md`
- `client/` and `server/` created as described below (scaffold done).

## 2. `server/` (Hono serverless)

Files:
- `package.json` (hono, @hono/node-server? no — use `hono/vercel`, mongoose, bcryptjs, jsonwebtoken, @upstash/ratelimit, @upstash/redis, zod, dotenv)
- `api/index.js` — Vercel entry that exports the Hono app
- `src/app.js` — Hono app, mounts `/api` routes
- `src/lib/db.js` — cached Mongoose connection for serverless
- `src/lib/env.js` — reads and checks env vars
- `src/middleware/error.js` — central error handler, JSON shape `{ error: { code, message } }`
- `src/middleware/auth.js` — JWT cookie check (stub for now)
- `src/middleware/ratelimit.js` — Upstash rate limit (100/min general, 10/min auth)
- `src/routes/health.js` — `GET /api/health`
- `.env.example`
- `.gitignore`

Step: use CommonJS or ESM? Pick ESM (`"type": "module"`). Decide at scaffold; plan says ESM.

## 3. `client/` (React 19 + Vite + Tailwind + PWA)

Files:
- `package.json` (react 19, react-dom, react-router, lucide-react, vite, @vitejs/plugin-react, tailwindcss v4, @tailwindcss/vite, vite-plugin-pwa)
- `vite.config.js` — React, Tailwind, PWA plugin, dev proxy `/api` -> local server
- `index.html`
- `src/main.jsx`, `src/App.jsx` (router with placeholder pages)
- `src/index.css` — Tailwind import
- `src/pages/` — placeholders: `Login.jsx`, `Library.jsx`, `Playlists.jsx`, `Player.jsx`
- `src/lib/api.js` — `fetch` wrapper using `VITE_API_URL` (default `/api`)
- `public/` — icons for PWA
- `.env.example` (`VITE_API_URL=/api`)
- `.gitignore`

No auth, data, or player logic in this step.

## 4. Verification

- `client`: `npm install` and `npm run build` pass.
- `server`: `npm install` and a local run/check pass.
- Confirm folder structure matches PRD section 9.

## 5. Out of scope for scaffold

- Auth routes, MongoDB models, video/playlist/note features.
- Deploying. Needs user's accounts and keys first (MongoDB, Upstash, Vercel).
