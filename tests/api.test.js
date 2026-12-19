"use strict";
const test = require("node:test");
const assert = require("node:assert");
delete process.env.DATABASE_URL; // no-DB path: honest localStorage-only mode

function mockRes() {
  return { code: null, body: null, headers: {},
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.code = c; return this; },
    json(b) { this.body = b; return this; } };
}
const future = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

test("pickup without DATABASE_URL is validated but not stored server-side", async () => {
  const handler = require("../api/pickup");
  const res = mockRes();
  await handler({ method: "POST", headers: {}, body: {
    name: "Test User", phone: "9876543210", address: "Civil Lines, Bijnor",
    wasteType: "dry", date: future, timeSlot: "07:00-09:00", quantity: 2 } }, res);
  assert.strictEqual(res.code, 201);
  assert.strictEqual(res.body.stored, false);
  assert.strictEqual(res.body.storage, "browser-localStorage-only");
  assert.match(res.body.message, /only in your browser/);
});

test("pickup validation rejects bad phone and past date", async () => {
  const handler = require("../api/pickup");
  const res = mockRes();
  await handler({ method: "POST", headers: {}, body: {
    name: "T", phone: "123", address: "x", wasteType: "wet",
    date: "2020-01-01", timeSlot: "07:00-09:00" } }, res);
  assert.strictEqual(res.code, 400);
  assert.ok(res.body.errors.length >= 3);
});

test("complaint without DATABASE_URL is not stored server-side", async () => {
  const handler = require("../api/complaint");
  const res = mockRes();
  await handler({ method: "POST", headers: {}, body: {
    category: "overflowing-bin", location: "Shakti Chowk",
    description: "Bin is overflowing onto the road." } }, res);
  assert.strictEqual(res.code, 201);
  assert.strictEqual(res.body.stored, false);
});

test("health reports sample bins and no database", async () => {
  const handler = require("../api/health");
  const res = mockRes();
  await handler({ method: "GET", headers: {} }, res);
  assert.strictEqual(res.code, 200);
  assert.strictEqual(res.body.bins, "sample");
  assert.strictEqual(res.body.databaseConfigured, false);
  assert.strictEqual(res.body.storage, "browser-localStorage-only");
});
