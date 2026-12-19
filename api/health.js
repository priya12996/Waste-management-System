"use strict";
/** GET /api/health — honest storage status (no secrets, no record data). */
var db = require("./_db");

async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, errors: ["Method not allowed — use GET"] });
  }
  var configured = db.databaseConfigured();
  var connected = false;
  if (configured) {
    try { connected = await db.databaseReachable(); } catch (e) { connected = false; }
  }
  return res.status(200).json({
    ok: true,
    bins: "sample",
    databaseConfigured: configured,
    databaseConnected: connected,
    storage: connected ? "postgres" : "browser-localStorage-only",
    message: connected
      ? "Pickup and complaint requests are saved to the database. Bin locations are still sample data."
      : "No database is connected yet (set DATABASE_URL in Vercel). Requests are saved only in the visitor's browser; bin locations are sample data."
  });
}
module.exports = handler;
