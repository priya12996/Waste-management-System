# ♻️ Waste Management System

A civic waste-management **demo web app** for Bijnor, UP — pickup scheduling, a bin map, a Hindi/English waste-segregation guide with quiz, complaint reporting, and gamification points/levels.

> **Honest status:** Bin locations are **sample data** around Bijnor. Pickup and complaint requests are **saved to Postgres** when `DATABASE_URL` is configured in Vercel (see *Database* below); without it they are saved only in the visitor's browser (`localStorage`) and the UI/API say so plainly (`stored: false`). The app is **not connected to any municipality** or real collection service yet. **Live demo:** 🟢 [waste-management-system-nine.vercel.app](https://waste-management-system-nine.vercel.app).

## Features

- **🚛 Pickup scheduling** — name, 10-digit Indian mobile, address, waste type (wet / dry / hazardous / e-waste / bulk), date (not in the past), time slot, quantity. POSTed to `/api/pickup` and saved to Postgres when `DATABASE_URL` is set (exact duplicates are rejected by a unique key in the database too); otherwise kept in `localStorage` only, clearly labelled, with a graceful offline fallback if the API is unreachable. Exact duplicate pickups/reports are rejected (no points farming), client validation matches the server (quantity 1–50, real calendar date within 90 days), and a scheduled pickup/report can be cancelled/withdrawn with its points rolled back.
- **🗺️ Bin map** — Leaflet + OpenStreetMap tiles with 8 sample bins around Bijnor (types: wet/dry/hazardous/e-waste/general; status: empty/half/full), type filter, hide-full toggle, nearest-first distance sorting (from Bijnor town centre by default, or optionally from the visitor's own location — used only in-tab, never sent anywhere), and an always-visible list that serves as fallback if tiles fail to load.
- **🗂️ Segregation guide (Hindi/English toggle)** — wet, dry, hazardous and e-waste cards with examples and tips in both languages.
- **🧠 Segregation quiz** — 5 bilingual questions; +5 points per correct answer (once per question), best score tracked.
- **📣 Complaint / report form** — category, location, description; POST to `/api/complaint` with the same database/localStorage behaviour as pickups.
- **🏆 Gamification** — points for scheduling (+20), reporting (+10) and quiz answers (+5); 5 levels from *Seedling* to *Swachh Ambassador* with a progress bar.
- **📊 Dashboard** — live stats computed from your local data (pickups, complaints, points, level, bins needing pickup, best quiz score).

## Architecture

```
index.html      Page structure (dashboard, pickup, map, guide+quiz, complaint, rewards)
styles.css      Styling (no framework)
app.js          All client logic: localStorage state, Leaflet map, i18n guide, quiz, points
api/pickup.js   Vercel serverless function — validates + saves a pickup (Postgres if configured)
api/complaint.js Vercel serverless function — validates + saves a complaint
api/_db.js      Optional Postgres layer (DATABASE_URL); honest no-DB fallback
api/health.js   GET storage status: sample bins + database configured/connected
package.json    pg dependency + npm test
tests/          Node tests for the no-database path
vercel.json     Static hosting config + basic security headers
```

- **Frontend:** plain HTML/CSS/JS, no build step. Leaflet 1.9.4 via CDN; map tiles from OpenStreetMap (no API key needed).
- **Backend:** Node serverless functions under `api/` (Vercel convention), `pg` the only dependency. They validate input, save to Postgres when configured, and return `201` (or `200` for an exact duplicate already in the database) with `stored`/`storage` fields, or `400` with an `errors` array; non-POST returns `405`. A configured-but-unreachable database returns `503` and nothing is claimed saved.
- **Persistence:** Postgres table `waste_requests` (created automatically) when `DATABASE_URL` is set; the browser also mirrors records in `localStorage` (`wms_pickups`, `wms_complaints`, `wms_points`, …) for the dashboard. Without `DATABASE_URL`, `localStorage` is the only store and the UI labels it sample/demo mode.
- **Still future:** an admin view for collection staff and a real municipal integration; cancelling a pickup in the UI currently removes only the browser copy.

## Database (real pickup/complaint storage)

1. Create a free Postgres database for this app (e.g. Neon — a separate
   database named `waste_management`).
2. In Vercel → this project → Settings → Environment Variables, add
   `DATABASE_URL` with the pooled connection string (Production). Paste it
   directly into Vercel — never into chat or code.
3. Redeploy. The `waste_requests` table is created automatically on the
   first request. Verify with `GET /api/health`
   (`databaseConnected: true`) and by scheduling a pickup — the message
   should say *saved to the database*.

Until step 2 is done, the live site honestly runs in browser-only
sample/demo mode for storage. Bins remain sample data either way.

## Run locally

Any static server works for the frontend (the `/api/*` calls will gracefully fall back to local-only demo mode):

```bash
npx serve .
# or
python3 -m http.server 8000
```

To exercise the serverless functions locally, use the Vercel CLI:

```bash
npm i -g vercel
vercel dev
```

## Deploy on Vercel

1. Sign in to [vercel.com](https://vercel.com) with GitHub.
2. **Add New → Project** and import `priya12996/Waste-management-System`.
3. Framework preset: **Other**. Root directory: repo root. No build command. Add `DATABASE_URL` (below) for real server-side storage.
4. Click **Deploy**. Vercel serves `index.html`/`styles.css`/`app.js` statically and turns `api/pickup.js` + `api/complaint.js` into serverless endpoints automatically.
5. After deploy, verify: open the site, schedule a pickup (message should say *validated by server*), and try `curl -X POST https://<your-app>.vercel.app/api/pickup -H 'Content-Type: application/json' -d '{"name":"Test","phone":"9876543210","address":"Civil Lines, Bijnor","wasteType":"dry","date":"2099-01-01","timeSlot":"07:00-09:00"}'`.
6. Add the live URL to the top of this README and to the GitHub profile projects table.

## API reference

### `POST /api/pickup`
Body: `{ name, phone, address, wasteType, date (YYYY-MM-DD), timeSlot, quantity? }`
→ `201 { ok, stored, storage, duplicate, id, pickup }` (`stored:false, storage:"browser-localStorage-only"` until `DATABASE_URL` is set; `200` + `duplicate:true` for an exact repeat already in the database), `400 { ok: false, errors: [...] }`, or `503` if a configured database is unreachable.

### `POST /api/complaint`
Body: `{ name?, category, location, description }`
→ Same shape as pickup, with `complaint` instead of `pickup`.

### `GET /api/health`
→ `{ ok, bins: "sample", databaseConfigured, databaseConnected, storage, message }` — no secrets or record data.

## Roadmap ideas

- Admin dashboard for collection staff (Postgres persistence is in place; it needs `DATABASE_URL` set in Vercel)
- Photo upload with complaints, status tracking timeline
- Live bin fill-level sensors / QR code on bins to report "full"
- Hindi UI for the whole app (guide + quiz are already bilingual)
- PWA install + pickup reminders

## Author

Priya Bharti — B.Tech CSE (2027), Bijnor, UP.

## Validation API notes

`POST /api/pickup` and `POST /api/complaint` validate required fields, Indian mobile format, calendar dates (pickup: today to +90 days), enums and length limits, returning 400/405/429 JSON errors. With `DATABASE_URL` set they save to Postgres (`stored:true`); without it they return `demo:true, stored:false` and the browser copy is the only record. A best-effort in-memory per-IP rate limit (20/min on a warm instance) blunts bursts; a real deployment needs a store-backed limiter.
