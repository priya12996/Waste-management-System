# ♻️ Waste Management System

A civic waste-management **demo web app** for Bijnor, UP — pickup scheduling, a bin map, a Hindi/English waste-segregation guide with quiz, complaint reporting, and gamification points/levels.

> **Honest demo status:** This is a portfolio/demo project built from scratch (the repository was previously empty). Bin locations are **sample data** around Bijnor, pickups and complaints are saved only in the visitor's browser (`localStorage`), and the serverless API endpoints **validate and echo** submissions — they store nothing and are **not connected to any municipality** or real collection service. **Live demo:** 🟢 [waste-management-system-nine.vercel.app](https://waste-management-system-nine.vercel.app).

## Features

- **🚛 Pickup scheduling** — name, 10-digit Indian mobile, address, waste type (wet / dry / hazardous / e-waste / bulk), date (not in the past), time slot, quantity. Saved to `localStorage` and POSTed to `/api/pickup` for server-side validation, with a graceful, clearly-labelled offline/demo fallback if the API is unreachable. Exact duplicate pickups/reports are rejected (no points farming), client validation matches the server (quantity 1–50, real calendar date within 90 days), and a scheduled pickup/report can be cancelled/withdrawn with its points rolled back.
- **🗺️ Bin map** — Leaflet + OpenStreetMap tiles with 8 sample bins around Bijnor (types: wet/dry/hazardous/e-waste/general; status: empty/half/full), type filter, hide-full toggle, nearest-first distance sorting (from Bijnor town centre by default, or optionally from the visitor's own location — used only in-tab, never sent anywhere), and an always-visible list that serves as fallback if tiles fail to load.
- **🗂️ Segregation guide (Hindi/English toggle)** — wet, dry, hazardous and e-waste cards with examples and tips in both languages.
- **🧠 Segregation quiz** — 5 bilingual questions; +5 points per correct answer (once per question), best score tracked.
- **📣 Complaint / report form** — category, location, description; `localStorage` + POST to `/api/complaint` validation echo, same offline fallback.
- **🏆 Gamification** — points for scheduling (+20), reporting (+10) and quiz answers (+5); 5 levels from *Seedling* to *Swachh Ambassador* with a progress bar.
- **📊 Dashboard** — live stats computed from your local data (pickups, complaints, points, level, bins needing pickup, best quiz score).

## Architecture

```
index.html      Page structure (dashboard, pickup, map, guide+quiz, complaint, rewards)
styles.css      Styling (no framework)
app.js          All client logic: localStorage state, Leaflet map, i18n guide, quiz, points
api/pickup.js   Vercel serverless function — validates + echoes a pickup (stores nothing)
api/complaint.js Vercel serverless function — validates + echoes a complaint (stores nothing)
vercel.json     Static hosting config + basic security headers
```

- **Frontend:** plain HTML/CSS/JS, no build step. Leaflet 1.9.4 via CDN; map tiles from OpenStreetMap (no API key needed).
- **Backend:** two dependency-free Node serverless functions under `api/` (Vercel convention). They validate input and return `201` with a generated id, or `400` with an `errors` array; non-POST returns `405`.
- **Persistence:** browser `localStorage` only (`wms_pickups`, `wms_complaints`, `wms_points`, …). There is no database and no secrets/env vars are required.
- **Real-backend path (future):** swap the echo handlers for writes to a hosted DB (e.g. Neon/Supabase Postgres) and add an admin view for collection staff; the frontend contract (POST JSON, `errors` array) can stay the same.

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
3. Framework preset: **Other**. Root directory: repo root. No build command, no environment variables needed.
4. Click **Deploy**. Vercel serves `index.html`/`styles.css`/`app.js` statically and turns `api/pickup.js` + `api/complaint.js` into serverless endpoints automatically.
5. After deploy, verify: open the site, schedule a pickup (message should say *validated by server*), and try `curl -X POST https://<your-app>.vercel.app/api/pickup -H 'Content-Type: application/json' -d '{"name":"Test","phone":"9876543210","address":"Civil Lines, Bijnor","wasteType":"dry","date":"2099-01-01","timeSlot":"07:00-09:00"}'`.
6. Add the live URL to the top of this README and to the GitHub profile projects table.

## API reference

### `POST /api/pickup`
Body: `{ name, phone, address, wasteType, date (YYYY-MM-DD), timeSlot, quantity? }`
→ `201 { ok, demo: true, stored: false, id, pickup }` or `400 { ok: false, errors: [...] }`.

### `POST /api/complaint`
Body: `{ name?, category, location, description }`
→ `201 { ok, demo: true, stored: false, id, complaint }` or `400 { ok: false, errors: [...] }`.

## Roadmap ideas

- Real persistence (Postgres) + admin dashboard for collection staff
- Photo upload with complaints, status tracking timeline
- Live bin fill-level sensors / QR code on bins to report "full"
- Hindi UI for the whole app (guide + quiz are already bilingual)
- PWA install + pickup reminders

## Author

Priya Bharti — B.Tech CSE (2027), Bijnor, UP.

## Validation API notes

`POST /api/pickup` and `POST /api/complaint` validate required fields, Indian mobile format, calendar dates (pickup: today to +90 days), enums and length limits, returning 400/405/429 JSON errors and a 201 demo echo (`demo:true, stored:false` — nothing is stored server-side). A best-effort in-memory per-IP rate limit (20/min on a warm instance) blunts bursts; a real deployment needs a store-backed limiter.
