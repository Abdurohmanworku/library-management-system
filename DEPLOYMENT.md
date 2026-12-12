# Deployment

| Part | Host | URL |
|---|---|---|
| Database | `<REPLACE: Neon / Supabase / Railway>` (PostgreSQL) | private connection string |
| API (`api/`) | Render (Web Service) | `<REPLACE: https://your-api.onrender.com>` |
| Client (`client/`) | Vercel | `<REPLACE: https://your-app.vercel.app>` |

**Deployed commit:** `<REPLACE: output of git rev-parse --short HEAD>` from the `main` branch (tag `v1.0.0`).
Both services deploy automatically from `main`, so the live apps always match the repository.

---

## 1. Database

1. Created a PostgreSQL database on `<provider>` and copied its connection string (`postgresql://USER:PASSWORD@HOST:5432/DB?sslmode=require`).
2. Applied the schema from my machine, with `DATABASE_URL` pointing at that database:
   ```bash
   cd api
   npx prisma migrate deploy
   npx prisma db seed
   ```
   `migrate deploy` applies the committed migrations without prompting (unlike `migrate dev`, it never resets data).

## 2. API on Render

1. **New → Web Service**, connected the GitHub repository.
2. Settings:

   | Setting | Value |
   |---|---|
   | Root Directory | `api` |
   | Runtime | Node |
   | Build Command | `npm install && npx prisma generate && npm run build` |
   | Start Command | `npx prisma migrate deploy && node dist/main` |
   | Health Check Path | `/` |

3. Environment variables:

   | Key | Value |
   |---|---|
   | `DATABASE_URL` | connection string from step 1 |
   | `JWT_SECRET` | a new random 48-byte string (different from local) |
   | `CLIENT_URL` | the Vercel URL (set after step 3), e.g. `https://your-app.vercel.app` |
   | `NODE_VERSION` | `22` |

4. Deployed and checked `https://<api>/books`, which returns JSON.

## 3. Client on Vercel

1. **Add New → Project**, imported the repository.
2. Settings: Root Directory `client`, Framework Preset **Vite** (build `npm run build`, output `dist`).
3. Environment variable: `VITE_API_URL` = the Render URL, with no trailing slash.
4. Added `client/vercel.json` so deep links work (see issues below).
5. Deployed, then went back to Render and set `CLIENT_URL` to the Vercel URL and redeployed the API.

## 4. Verification checklist

- [ ] `GET <api>/books` returns the seeded catalog
- [ ] The app loads, and a refresh on `/books/1` and `/reading-list` does not 404
- [ ] Logging in as the librarian shows the admin links
- [ ] A booking that overlaps an existing one shows the conflict message
- [ ] Browser console shows no CORS errors

---

## Issues encountered and how they were resolved

> ✏️ **Edit this section so it tells your real story.** The entries below are the problems this stack most commonly hits. Keep the ones you actually ran into, delete the rest, and add anything else you hit, with the real error message and what fixed it.

### 1. Refreshing a page returned 404 on Vercel
**Symptom:** `/books/1` worked when clicked from the catalog but gave `404 NOT_FOUND` after a refresh or when opened from a shared link.
**Cause:** React Router handles routes in the browser; Vercel looked for a real file at that path.
**Fix:** Added `client/vercel.json` with a rewrite of every path to `/index.html`.

### 2. CORS error in the browser
**Symptom:** `Access to fetch ... has been blocked by CORS policy` on the live site.
**Cause:** The API only allowed the origins in `CLIENT_URL`, which was not set yet (or had a trailing slash).
**Fix:** Set `CLIENT_URL` on Render to the exact Vercel origin (no trailing slash) and redeployed. `main.ts` reads it into the CORS allow-list.

### 3. The frontend still called `localhost`
**Symptom:** Network tab showed requests to `http://localhost:3000` from the live site.
**Cause:** `VITE_API_URL` is baked in at build time, and the committed `client/.env` pointed at localhost.
**Fix:** Defined `VITE_API_URL` in Vercel's project settings (which overrides the file) and redeployed so a new build picked it up.

### 4. API build failed: Prisma client not generated
**Symptom:** `Property 'borrowRequest' does not exist on type 'PrismaService'` during `npm run build`.
**Cause:** The generated Prisma client is not committed, and the build ran before `prisma generate`.
**Fix:** Build Command became `npm install && npx prisma generate && npm run build`.

### 5. Rate limiting treated every user as one visitor
**Symptom:** Login throttling (5 attempts per minute) blocked unrelated users.
**Cause:** Behind Render's proxy, every request appeared to come from the proxy's IP.
**Fix:** `main.ts` sets `trust proxy` so the real client IP from `X-Forwarded-For` is used.

### 6. First request after idle was very slow
**Symptom:** The first page load after a quiet period took about 30-60 seconds.
**Cause:** The free Render plan sleeps idle services.
**Resolution:** Accepted for the free tier and noted in the README. (A paid instance or an uptime pinger on `/` avoids it.)

### 7. `Cannot find module 'dotenv'` during migration on Render *(only if you saw it)*
**Cause:** `prisma.config.ts` imports `dotenv`, which was only a dev dependency of the local setup.
**Fix:** `npm install dotenv` so it is listed in `dependencies`.

---

## Redeploying

Merging to `main` triggers both hosts. A schema change needs a migration committed with it (`npx prisma migrate dev --name <change>`); the API's start command applies it with `prisma migrate deploy`.