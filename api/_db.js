"use strict";
/**
 * Optional Postgres persistence for pickup / complaint requests.
 *
 * Set DATABASE_URL in Vercel (Project -> Settings -> Environment Variables,
 * Production) to a Postgres connection string, e.g. a free Neon database
 * created for this app. The table is created automatically on first write.
 *
 * Without DATABASE_URL nothing is stored server-side: saveRequest returns
 * { stored: false, storage: "browser-localStorage-only" } and the frontend
 * keeps the record in the visitor's browser, clearly labelled as such.
 * No municipal system is contacted either way.
 */
var pool = null;
var ready = null;

function databaseConfigured() {
  return Boolean((process.env.DATABASE_URL || "").trim());
}

function getPool() {
  if (!pool) {
    var Pool = require("pg").Pool;
    var url = process.env.DATABASE_URL.trim();
    pool = new Pool({
      connectionString: url,
      max: 1,
      connectionTimeoutMillis: 8000,
      ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false }
    });
  }
  return pool;
}

function ensureTable() {
  if (!ready) {
    ready = getPool().query(
      "CREATE TABLE IF NOT EXISTS waste_requests (" +
      " id TEXT PRIMARY KEY," +
      " kind TEXT NOT NULL CHECK (kind IN ('pickup','complaint'))," +
      " dedupe_key TEXT UNIQUE," +
      " payload JSONB NOT NULL," +
      " created_at TIMESTAMPTZ NOT NULL DEFAULT now())"
    ).catch(function (err) { ready = null; throw err; });
  }
  return ready;
}

/** Save one request. Returns {stored, storage, id, duplicate}. */
async function saveRequest(kind, id, payload, dedupeKey) {
  if (!databaseConfigured()) {
    return { stored: false, storage: "browser-localStorage-only", id: id, duplicate: false };
  }
  await ensureTable();
  var inserted = await getPool().query(
    "INSERT INTO waste_requests (id, kind, dedupe_key, payload) VALUES ($1,$2,$3,$4) " +
    "ON CONFLICT (dedupe_key) DO NOTHING RETURNING id",
    [id, kind, dedupeKey || null, JSON.stringify(payload)]
  );
  if (inserted.rows.length) {
    return { stored: true, storage: "postgres", id: inserted.rows[0].id, duplicate: false };
  }
  var existing = await getPool().query(
    "SELECT id FROM waste_requests WHERE dedupe_key = $1", [dedupeKey]);
  return { stored: true, storage: "postgres",
           id: existing.rows.length ? existing.rows[0].id : id, duplicate: true };
}

async function databaseReachable() {
  if (!databaseConfigured()) return false;
  await ensureTable();
  await getPool().query("SELECT 1");
  return true;
}

module.exports = { databaseConfigured, saveRequest, databaseReachable };
