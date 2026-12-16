"use strict";
/**
 * POST /api/pickup — Vercel serverless function.
 * Validates a pickup-scheduling request and echoes it back with a generated id.
 * DEMO ONLY: nothing is stored server-side and no municipal system is contacted.
 * The frontend persists the record in localStorage.
 */

var WASTE_TYPES = ["wet", "dry", "hazardous", "e-waste", "bulk"];
var TIME_SLOTS = ["07:00-09:00", "09:00-11:00", "16:00-18:00"];

function validatePickup(body) {
  var errors = [];
  var d = body || {};
  if (typeof d.name !== "string" || d.name.trim().length < 2) errors.push("name is required (min 2 characters)");
  if (typeof d.name === "string" && d.name.length > 80) errors.push("name must be at most 80 characters");
  var phone = typeof d.phone === "string" ? d.phone.replace(/[\s-]/g, "") : "";
  if (!/^(\+91)?[6-9]\d{9}$/.test(phone)) errors.push("phone must be a valid 10-digit Indian mobile number");
  if (typeof d.address !== "string" || d.address.trim().length < 8) errors.push("address is required (min 8 characters)");
  if (typeof d.address === "string" && d.address.length > 300) errors.push("address must be at most 300 characters");
  if (WASTE_TYPES.indexOf(d.wasteType) === -1) errors.push("wasteType must be one of: " + WASTE_TYPES.join(", "));
  if (typeof d.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d.date)) {
    errors.push("date must be YYYY-MM-DD");
  } else {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var parts = d.date.split("-").map(Number);
    var when = new Date(parts[0], parts[1] - 1, parts[2]);
    if (when.getFullYear() !== parts[0] || when.getMonth() !== parts[1] - 1 || when.getDate() !== parts[2])
      errors.push("date is not a valid calendar date");
    else if (when < today) errors.push("date cannot be in the past");
    else if (when - today > 90 * 86400000) errors.push("date must be within the next 90 days");
  }
  if (TIME_SLOTS.indexOf(d.timeSlot) === -1) errors.push("timeSlot must be one of: " + TIME_SLOTS.join(", "));
  if (d.quantity !== undefined && d.quantity !== null) {
    var q = Number(d.quantity);
    if (!Number.isInteger(q) || q < 1 || q > 50) errors.push("quantity must be an integer between 1 and 50");
  }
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

function handler(req, res) {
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
  var errors = validatePickup(body);
  if (errors.length) return res.status(400).json({ ok: false, errors: errors });

  return res.status(201).json({
    ok: true,
    demo: true,
    stored: false,
    id: "PKP-" + Date.now().toString(36).toUpperCase(),
    message: "Pickup request validated (demo echo — not stored server-side, no municipality contacted).",
    pickup: {
      name: body.name.trim(),
      phone: body.phone.trim(),
      address: body.address.trim(),
      wasteType: body.wasteType,
      date: body.date,
      timeSlot: body.timeSlot,
      quantity: body.quantity == null ? 1 : Number(body.quantity)
    }
  });
}

module.exports = handler;
module.exports.validatePickup = validatePickup;
