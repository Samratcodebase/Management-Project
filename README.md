# MateRank

MateRank is a Vite/React tier-ranking app with an Express, MongoDB, and Mongoose backend.

## Local development

1. Install Node.js 20.19+ and MongoDB, or create a MongoDB Atlas database.
2. Copy `.env.example` to `.env` and set `MONGODB_URI`, a random `JWT_SECRET` of at least 32 characters, and an admin username and password of at least 12 characters.
3. Install dependencies with `npm install`.
4. Start the frontend and backend together with `npm run dev`.

The backend listens on port 3000. The frontend is at the Vite URL, `/MateRank` is gated by the live setting, and `/admin` is the admin panel. MateRank starts OFF. The first API request creates the configured admin account and the default OFF setting in MongoDB.

## API

- `GET /api/status` — public live status.
- `POST /api/admin/login` — authenticate with the configured admin credentials.
- `GET /api/admin/session` — check the admin session.
- `GET /api/admin/live` — read the live flag (admin only).
- `PATCH /api/admin/live` — set `{ "live": true }` or `{ "live": false }` (admin only).
- `POST /api/admin/logout` — clear the admin session.

The admin session is held in an HTTP-only, same-site cookie. Login attempts are rate-limited.

## Vercel deployment

Add `MONGODB_URI`, `JWT_SECRET`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD` to the Vercel project's environment variables for every environment you use, then redeploy. Configure MongoDB Atlas network access to allow the deployment to connect. The `/api` function uses the same Express app as local development; `/admin` is served by the React client, and the `/MateRank` client route displays the no-such-page response while the live flag is OFF.
