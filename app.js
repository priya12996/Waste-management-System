"use strict";
/* Waste Management System — civic app for Bijnor.
   Persistence: pickup/complaint requests are saved to Postgres by the
   /api/* endpoints when DATABASE_URL is configured on the server, and are
   always mirrored in localStorage for this browser's dashboard. Without a
   database the API says stored:false and records live in localStorage only,
   labelled as sample/demo mode. Bin locations below are SAMPLE data around
   Bijnor, UP — not real municipal bins. */

var KEYS = {
  pickups: "wms_pickups",
  complaints: "wms_complaints",
  points: "wms_points",
  quizAnswered: "wms_quiz_answered",
  quizBest: "wms_quiz_best",
  lang: "wms_lang"
};

var POINTS = { pickup: 20, complaint: 10, quiz: 5 };

var LEVELS = [
  { name: "Seedling 🌱", min: 0 },
  { name: "Clean Starter 🧹", min: 50 },
  { name: "Segregation Star ⭐", min: 120 },
  { name: "Green Champion 🏆", min: 250 },
  { name: "Swachh Ambassador 🇮🇳", min: 500 }
];

/* Sample bins around Bijnor, UP (approx. town centre 29.3724, 78.1358). Demo data only. */
var BINS = [
  { id: "BIN-01", name: "Nagina Road Chowk (sample)", type: "general", status: "half", lat: 29.3745, lng: 78.1330 },
  { id: "BIN-02", name: "Civil Lines Park Gate (sample)", type: "wet", status: "empty", lat: 29.3701, lng: 78.1385 },
  { id: "BIN-03", name: "Shakti Chowk Market (sample)", type: "dry", status: "full", lat: 29.3758, lng: 78.1402 },
  { id: "BIN-04", name: "Bus Stand Area (sample)", type: "general", status: "full", lat: 29.3680, lng: 78.1305 },
  { id: "BIN-05", name: "District Hospital Road (sample)", type: "hazardous", status: "half", lat: 29.3790, lng: 78.1360 },
  { id: "BIN-06", name: "College Road (sample)", type: "e-waste", status: "empty", lat: 29.3655, lng: 78.1430 },
  { id: "BIN-07", name: "Railway Station Road (sample)", type: "dry", status: "half", lat: 29.3600, lng: 78.1280 },
  { id: "BIN-08", name: "Mohalla Qazi Para (sample)", type: "wet", status: "full", lat: 29.3772, lng: 78.1295 }
];

var GUIDE = {
  en: [
    { cls: "wet", icon: "🟢", title: "Wet / Organic Waste", bin: "Green bin",
      examples: ["Leftover food & peels", "Tea leaves, coffee grounds", "Garden leaves & flowers", "Eggshells, small bones"],
      tip: "Compost it at home if you can — it becomes rich manure for plants." },
    { cls: "dry", icon: "🔵", title: "Dry / Recyclable Waste", bin: "Blue bin",
      examples: ["Paper, cardboard, newspaper", "Plastic bottles & containers (rinsed)", "Metal cans, glass bottles", "Cloth rags, rubber"],
      tip: "Keep it clean and dry — wet paper/plastic cannot be recycled." },
    { cls: "hazardous", icon: "🔴", title: "Hazardous Waste", bin: "Red bin / special collection",
      examples: ["Batteries, paint, chemicals", "Expired medicines", "Broken CFL / tube lights", "Pesticide & cleaner bottles"],
      tip: "Never mix with household waste. Hand over separately on hazardous-waste collection days." },
    { cls: "e-waste", icon: "🟣", title: "E-Waste", bin: "E-waste collection point",
      examples: ["Old phones, chargers, cables", "Dead laptops & keyboards", "Broken TVs, fridges, ACs", "Circuit boards & remotes"],
      tip: "Give to an authorised e-waste recycler — valuable metals can be recovered safely." }
  ],
  hi: [
    { cls: "wet", icon: "🟢", title: "गीला / जैविक कचरा", bin: "हरा डिब्बा (Green bin)",
      examples: ["बचा हुआ खाना व छिलके", "चाय की पत्ती, कॉफ़ी", "बगीचे के पत्ते व फूल", "अंडे के छिलके, छोटी हड्डियाँ"],
      tip: "घर पर कम्पोस्ट बना सकें तो बनाएँ — पौधों के लिए बढ़िया खाद बनती है।" },
    { cls: "dry", icon: "🔵", title: "सूखा / पुनर्चक्रण योग्य कचरा", bin: "नीला डिब्बा (Blue bin)",
      examples: ["कागज़, गत्ता, अख़बार", "प्लास्टिक बोतलें व डिब्बे (धोकर)", "धातु के डिब्बे, काँच की बोतलें", "पुराने कपड़े, रबर"],
      tip: "इसे साफ़ व सूखा रखें — गीला कागज़/प्लास्टिक रीसायकल नहीं होता।" },
    { cls: "hazardous", icon: "🔴", title: "हानिकारक कचरा", bin: "लाल डिब्बा / विशेष संग्रह",
      examples: ["बैटरियाँ, पेंट, केमिकल", "समाप्ति तिथि पार दवाइयाँ", "टूटी CFL / ट्यूब लाइट", "कीटनाशक व क्लीनर की बोतलें"],
      tip: "घरेलू कचरे में कभी न मिलाएँ। हानिकारक कचरा संग्रह के दिन अलग से दें।" },
    { cls: "e-waste", icon: "🟣", title: "ई-कचरा (इलेक्ट्रॉनिक कचरा)", bin: "ई-कचरा संग्रह केंद्र",
      examples: ["पुराने फ़ोन, चार्जर, केबल", "खराब लैपटॉप व कीबोर्ड", "टूटे TV, फ्रिज, AC", "सर्किट बोर्ड व रिमोट"],
      tip: "अधिकृत ई-कचरा रीसायकलर को दें — कीमती धातुएँ सुरक्षित रूप से निकाली जा सकती हैं।" }
  ]
};

var QUIZ = [
  { q: { en: "Banana peels and leftover dal go in which bin?", hi: "केले के छिलके और बची हुई दाल किस डिब्बे में जाएँगे?" },
    options: ["wet", "dry", "hazardous", "e-waste"], answer: "wet" },
  { q: { en: "An old newspaper and cardboard box?", hi: "पुराना अख़बार और गत्ते का डिब्बा?" },
    options: ["wet", "dry", "hazardous", "e-waste"], answer: "dry" },
  { q: { en: "Dead AA batteries and expired medicine?", hi: "ख़त्म AA बैटरियाँ और एक्सपायर दवाई?" },
    options: ["wet", "dry", "hazardous", "e-waste"], answer: "hazardous" },
  { q: { en: "A broken phone charger and old mobile?", hi: "टूटा फ़ोन चार्जर और पुराना मोबाइल?" },
    options: ["wet", "dry", "hazardous", "e-waste"], answer: "e-waste" },
  { q: { en: "Rinsed plastic water bottle?", hi: "धोई हुई प्लास्टिक पानी की बोतल?" },
    options: ["wet", "dry", "hazardous", "e-waste"], answer: "dry" }
];

var TYPE_LABEL = { wet: "Wet", dry: "Dry", hazardous: "Hazardous", "e-waste": "E-waste", general: "General", bulk: "Bulk" };
var STATUS_LABEL = { empty: "Empty", half: "Half full", full: "Full — needs pickup" };

/* ---------- storage helpers ---------- */
function load(key, fallback) {
  try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch (e) { return fallback; }
}
function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ } }
function getPoints() { return load(KEYS.points, 0) || 0; }
function addPoints(n) { save(KEYS.points, Math.max(0, getPoints() + n)); renderDashboard(); renderLevels(); }
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function levelFor(points) {
  var cur = LEVELS[0], next = null;
  for (var i = 0; i < LEVELS.length; i++) {
    if (points >= LEVELS[i].min) { cur = LEVELS[i]; next = LEVELS[i + 1] || null; }
  }
  return { current: cur, next: next };
}

/* ---------- distance / nearest-bin helpers ---------- */
var BIJNOR_CENTRE = { lat: 29.3724, lng: 78.1358 };
var userLoc = null;   // {lat,lng} once the user shares location; null = town centre
function haversineKm(aLat, aLng, bLat, bLng) {
  var R = 6371, dLat = (bLat - aLat) * Math.PI / 180, dLng = (bLng - aLng) * Math.PI / 180;
  var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(aLat * Math.PI / 180) * Math.cos(bLat * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}
function fmtDist(km) { return km < 1 ? Math.round(km * 1000) + " m" : km.toFixed(1) + " km"; }
/* Bins of `filter` type, nearest first from `from` (default Bijnor centre).
   Full bins sink below equally-near available ones only via the hide-full
   toggle in the UI; ordering itself stays purely by distance. */
function binsByDistance(filter, hideFull, from) {
  var origin = from || userLoc || BIJNOR_CENTRE;
  return BINS.filter(function (b) {
    return (filter === "all" || b.type === filter) && (!hideFull || b.status !== "full");
  }).map(function (b) {
    return Object.assign({}, b, { distKm: haversineKm(origin.lat, origin.lng, b.lat, b.lng) });
  }).sort(function (x, y) { return x.distKm - y.distKm; });
}
function normText(t) { return String(t || "").trim().toLowerCase().replace(/\s+/g, " "); }
function normPhone(t) {
  var digits = String(t || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.indexOf("91") === 0) digits = digits.slice(2);
  if (digits.length === 11 && digits.charAt(0) === "0") digits = digits.slice(1);
  return digits;
}
function isDuplicatePickup(list, d) {
  var phone = normPhone(d.phone);
  return list.some(function (p) {
    return normPhone(p.phone) === phone &&
      p.wasteType === d.wasteType && p.date === d.date && p.timeSlot === d.timeSlot;
  });
}
function isDuplicateComplaint(list, d) {
  return list.some(function (c) {
    return c.category === d.category && normText(c.location) === normText(d.location) &&
      normText(c.description) === normText(d.description);
  });
}

/* ---------- dashboard / levels ---------- */
function renderDashboard() {
  var pickups = load(KEYS.pickups, []), complaints = load(KEYS.complaints, []);
  var points = getPoints(), lv = levelFor(points);
  document.getElementById("stat-pickups").textContent = pickups.length;
  document.getElementById("stat-complaints").textContent = complaints.length;
  document.getElementById("stat-points").textContent = points;
  document.getElementById("stat-level").textContent = lv.current.name;
  document.getElementById("stat-bins-alert").textContent = BINS.filter(function (b) { return b.status === "full"; }).length;
  var best = load(KEYS.quizBest, null);
  document.getElementById("stat-quiz").textContent = best === null ? "—" : best + "/" + QUIZ.length;
  var bar = document.getElementById("level-progress"), note = document.getElementById("level-next");
  if (lv.next) {
    var span = lv.next.min - lv.current.min, done = points - lv.current.min;
    bar.style.width = Math.min(100, Math.round((done / span) * 100)) + "%";
    note.textContent = (lv.next.min - points) + " more points to reach " + lv.next.name;
  } else {
    bar.style.width = "100%";
    note.textContent = "Top level reached — keep it up! 🎉";
  }
}
function renderLevels() {
  var points = getPoints(), cur = levelFor(points).current;
  document.getElementById("levels-list").innerHTML = LEVELS.map(function (l) {
    return '<div class="level-row' + (l === cur ? " current" : "") + '"><span>' + esc(l.name) +
      (l === cur ? " ← you" : "") + "</span><span>" + l.min + "+ points</span></div>";
  }).join("");
}

/* ---------- API post with graceful offline fallback ---------- */
function postJSON(url, payload) {
  if (!window.fetch) return Promise.reject(new Error("fetch unavailable"));
  var controller = window.AbortController ? new AbortController() : null;
  var timer = controller ? setTimeout(function () { controller.abort(); }, 10000) : null;
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: controller ? controller.signal : undefined
  }).then(function (res) { if (timer) clearTimeout(timer); return res; },
          function (err) { if (timer) clearTimeout(timer); throw err; }).then(function (res) {
    return res.json().catch(function () { return {}; }).then(function (body) {
      if (!res.ok) {
        var err = new Error((body && body.errors && body.errors.join("; ")) || ("Server returned " + res.status));
        err.serverErrors = (body && body.errors) || null;
        throw err;
      }
      return body;
    });
  });
}

/* ---------- pickup ---------- */
var LIST_RENDER_CAP = 20;
function renderPickups() {
  var list = load(KEYS.pickups, []), el = document.getElementById("pickup-list");
  if (!list.length) { el.innerHTML = '<li class="muted">None yet.</li>'; return; }
  var shown = list.slice().reverse().slice(0, LIST_RENDER_CAP);
  el.innerHTML = shown.map(function (p) {
    return "<li><span class=\"badge " + esc(p.wasteType) + '">' + esc(TYPE_LABEL[p.wasteType] || p.wasteType) +
      "</span> <strong>" + esc(p.date) + "</strong> · " + esc(p.timeSlot) + " · " + esc(p.quantity || 1) +
      " bag(s)<br>" + esc(p.address) + ' <span class="muted">(' + esc(p.id) + ", " +
      (p.serverStored ? "saved to database ✓" : p.serverValidated ? "saved in this browser only (no database connected)" : "saved locally (offline)") + ')</span> ' +
      '<button type="button" class="cancel-btn" data-cancel-pickup="' + esc(p.id) + '">Cancel pickup</button></li>';
  }).join("") + (list.length > LIST_RENDER_CAP
    ? '<li class="muted">Showing latest ' + LIST_RENDER_CAP + ' of ' + list.length + ' pickups.</li>' : "");
}

function validatePickupClient(d) {
  var errors = [];
  if (!d.name || d.name.trim().length < 2) errors.push("Please enter your name.");
  if (d.name && d.name.length > 80) errors.push("Name must be at most 80 characters.");
  if (d.address && d.address.length > 300) errors.push("Address must be at most 300 characters.");
  if (!/^(\+91)?[6-9]\d{9}$/.test((d.phone || "").replace(/[\s-]/g, ""))) errors.push("Enter a valid 10-digit Indian mobile number.");
  if (!d.address || d.address.trim().length < 8) errors.push("Please enter a fuller pickup address.");
  if (["wet", "dry", "hazardous", "e-waste", "bulk"].indexOf(d.wasteType) === -1) errors.push("Select a waste type.");
  if (!d.date) errors.push("Pick a date.");
  else {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var parts = String(d.date).split("-").map(Number);
    var when = new Date(parts[0], parts[1] - 1, parts[2]);
    if (parts.length !== 3 || when.getFullYear() !== parts[0] || when.getMonth() !== parts[1] - 1 || when.getDate() !== parts[2])
      errors.push("Pick a valid calendar date.");
    else if (when < today) errors.push("Date cannot be in the past.");
    else if (when - today > 90 * 86400000) errors.push("Date must be within the next 90 days.");
  }
  var q = Number(d.quantity);
  if (!Number.isInteger(q) || q < 1 || q > 50) errors.push("Quantity must be a whole number of bags between 1 and 50.");
  if (["07:00-09:00", "09:00-11:00", "16:00-18:00"].indexOf(d.timeSlot) === -1) errors.push("Select a time slot.");
  return errors;
}

function onPickupSubmit(ev) {
  ev.preventDefault();
  var form = ev.target, msg = document.getElementById("pickup-msg");
  var d = {
    name: form.name.value.trim(), phone: form.phone.value.trim(),
    address: form.address.value.trim(), wasteType: form.wasteType.value,
    date: form.date.value, timeSlot: form.timeSlot.value,
    quantity: form.quantity.value === "" ? 1 : Number(form.quantity.value)
  };
  var errors = validatePickupClient(d);
  if (errors.length) { msg.className = "form-msg err"; msg.textContent = errors.join(" "); return; }
  if (isDuplicatePickup(load(KEYS.pickups, []), d)) {
    msg.className = "form-msg err";
    msg.textContent = "⚠️ You already scheduled this exact pickup (same phone, waste type, date & slot) — no duplicate created and no extra points. Change the date/slot, or cancel the earlier one below first.";
    return;
  }

  var record = Object.assign({}, d, {
    id: "PKP-" + Date.now().toString(36).toUpperCase(),
    createdAt: new Date().toISOString(), serverValidated: false
  });
  msg.className = "form-msg"; msg.textContent = "Saving… (validating with server)";
  var btn = form.querySelector('button[type="submit"]');
  if (btn) btn.disabled = true;

  postJSON("/api/pickup", d).then(function (body) {
    record.serverValidated = true;
    record.serverStored = Boolean(body && body.stored);
    if (body && body.id) record.id = body.id;
    if (body && body.duplicate) {
      msg.className = "form-msg err";
      msg.textContent = "⚠️ This exact pickup is already saved in the database (id " + record.id + ") — no duplicate created and no extra points.";
      return;
    }
    finishPickup(record, form, msg, record.serverStored
      ? "✅ Pickup saved to the database (id " + record.id + "). +20 points!"
      : "✅ Pickup saved in this browser only — no database is connected yet (sample/demo mode, id " + record.id + "). +20 points!");
  }).catch(function (err) {
    if (err && err.serverErrors) {
      msg.className = "form-msg err";
      msg.textContent = "Server validation: " + err.serverErrors.join(" ");
      if (btn) btn.disabled = false;
      return;
    }
    finishPickup(record, form, msg,
      "✅ Pickup saved in this browser only (offline — API not reachable, not saved on a server). +20 points!");
  }).then(function () { if (btn) btn.disabled = false; });
}
function finishPickup(record, form, msg, text) {
  var list = load(KEYS.pickups, []); list.push(record); save(KEYS.pickups, list);
  addPoints(POINTS.pickup);
  renderPickups(); renderDashboard();
  form.reset(); form.quantity.value = 1;
  msg.className = "form-msg ok"; msg.textContent = text;
}

/* ---------- complaint ---------- */
function renderComplaints() {
  var list = load(KEYS.complaints, []), el = document.getElementById("complaint-list");
  if (!list.length) { el.innerHTML = '<li class="muted">None yet.</li>'; return; }
  var shown = list.slice().reverse().slice(0, LIST_RENDER_CAP);
  el.innerHTML = shown.map(function (c) {
    return "<li><strong>" + esc(c.category.replace(/-/g, " ")) + "</strong> · " + esc(c.location) +
      "<br>" + esc(c.description) + ' <span class="muted">(' + esc(c.id) + ", " +
      (c.serverStored ? "saved to database ✓" : c.serverValidated ? "saved in this browser only (no database connected)" : "saved locally (offline)") + ')</span> ' +
      '<button type="button" class="cancel-btn" data-cancel-complaint="' + esc(c.id) + '">Withdraw report</button></li>';
  }).join("") + (list.length > LIST_RENDER_CAP
    ? '<li class="muted">Showing latest ' + LIST_RENDER_CAP + ' of ' + list.length + ' reports.</li>' : "");
}
function onComplaintSubmit(ev) {
  ev.preventDefault();
  var form = ev.target, msg = document.getElementById("complaint-msg");
  var d = {
    name: form.name.value.trim(), category: form.category.value,
    location: form.location.value.trim(), description: form.description.value.trim()
  };
  var errors = [];
  if (["overflowing-bin", "missed-pickup", "illegal-dumping", "littering", "other"].indexOf(d.category) === -1) errors.push("Select a category.");
  if (d.location.length < 4) errors.push("Enter the location.");
  if (d.location.length > 200) errors.push("Location must be at most 200 characters.");
  if (d.name && d.name.length > 80) errors.push("Name must be at most 80 characters.");
  if (d.description.length < 10) errors.push("Description must be at least 10 characters.");
  if (d.description.length > 1000) errors.push("Description must be at most 1000 characters.");
  if (errors.length) { msg.className = "form-msg err"; msg.textContent = errors.join(" "); return; }
  if (isDuplicateComplaint(load(KEYS.complaints, []), d)) {
    msg.className = "form-msg err";
    msg.textContent = "⚠️ This exact report is already filed — no duplicate created and no extra points. Edit the description if this is a new occurrence.";
    return;
  }

  var record = Object.assign({}, d, {
    id: "CMP-" + Date.now().toString(36).toUpperCase(),
    createdAt: new Date().toISOString(), serverValidated: false
  });
  msg.className = "form-msg"; msg.textContent = "Submitting… (validating with server)";
  var btn = form.querySelector('button[type="submit"]');
  if (btn) btn.disabled = true;
  postJSON("/api/complaint", d).then(function (body) {
    record.serverValidated = true;
    record.serverStored = Boolean(body && body.stored);
    if (body && body.id) record.id = body.id;
    if (body && body.duplicate) {
      msg.className = "form-msg err";
      msg.textContent = "⚠️ This exact report is already saved in the database (id " + record.id + ") — no duplicate created and no extra points.";
      return;
    }
    finishComplaint(record, form, msg, record.serverStored
      ? "✅ Report saved to the database (id " + record.id + "). +10 points!"
      : "✅ Report saved in this browser only — no database is connected yet (sample/demo mode, id " + record.id + "). +10 points!");
  }).catch(function (err) {
    if (err && err.serverErrors) {
      msg.className = "form-msg err";
      msg.textContent = "Server validation: " + err.serverErrors.join(" ");
      if (btn) btn.disabled = false;
      return;
    }
    finishComplaint(record, form, msg,
      "✅ Report saved in this browser only (offline — API not reachable, not saved on a server). +10 points!");
  }).then(function () { if (btn) btn.disabled = false; });
}
function finishComplaint(record, form, msg, text) {
  var list = load(KEYS.complaints, []); list.push(record); save(KEYS.complaints, list);
  addPoints(POINTS.complaint);
  renderComplaints(); renderDashboard();
  form.reset();
  msg.className = "form-msg ok"; msg.textContent = text;
}

/* ---------- bin map + list ---------- */
var map = null, markers = [];
function currentBinFilter() {
  var sel = document.getElementById("bin-filter"), hide = document.getElementById("hide-full");
  return { type: sel ? sel.value : "all", hideFull: !!(hide && hide.checked) };
}
function renderBinList(filter, hideFull) {
  if (filter === undefined) { var f = currentBinFilter(); filter = f.type; hideFull = f.hideFull; }
  var bins = binsByDistance(filter, hideFull);
  var fromLabel = userLoc ? "from your location" : "from Bijnor town centre";
  document.getElementById("bin-list").innerHTML = bins.length ? bins.map(function (b, i) {
    return "<li>" + (i === 0 ? "📍 <strong>Nearest:</strong> " : "") +
      "<span class=\"badge " + b.type + '">' + TYPE_LABEL[b.type] + '</span> <strong>' +
      esc(b.name) + '</strong> <span class="badge status-' + b.status + '">' + STATUS_LABEL[b.status] +
      '</span> <span class="muted">' + b.id + " · " + fmtDist(b.distKm) + " " + fromLabel + "</span></li>";
  }).join("") : '<li class="muted">No sample bins match — try another type or untick “hide full bins”.</li>';
  return bins;
}
function renderMarkers(filter, hideFull) {
  if (filter === undefined) { var f = currentBinFilter(); filter = f.type; hideFull = f.hideFull; }
  if (!map || !window.L) return;
  markers.forEach(function (m) { map.removeLayer(m); });
  markers = [];
  binsByDistance(filter, hideFull).forEach(function (b) {
    var m = window.L.marker([b.lat, b.lng]).addTo(map)
      .bindPopup("<strong>" + esc(b.name) + "</strong><br>Type: " + TYPE_LABEL[b.type] +
        "<br>Status: " + STATUS_LABEL[b.status] + "<br>Distance: " + fmtDist(b.distKm) + "<br><em>Sample/demo bin</em>");
    markers.push(m);
  });
}
function initMap() {
  var fallback = document.getElementById("map-fallback");
  if (!window.L) { fallback.hidden = false; document.getElementById("map").style.display = "none"; return; }
  try {
    map = window.L.map("map").setView([29.3724, 78.1358], 14); // Bijnor, UP
    var tiles = window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    });
    var tileErrors = 0;
    tiles.on("tileerror", function () {
      tileErrors += 1;
      if (tileErrors >= 4) fallback.hidden = false; // list below remains the fallback
    });
    tiles.addTo(map);
    renderMarkers("all");
  } catch (e) {
    fallback.hidden = false;
  }
}

/* ---------- guide + quiz ---------- */
var currentLang = load(KEYS.lang, "en") === "hi" ? "hi" : "en";
function renderGuide() {
  document.getElementById("lang-en").classList.toggle("active", currentLang === "en");
  document.getElementById("lang-hi").classList.toggle("active", currentLang === "hi");
  document.getElementById("guide-cards").innerHTML = GUIDE[currentLang].map(function (g) {
    return '<article class="guide-card ' + g.cls + '"><h3>' + g.icon + " " + esc(g.title) +
      '</h3><p><strong>' + esc(g.bin) + "</strong></p><ul>" +
      g.examples.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") +
      "</ul><p>💡 " + esc(g.tip) + "</p></article>";
  }).join("");
  renderQuiz();
}
function renderQuiz() {
  var answered = load(KEYS.quizAnswered, {});
  document.getElementById("quiz").innerHTML = QUIZ.map(function (item, qi) {
    var done = answered[qi];
    var opts = item.options.map(function (opt) {
      var cls = "";
      if (done) cls = opt === item.answer ? "correct" : (opt === done.picked ? "wrong" : "");
      return '<button type="button" class="' + cls + '" data-q="' + qi + '" data-opt="' + opt + '"' +
        (done ? " disabled" : "") + ">" + TYPE_LABEL[opt] + "</button>";
    }).join("");
    return '<div class="quiz-q"><p>' + (qi + 1) + ". " + esc(item.q[currentLang]) + '</p><div class="quiz-opts">' + opts + "</div></div>";
  }).join("");
  Array.prototype.forEach.call(document.querySelectorAll("#quiz button[data-q]"), function (btn) {
    btn.addEventListener("click", function () { answerQuiz(Number(btn.dataset.q), btn.dataset.opt); });
  });
}
function answerQuiz(qi, picked) {
  var answered = load(KEYS.quizAnswered, {});
  if (answered[qi]) return;
  var correct = picked === QUIZ[qi].answer;
  answered[qi] = { picked: picked, correct: correct };
  save(KEYS.quizAnswered, answered);
  var score = Object.keys(answered).filter(function (k) { return answered[k].correct; }).length;
  var best = load(KEYS.quizBest, 0) || 0;
  if (score > best) save(KEYS.quizBest, score);
  var msg = document.getElementById("quiz-msg");
  if (correct) { addPoints(POINTS.quiz); msg.className = "form-msg ok"; msg.textContent = "✅ Correct! +5 points."; }
  else { msg.className = "form-msg err"; msg.textContent = "❌ Not quite — correct bin: " + TYPE_LABEL[QUIZ[qi].answer] + "."; }
  renderQuiz(); renderDashboard();
}

/* ---------- storage status banner ---------- */
function refreshStorageBanner() {
  var banner = document.getElementById("storage-banner");
  if (!banner || !window.fetch) return;
  fetch("/api/health").then(function (r) { return r.json(); }).then(function (h) {
    if (h && h.databaseConnected) {
      banner.innerHTML = "<strong>Sample bins:</strong> bin locations are sample data around Bijnor, UP. " +
        "Pickup &amp; complaint requests are <strong>saved to the database</strong> and mirrored in your browser. " +
        "No municipal collection service is connected yet.";
    }
  }).catch(function () { /* keep the honest default banner */ });
}

/* ---------- init ---------- */
if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", function () {
  var dateInput = document.querySelector('#pickup-form input[name="date"]');
  if (dateInput) dateInput.min = new Date().toISOString().slice(0, 10);
  document.getElementById("pickup-form").addEventListener("submit", onPickupSubmit);
  document.getElementById("complaint-form").addEventListener("submit", onComplaintSubmit);
  document.getElementById("bin-filter").addEventListener("change", function () {
    renderBinList(); renderMarkers();
  });
  var hideFullEl = document.getElementById("hide-full");
  if (hideFullEl) hideFullEl.addEventListener("change", function () { renderBinList(); renderMarkers(); });
  var locateBtn = document.getElementById("locate-btn"), locateMsg = document.getElementById("locate-msg");
  if (locateBtn) locateBtn.addEventListener("click", function () {
    if (!navigator.geolocation) {
      locateMsg.textContent = "Location is not available in this browser — distances stay from Bijnor town centre.";
      return;
    }
    locateBtn.disabled = true; locateMsg.textContent = "Finding your location…";
    navigator.geolocation.getCurrentPosition(function (pos) {
      userLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      locateBtn.disabled = false;
      locateMsg.textContent = "📍 Sorted nearest-first from your location (used only in this tab, never sent anywhere).";
      renderBinList(); renderMarkers();
      if (map && window.L) map.setView([userLoc.lat, userLoc.lng], 14);
    }, function () {
      locateBtn.disabled = false;
      locateMsg.textContent = "Location permission denied/unavailable — distances stay from Bijnor town centre. The list below still works.";
    }, { timeout: 10000, maximumAge: 300000 });
  });
  document.addEventListener("click", function (ev) {
    var pk = ev.target.closest ? ev.target.closest("[data-cancel-pickup]") : null;
    var cm = ev.target.closest ? ev.target.closest("[data-cancel-complaint]") : null;
    if (pk) {
      var list = load(KEYS.pickups, []).filter(function (x) { return x.id !== pk.dataset.cancelPickup; });
      save(KEYS.pickups, list); addPoints(-POINTS.pickup); renderPickups(); renderDashboard();
      var m = document.getElementById("pickup-msg");
      m.className = "form-msg"; m.textContent = "Pickup cancelled (−20 points). You can schedule a new one anytime.";
    }
    if (cm) {
      var clist = load(KEYS.complaints, []).filter(function (x) { return x.id !== cm.dataset.cancelComplaint; });
      save(KEYS.complaints, clist); addPoints(-POINTS.complaint); renderComplaints(); renderDashboard();
      var cmMsg = document.getElementById("complaint-msg");
      cmMsg.className = "form-msg"; cmMsg.textContent = "Report withdrawn (−10 points).";
    }
  });
  document.getElementById("lang-en").addEventListener("click", function () { currentLang = "en"; save(KEYS.lang, "en"); renderGuide(); });
  document.getElementById("lang-hi").addEventListener("click", function () { currentLang = "hi"; save(KEYS.lang, "hi"); renderGuide(); });
  document.getElementById("reset-data").addEventListener("click", function () {
    Object.keys(KEYS).forEach(function (k) { try { localStorage.removeItem(KEYS[k]); } catch (e) {} });
    currentLang = "en"; userLoc = null;
    renderDashboard(); renderBinList(); renderMarkers(); renderLevels(); renderPickups(); renderComplaints(); renderGuide();
  });
  renderDashboard(); renderLevels(); renderPickups(); renderComplaints();
  renderBinList(); initMap(); renderGuide(); refreshStorageBanner();
});

if (typeof module !== "undefined" && module.exports)
  module.exports = { haversineKm, fmtDist, binsByDistance, isDuplicatePickup,
    isDuplicateComplaint, validatePickupClient, BINS, BIJNOR_CENTRE };
