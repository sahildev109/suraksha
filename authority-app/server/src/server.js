import cors from "cors";
import express from "express";
import http from "http";
import { MongoClient } from "mongodb";
import { Server } from "socket.io";

const PORT = Number(process.env.PORT || 4000);
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017";
const MONGO_DB = process.env.MONGO_DB_NAME || "suraksha";

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173", "http://localhost:5174", "https://harvey-touched-pseudoeditorially.ngrok-free.dev"],
  },
});

let mongoClient;
let db;
const monitoringStateByTourist = new Map();
const sosAlertsByTouristId = new Map(); // Track SOS alerts with socket.id for sending acknowledgments
const liveTouristsById = new Map();
const DEFAULT_ZONE_CONFIG = {
  name: "Authority Controlled Zone",
  center: {
    lat: 18.975,
    lng: 72.8258,
  },
  safeRadiusM: 250,
  cautionRadiusM: 550,
  dangerRadiusM: 900,
  updatedBy: "system",
};
let currentZoneConfig = { ...DEFAULT_ZONE_CONFIG };

const BROADCAST_LEVELS = new Set(["green", "yellow", "red"]);
const BROADCASTS_COLLECTION = "authority_broadcasts";

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function getLevel(score) {
  if (score >= 0.75) return "high";
  if (score >= 0.45) return "medium";
  if (score >= 0.25) return "low";
  return "normal";
}

function buildReasons(components) {
  const reasons = [];
  if (components.inactivity >= 0.45) reasons.push("prolonged inactivity");
  if (components.deviation >= 0.45) reasons.push("route deviation");
  if (components.missingCheckin >= 0.45) reasons.push("missing telemetry check-in");
  if (components.speedAnomaly >= 0.45) reasons.push("abnormal speed pattern");
  if (reasons.length === 0) reasons.push("early weak anomaly signal");
  return reasons;
}

function evaluateRisk(prevState, payload, nowMs) {
  const lat = Number(payload.lat);
  const lng = Number(payload.lng);
  const expectedLat = Number(payload.expectedLat ?? lat);
  const expectedLng = Number(payload.expectedLng ?? lng);

  const hasPrev = Boolean(prevState && Number.isFinite(prevState.lastLat) && Number.isFinite(prevState.lastLng));
  const distanceFromPrev = hasPrev ? haversineMeters(prevState.lastLat, prevState.lastLng, lat, lng) : 0;
  const secondsSincePrev = hasPrev ? Math.max((nowMs - prevState.lastPingAt) / 1000, 1) : 1;
  const speedMps = distanceFromPrev / secondsSincePrev;

  const movedEnough = distanceFromPrev > 8;
  const lastMovementAt = movedEnough ? nowMs : prevState?.lastMovementAt || nowMs;
  const inactivitySec = (nowMs - lastMovementAt) / 1000;

  const deviationM = haversineMeters(lat, lng, expectedLat, expectedLng);
  const gapSec = hasPrev ? (nowMs - prevState.lastPingAt) / 1000 : 0;

  const inactivityScore = clamp((inactivitySec - 45) / 120, 0, 1);
  const deviationScore = clamp((deviationM - 80) / 300, 0, 1);
  const missingScore = clamp((gapSec - 10) / 18, 0, 1);
  const speedScore = clamp((Math.abs(speedMps - 1.4) - 1.2) / 2.2, 0, 1);

  const score =
    0.35 * inactivityScore +
    0.30 * deviationScore +
    0.20 * missingScore +
    0.15 * speedScore;

  const level = getLevel(score);
  const components = {
    inactivity: Number(inactivityScore.toFixed(3)),
    deviation: Number(deviationScore.toFixed(3)),
    missingCheckin: Number(missingScore.toFixed(3)),
    speedAnomaly: Number(speedScore.toFixed(3)),
  };

  return {
    score: Number(score.toFixed(3)),
    level,
    components,
    reasons: buildReasons(components),
    derived: {
      speedMps: Number(speedMps.toFixed(3)),
      inactivitySec: Number(inactivitySec.toFixed(1)),
      deviationM: Number(deviationM.toFixed(1)),
      checkinGapSec: Number(gapSec.toFixed(1)),
    },
    nextState: {
      lastLat: lat,
      lastLng: lng,
      lastPingAt: nowMs,
      lastMovementAt,
      lastLevel: level,
      lastAlertAt: prevState?.lastAlertAt || 0,
    },
  };
}

function shouldEmitPredictiveAlert(level, score, prevState, nowMs) {
  if (level === "normal") return false;
  if (!prevState) return true;
  if (level !== prevState.lastLevel) return true;

  const secondsSinceLastAlert = (nowMs - (prevState.lastAlertAt || 0)) / 1000;
  if (level === "high") return secondsSinceLastAlert > 15;
  if (level === "medium") return secondsSinceLastAlert > 30;
  return score >= 0.35 && secondsSinceLastAlert > 45;
}

function normalizeZoneConfig(input = {}) {
  const center = input.center || {};
  const rawLat = Number(center.lat ?? input.lat);
  const rawLng = Number(center.lng ?? input.lng);
  const lat = Number.isFinite(rawLat)
    ? rawLat
    : DEFAULT_ZONE_CONFIG.center.lat;
  const lng = Number.isFinite(rawLng)
    ? rawLng
    : DEFAULT_ZONE_CONFIG.center.lng;
  const safeInput = Number(input.safeRadiusM ?? input.safeRadius);
  const safeRadiusM = clamp(Number.isFinite(safeInput) ? safeInput : DEFAULT_ZONE_CONFIG.safeRadiusM, 50, 1500);
  const cautionInput = Number(input.cautionRadiusM ?? input.cautionRadius);
  const cautionRadiusM = clamp(
    Number.isFinite(cautionInput) ? cautionInput : DEFAULT_ZONE_CONFIG.cautionRadiusM,
    safeRadiusM + 25,
    2500,
  );
  const dangerInput = Number(input.dangerRadiusM ?? input.dangerRadius);
  const dangerRadiusM = clamp(
    Number.isFinite(dangerInput) ? dangerInput : DEFAULT_ZONE_CONFIG.dangerRadiusM,
    cautionRadiusM + 25,
    5000,
  );

  return {
    name: String(input.name || DEFAULT_ZONE_CONFIG.name),
    center: {
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
    },
    safeRadiusM: Number(safeRadiusM.toFixed(0)),
    cautionRadiusM: Number(cautionRadiusM.toFixed(0)),
    dangerRadiusM: Number(dangerRadiusM.toFixed(0)),
    updatedBy: String(input.updatedBy || DEFAULT_ZONE_CONFIG.updatedBy || "system"),
    updatedAt: input.updatedAt ? new Date(input.updatedAt) : new Date(),
  };
}

function serializeZoneConfig(zoneConfig) {
  return {
    ...zoneConfig,
    updatedAt: zoneConfig.updatedAt instanceof Date ? zoneConfig.updatedAt.toISOString() : zoneConfig.updatedAt,
  };
}

function classifyTouristLocation(lat, lng, emergency = false) {
  const safeLat = Number(lat);
  const safeLng = Number(lng);
  const centerLat = Number(currentZoneConfig.center.lat);
  const centerLng = Number(currentZoneConfig.center.lng);
  const distance = haversineMeters(centerLat, centerLng, safeLat, safeLng);

  if (emergency) {
    return {
      status: "SOS",
      zone: "Critical",
      distance,
      location: `${safeLat.toFixed(4)}, ${safeLng.toFixed(4)} (${distance.toFixed(0)}m from center)`,
    };
  }

  const status = distance <= currentZoneConfig.safeRadiusM ? "Safe" : "Caution";

  return {
    status,
    zone: status,
    distance,
    location: `${safeLat.toFixed(4)}, ${safeLng.toFixed(4)} (${distance.toFixed(0)}m from center)`,
  };
}

function normalizeBroadcastMessage(input = {}) {
  const level = String(input.level || "green").toLowerCase();
  const safeLevel = BROADCAST_LEVELS.has(level) ? level : "green";
  const title = String(input.title || input.message || "Authority Broadcast").trim().slice(0, 80);
  const message = String(input.message || "").trim().slice(0, 280);

  return {
    level: safeLevel,
    title: title || "Authority Broadcast",
    message: message || "No message provided.",
    sentBy: String(input.sentBy || "authority").trim().slice(0, 80),
    sentAt: input.sentAt ? new Date(input.sentAt).toISOString() : new Date().toISOString(),
  };
}

function toBroadcastResponse(doc) {
  const sentAtIso =
    doc?.sentAtIso ||
    (doc?.sentAt instanceof Date
      ? doc.sentAt.toISOString()
      : typeof doc?.sentAt === "string"
        ? doc.sentAt
        : new Date().toISOString());

  return {
    id: doc?._id ? String(doc._id) : undefined,
    level: String(doc?.level || "green"),
    title: String(doc?.title || "Authority Broadcast"),
    message: String(doc?.message || ""),
    sentBy: String(doc?.sentBy || "authority"),
    sentAt: sentAtIso,
  };
}

async function persistBroadcastMessage(input = {}) {
  if (!db) {
    throw new Error("MongoDB not initialized");
  }

  const normalized = normalizeBroadcastMessage(input);
  const sentAt = new Date(normalized.sentAt);
  const sentAtIso = Number.isNaN(sentAt.getTime()) ? new Date().toISOString() : sentAt.toISOString();
  const sentAtDate = Number.isNaN(sentAt.getTime()) ? new Date(sentAtIso) : sentAt;

  const insertDoc = {
    level: normalized.level,
    title: normalized.title,
    message: normalized.message,
    sentBy: normalized.sentBy,
    sentAt: sentAtDate,
    sentAtIso,
    createdAt: new Date(),
  };

  const result = await db.collection(BROADCASTS_COLLECTION).insertOne(insertDoc);
  return toBroadcastResponse({ ...insertDoc, _id: result.insertedId });
}

async function persistZoneConfig(input, updatedBy = "api") {
  currentZoneConfig = normalizeZoneConfig({ ...input, updatedBy });
  await db.collection("zone_configs").insertOne(currentZoneConfig);
  const publicZoneConfig = serializeZoneConfig(currentZoneConfig);
  io.emit("ZONE_CONFIG_SYNC", publicZoneConfig);
  return publicZoneConfig;
}

async function initMongo() {
  mongoClient = new MongoClient(MONGO_URI, {
    maxPoolSize: 20,
    minPoolSize: 3,
    connectTimeoutMS: 10000,
  });

  await mongoClient.connect();
  db = mongoClient.db(MONGO_DB);

  await db.collection("predictive_telemetry").createIndexes([
    { key: { touristId: 1, observedAt: -1 }, name: "idx_tourist_observedAt" },
    { key: { scenario: 1, observedAt: -1 }, name: "idx_scenario_observedAt" },
  ]);

  await db.collection("predictive_alerts").createIndexes([
    { key: { level: 1, createdAt: -1 }, name: "idx_level_createdAt" },
    { key: { touristId: 1, createdAt: -1 }, name: "idx_tourist_createdAt" },
  ]);

  await db.collection("zone_configs").createIndexes([
    { key: { updatedAt: -1 }, name: "idx_updatedAt" },
  ]);

  await db.collection(BROADCASTS_COLLECTION).createIndexes([
    { key: { sentAt: -1 }, name: "idx_sentAt" },
    { key: { level: 1, sentAt: -1 }, name: "idx_level_sentAt" },
  ]);
}

async function loadCurrentZoneConfig() {
  const latestZoneConfig = await db
    .collection("zone_configs")
    .find({})
    .sort({ updatedAt: -1 })
    .limit(1)
    .toArray();

  if (latestZoneConfig.length > 0) {
    currentZoneConfig = normalizeZoneConfig(latestZoneConfig[0]);
    return;
  }

  await persistZoneConfig(DEFAULT_ZONE_CONFIG, "system");
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "authority-core", mongo: Boolean(db) });
});

app.get("/api/monitoring/history", async (req, res) => {
  try {
    const limit = clamp(Number(req.query.limit || 30), 1, 200);
    const rows = await db
      .collection("predictive_alerts")
      .find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();

    res.json({ ok: true, count: rows.length, rows });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message || "Failed to load history" });
  }
});

app.get("/api/monitoring/telemetry/:touristId", async (req, res) => {
  try {
    const limit = clamp(Number(req.query.limit || 50), 1, 300);
    const rows = await db
      .collection("predictive_telemetry")
      .find({ touristId: req.params.touristId })
      .sort({ observedAt: -1 })
      .limit(limit)
      .toArray();

    res.json({ ok: true, touristId: req.params.touristId, count: rows.length, rows });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message || "Failed to load telemetry" });
  }
});

app.get("/api/tourists/live", (_req, res) => {
  const tourists = Array.from(liveTouristsById.values())
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((tourist) => ({
      ...tourist,
      lastSeenAt: tourist.lastSeenAt instanceof Date ? tourist.lastSeenAt.toISOString() : tourist.lastSeenAt,
    }));

  res.json({ ok: true, count: tourists.length, tourists });
});

app.get("/api/zones/current", (_req, res) => {
  res.json({ ok: true, zoneConfig: serializeZoneConfig(currentZoneConfig) });
});

app.put("/api/zones/current", async (req, res) => {
  try {
    const zoneConfig = await persistZoneConfig(req.body || {}, req.body?.updatedBy || "authority-ui");
    res.json({ ok: true, zoneConfig });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message || "Failed to update zone config" });
  }
});

app.get("/api/broadcasts/recent", async (req, res) => {
  try {
    const limit = clamp(Number(req.query.limit || 25), 1, 200);
    const rows = await db
      .collection(BROADCASTS_COLLECTION)
      .find({})
      .sort({ sentAt: -1 })
      .limit(limit)
      .toArray();

    res.json({ ok: true, count: rows.length, rows: rows.map(toBroadcastResponse) });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message || "Failed to load broadcasts" });
  }
});

app.post("/api/broadcasts/send", async (req, res) => {
  try {
    const broadcast = await persistBroadcastMessage(req.body || {});
    io.emit("AUTHORITY_BROADCAST", broadcast);
    res.json({ ok: true, broadcast });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message || "Failed to send broadcast" });
  }
});

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);
  socket.emit("ZONE_CONFIG_SYNC", serializeZoneConfig(currentZoneConfig));

  socket.on("SOS_TRIGGERED", (data) => {
    console.log("SOS received:", data);
    
    // Track this SOS alert with the socket ID so we can send acknowledgment back
    const touristId = String(data.id);
    sosAlertsByTouristId.set(touristId, {
      socketId: socket.id,
      data: data,
      triggeredAt: Date.now(),
    });
    
    // Enhance SOS data with zone and location information
    const sosLat = Number(data.lat);
    const sosLng = Number(data.lng);
    const liveState = classifyTouristLocation(sosLat, sosLng, true);
    
    const enrichedData = {
      ...data,
      zone: liveState.zone,
      location: liveState.location,
      distance: liveState.distance,
      centerDistance: liveState.distance,
    };

    liveTouristsById.set(touristId, {
      touristId,
      name: String(data.name || data.touristName || "Tourist User"),
      phone: data.phone ? String(data.phone) : "",
      status: "SOS",
      zone: liveState.zone,
      location: liveState.location,
      lat: sosLat,
      lng: sosLng,
      lastActive: "Just now",
      lastSeenAt: new Date(),
      flag: data.flag || "",
      initials: data.initials || "",
    });

    io.emit("TOURIST_STATE_UPDATE", {
      ...liveTouristsById.get(touristId),
      lastSeenAt: liveTouristsById.get(touristId).lastSeenAt.toISOString(),
    });
    
    console.log("Emitting enriched SOS:", enrichedData);
    io.emit("NEW_SOS", enrichedData);
  });

  socket.on("TOURIST_LOCATION_UPDATE", (payload) => {
    try {
      const touristId = String(payload.touristId || payload.id || "unknown-tourist");
      const lat = Number(payload.lat);
      const lng = Number(payload.lng);

      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return;
      }

      const existing = liveTouristsById.get(touristId);
      const emergencyActive = Boolean(payload.isEmergency || payload.status === "SOS" || existing?.status === "SOS");
      const liveState = classifyTouristLocation(lat, lng, emergencyActive);

      const touristRecord = {
        touristId,
        name: String(payload.name || payload.touristName || existing?.name || "Tourist User"),
        phone: String(payload.phone || existing?.phone || ""),
        status: liveState.status,
        zone: liveState.zone,
        location: liveState.location,
        lat,
        lng,
        lastActive: "Just now",
        lastSeenAt: new Date(),
        flag: String(payload.flag || existing?.flag || ""),
        initials: String(payload.initials || existing?.initials || ""),
        isEmergency: emergencyActive,
      };

      liveTouristsById.set(touristId, touristRecord);
      io.emit("TOURIST_STATE_UPDATE", {
        ...touristRecord,
        lastSeenAt: touristRecord.lastSeenAt.toISOString(),
      });
    } catch (error) {
      console.error("Live location update failed", error);
    }
  });
    
  socket.on("disconnect", () => {
    // Clean up SOS alerts when socket disconnects
    for (const [touristId, alert] of sosAlertsByTouristId.entries()) {
      if (alert.socketId === socket.id) {
        sosAlertsByTouristId.delete(touristId);
        console.log(`Cleaned up SOS alert for tourist ${touristId}`);
      }
    }
  });

  socket.on("SOS_DISPATCH_HELP", (payload) => {
    console.log("SOS dispatch help received:", payload);
    const touristId = String(payload.touristId);
    
    // Look up the socket for this tourist
    const sosAlert = sosAlertsByTouristId.get(touristId);
    if (sosAlert) {
      // Send acknowledgment to the specific tourist's socket
      const touristSocket = io.sockets.sockets.get(sosAlert.socketId);
      if (touristSocket) {
        touristSocket.emit("SOS_ACKNOWLEDGED", {
          touristId: touristId,
          touristName: payload.touristName,
          message: "Help is on the way! Emergency services have been dispatched to your location.",
          dispatchedAt: payload.dispatchedAt,
        });
        console.log(`Sent acknowledgment to tourist ${touristId} on socket ${sosAlert.socketId}`);
      }
    } else {
      console.log(`No active SOS found for tourist ${touristId}`);
    }
  });

  socket.on("ZONE_CONFIG_UPDATE", async (payload) => {
    try {
      const zoneConfig = await persistZoneConfig(payload || {}, socket.id);
      socket.emit("ZONE_CONFIG_SYNC_ACK", zoneConfig);
    } catch (error) {
      socket.emit("ZONE_CONFIG_ERROR", {
        message: error.message || "Failed to update zones",
      });
    }
  });

  socket.on("AUTHORITY_BROADCAST_SEND", (payload) => {
    (async () => {
      try {
        const broadcast = await persistBroadcastMessage(payload || {});
        io.emit("AUTHORITY_BROADCAST", broadcast);
        socket.emit("AUTHORITY_BROADCAST_ACK", broadcast);
      } catch (error) {
        socket.emit("AUTHORITY_BROADCAST_ERROR", {
          message: error.message || "Failed to send broadcast",
        });
      }
    })();
  });

  socket.on("SIMULATION_TELEMETRY", async (payload) => {
    try {
      const touristId = String(payload.touristId || "demo-tourist");
      const nowMs = Date.now();
      const prevState = monitoringStateByTourist.get(touristId);
      const risk = evaluateRisk(prevState, payload, nowMs);

      const observedAt = new Date(nowMs);
      const telemetryRecord = {
        touristId,
        touristName: payload.touristName || "Unknown",
        scenario: payload.scenario || "normal",
        lat: Number(payload.lat),
        lng: Number(payload.lng),
        expectedLat: Number(payload.expectedLat ?? payload.lat),
        expectedLng: Number(payload.expectedLng ?? payload.lng),
        riskScore: risk.score,
        level: risk.level,
        components: risk.components,
        derived: risk.derived,
        reasons: risk.reasons,
        observedAt,
      };

      await db.collection("predictive_telemetry").insertOne(telemetryRecord);

      const emitAlert = shouldEmitPredictiveAlert(risk.level, risk.score, prevState, nowMs);

      if (emitAlert) {
        const alertEvent = {
          touristId,
          touristName: payload.touristName || "Unknown",
          scenario: payload.scenario || "normal",
          riskScore: risk.score,
          level: risk.level,
          reasons: risk.reasons,
          components: risk.components,
          derived: risk.derived,
          location: { lat: Number(payload.lat), lng: Number(payload.lng) },
          createdAt: observedAt,
        };

        await db.collection("predictive_alerts").insertOne(alertEvent);
        io.emit("PREDICTIVE_ALERT", alertEvent);
        risk.nextState.lastAlertAt = nowMs;
      }

      const status =
        payload.scenario === "distress" || risk.level === "high"
          ? "SOS"
          : risk.level === "medium"
            ? "Caution"
            : "Safe";

      const touristRecord = {
        touristId,
        name: String(payload.touristName || payload.name || "Tourist User"),
        phone: String(payload.phone || ""),
        status,
        zone: status === "SOS" ? "Critical" : status,
        location: `${Number(payload.lat).toFixed(4)}, ${Number(payload.lng).toFixed(4)}`,
        lat: Number(payload.lat),
        lng: Number(payload.lng),
        lastActive: "Just now",
        lastSeenAt: new Date(),
        flag: String(payload.flag || ""),
        initials: String(payload.initials || ""),
        scenario: String(payload.scenario || "normal"),
        riskScore: risk.score,
        riskLevel: risk.level,
      };

      liveTouristsById.set(touristId, touristRecord);
      io.emit("TOURIST_STATE_UPDATE", {
        ...touristRecord,
        lastSeenAt: touristRecord.lastSeenAt.toISOString(),
      });

      monitoringStateByTourist.set(touristId, risk.nextState);
    } catch (error) {
      console.error("Telemetry processing failed", error);
      socket.emit("PREDICTIVE_ALERT_ERROR", {
        message: error.message || "Failed to process telemetry",
      });
    }
  });
});

initMongo()
  .then(() => loadCurrentZoneConfig())
  .then(() => {
    server.listen(PORT, () => {
      console.log(`Socket/API server running on port ${PORT}`);
      console.log(`Mongo connected at ${MONGO_URI} db=${MONGO_DB}`);
    });
  })
  .catch((error) => {
    console.error("Failed to initialize authority server", error);
    process.exit(1);
  });
