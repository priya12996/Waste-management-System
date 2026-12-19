"use strict";
/**
 * POST /api/complaint — Vercel serverless function.
 * Validates a waste complaint/report and, when DATABASE_URL is configured,
 * saves it to Postgres (see api/_db.js). Without a database nothing is
 * stored server-side and the response says so (stored:false); the frontend
 * then keeps the record in localStorage only. No municipal system is contacted.
 */
var db = require("./_db");

var CATEGORIES = ["overflowing-bin", "missed-pickup", "illegal-dumping", "littering", "other"];

function validateComplaint(body) {
  var errors = [];
  var d = body || {};
  if (d.name !== undefined && d.name !== null && typeof d.name !== "string") errors.push("name must be a string");
  if (typeof d.name === "string" && d.name.length > 80) errors.push("name must be at most 80 characters");
  if (CATEGORIES.indexOf(d.category) === -1) errors.push("category must be one of: " + CATEGORIES.join(", "));
  if (typeof d.location !== "string" || d.location.trim().length < 4) errors.push("location is required (min 4 characters)");
  if (typeof d.location === "string" && d.location.length > 200) errors.push("location must be at most 200 characters");
  if (typeof d.description !== "string" || d.description.trim().length < 10) errors.push("description is required (min 10 characters)");
  if (typeof d.description === "string" && d.description.length > 1000) errors.push("description must be at most 1000 characters");
  return errors;
}


/* Best-effort rate limit: in-memory per-IP counter. Serverless instances are
   ephemeral and may run in parallel, so this only blunts bursts on a warm
   instance — a real deployment needs a platform/store-backed limiter. */
var hits = {};
function rateLimited(req) {
  var ip = (req.headers && (req.headers["x-forwarded-for"] || req.headers["x-real-ip"])) || "unknown";
  ip = String(ip).split(",")[0].trim();
  var now = Date.now(), windowMs = 60000, limit = 20;
  hits[ip] = (hits[ip] || []).filter(function (t) { return now - t < windowMs; });
  if (hits[ip].length >= limit) return true;
  hits[ip].push(now);
  return false;
}

async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, errors: ["Method not allowed — use POST"] });
  }
  var body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (e) {
      return res.status(400).json({ ok: false, errors: ["Request body must be valid JSON"] });
    }
  }
  if (!body || typeof body !== "object" || Array.isArray(body))
    return res.status(400).json({ ok: false, errors: ["Request body must be a JSON object"] });
  if (rateLimited(req))
    return res.status(429).json({ ok: false, errors: ["Too many requests — please wait a minute and retry"] });
  var errors = validateComplaint(body);
  if (errors.length) return res.status(400).json({ ok: false, errors: errors });

  var complaint = {
    name: typeof body.name === "string" ? body.name.trim() : "",
    category: body.category,
    location: body.location.trim(),
    description: body.description.trim()
  };
  var norm = function (t) { return t.toLowerCase().replace(/\s+/g, " "); };
  var dedupeKey = "complaint:" + complaint.category + "|" +
    norm(complaint.location) + "|" + norm(complaint.description);
  var saved;
  try {
    saved = await db.saveRequest("complaint",
      "CMP-" + Date.now().toString(36).toUpperCase(), complaint, dedupeKey);
  } catch (e) {
    return res.status(503).json({ ok: false, stored: false,
      errors: ["Database is configured but unreachable right now — your report was not saved on the server. Please retry."] });
  }
  return res.status(saved.duplicate ? 200 : 201).json({
    ok: true,
    demo: !saved.stored,
    stored: saved.stored,
    storage: saved.storage,
    duplicate: saved.duplicate,
    id: saved.id,
    message: saved.duplicate
      ? "This exact report is already saved in the database — no duplicate created."
      : saved.stored
        ? "Report saved to the database. No municipal system is connected yet."
        : "Report validated. No database is connected yet, so it is saved only in your browser (sample/demo mode).",
    complaint: complaint
  });
}

module.exports = handler;
module.exports.validateComplaint = validateComplaint;
