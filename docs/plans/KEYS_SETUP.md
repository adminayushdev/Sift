# Keys Setup Guide: Sift

This guide shows how to get every key and env value the app needs. Do the steps in order. All services below have a free tier and need no card.

## What you need

| Service | Env vars | Used for |
| --- | --- | --- |
| MongoDB Atlas | `MONGODB_URI` | Database |
| Upstash Redis | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Rate limiting |
| Google Cloud OAuth | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google login |
| Your own random string | `JWT_SECRET` | Login session cookie |
| Local server | `PORT`, `CLIENT_URL` | Local dev only |

YouTube title and thumbnail use oEmbed. The player uses the YouTube IFrame Player API. Both need **no key**.

---

## 1. MongoDB Atlas

1. Open https://www.mongodb.com/cloud/atlas/register and create a free account.
2. Click **Build a Database** (or **Create**).
3. Choose **Free** (M0), any cloud region near you, and create the cluster.
4. In **Database Access**, click **Add New Database User**.
   - Auth method: Password.
   - Set a username and a strong password. Save them.
   - Role: **Atlas admin** or **Read and write to any database**.
5. In **Network Access**, click **Add IP Address**.
   - For local dev and Vercel, use **Allow access from anywhere** (`0.0.0.0/0`).
   - This is fine for MVP. Tighten it later.
6. In the cluster, click **Connect** > **Drivers**.
7. Copy the connection string. It looks like:
   `mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
8. Put your password in the string. Add the database name `sift` before the `?`:
   `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/sift?retryWrites=true&w=majority`

Put this in `MONGODB_URI`.

Note: if your password has special characters like `@`, `:`, `/`, encode them first (for example `@` becomes `%40`).

---

## 2. Upstash Redis

1. Open https://console.upstash.com and sign up.
2. Click **Create Database**.
   - Name: `sift`.
   - Type: Regional (free tier).
   - Pick a region near your Vercel region.
3. Open the database. Go to the **REST API** section.
4. Copy **UPSTASH_REDIS_REST_URL** and **UPSTASH_REDIS_REST_TOKEN**.
5. Put them in `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.

---

## 3. Google OAuth

1. Open https://console.cloud.google.com and sign in.
2. Create a new project (for example `Sift`).
3. Go to **APIs & Services** > **OAuth consent screen**.
   - User type: **External**.
   - App name: `Sift`. Fill the support email and developer email.
   - Scopes: add `email` and `profile`.
   - Test users: add your own Gmail while the app is in testing mode.
4. Go to **APIs & Services** > **Credentials** > **Create Credentials** > **OAuth client ID**.
   - Application type: **Web application**.
   - Name: `Sift Web`.
5. In **Authorized redirect URIs**, add both:
   - Local: `http://localhost:3001/api/auth/google/callback`
   - Production: `https://<your-domain>/api/auth/google/callback` (add this after deploy)
6. Copy the **Client ID** and **Client secret**.
7. Put them in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

The redirect path must match the server route exactly. The PRD uses the redirect flow, not a popup.

---

## 4. JWT secret

Make one long random string. Run this in Git Bash:

```bash
openssl rand -hex 32
```

Or with Node:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Put the output in `JWT_SECRET`. Use a different value for production. Never share it.

---

## 5. Local env file

1. Copy `server/.env.example` to `server/.env`.
2. Fill every value:

```env
MONGODB_URI=mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/sift?retryWrites=true&w=majority
JWT_SECRET=<random hex from step 4>
GOOGLE_CLIENT_ID=<from step 3>
GOOGLE_CLIENT_SECRET=<from step 3>
CLIENT_URL=http://localhost:5173
UPSTASH_REDIS_REST_URL=<from step 2>
UPSTASH_REDIS_REST_TOKEN=<from step 2>
PORT=3001
```

3. `server/.env` is ignored by git. Do not commit it.
4. The client needs no env file for local dev. The Vite proxy sends `/api` to `http://localhost:3001`. If you need one, copy `client/.env.example` to `client/.env` and keep `VITE_API_URL=/api`.

---

## 6. Vercel env vars (for deploy)

Add these in **Vercel project** > **Settings** > **Environment Variables**:

| Name | Value |
| --- | --- |
| `MONGODB_URI` | Production connection string (same DB is fine) |
| `JWT_SECRET` | New random string, different from local |
| `GOOGLE_CLIENT_ID` | Same Google client ID |
| `GOOGLE_CLIENT_SECRET` | Same Google secret |
| `CLIENT_URL` | `https://<your-domain>` |
| `UPSTASH_REDIS_REST_URL` | Same Upstash URL |
| `UPSTASH_REDIS_REST_TOKEN` | Same Upstash token |

After deploy, add the production redirect URI in Google Cloud (step 3.5).

---

## 7. Check that keys work

- Health: start the server and open `http://localhost:3001/api/health`. It should return OK.
- Database: signup should create a user and a **Learning** playlist in Atlas.
- Rate limit: send more than 10 login requests in a minute. The API should return `429`.
- Google login: sign in with a test user Gmail. It should redirect back to the app.
