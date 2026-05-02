import cors from "cors";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { env } from "./config/env.js";
import { initDb } from "./db/mongo.js";
import i18nRoutes from "./routes/i18nRoutes.js";
import kycRoutes from "./routes/kycRoutes.js";
import { logger } from "./utils/logger.js";


const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: "*",
  },
});

app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.use((req, res, next) => {
  const start = Date.now();
  const requestId = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  req.requestId = requestId;

  logger.info("Incoming request", {
    requestId,
    method: req.method,
    url: req.originalUrl,
    contentType: req.headers["content-type"],
    contentLength: req.headers["content-length"],
  });

  res.on("finish", () => {
    logger.info("Request completed", {
      requestId,
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Date.now() - start,
    });
  });

  res.on("close", () => {
    if (!res.writableEnded) {
      logger.warn("Request connection closed before response end", {
        requestId,
        method: req.method,
        url: req.originalUrl,
        durationMs: Date.now() - start,
      });
    }
  });

  next();
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "suraksha-server" });
});

app.get("/test", (req, res) => {
  res.send("Server working");
});

app.use("/api/i18n", i18nRoutes);
app.use("/api/kyc", kycRoutes);

io.on("connection", (socket) => {
  logger.debug("Socket connected", { socketId: socket.id });

  socket.on("SOS_TRIGGERED", (payload) => {
    logger.info("SOS event received", {
      socketId: socket.id,
      payload,
    });
    io.emit("SOS_TRIGGERED", payload);
  });

  socket.on("disconnect", (reason) => {
    logger.debug("Socket disconnected", {
      socketId: socket.id,
      reason,
    });
  });
});

app.use((err, req, res, _next) => {
  logger.error("Unhandled express error", {
    requestId: req?.requestId,
    method: req?.method,
    url: req?.originalUrl,
    name: err?.name,
    message: err?.message,
    stack: err?.stack,
  });

  res.status(500).json({
    error: err.message || "Unexpected server error.",
  });
});

process.on("uncaughtException", (error) => {
  logger.error("Uncaught exception", {
    name: error?.name,
    message: error?.message,
    stack: error?.stack,
  });
});

process.on("unhandledRejection", (reason) => {
  logger.error("Unhandled promise rejection", {
    reason: reason instanceof Error
      ? { name: reason.name, message: reason.message, stack: reason.stack }
      : reason,
  });
});

logger.info("Server bootstrap starting", {
  port: env.port,
  mongoDbName: env.mongoDbName,
  ipfsMode: env.ipfsMode,
  hasRpc: Boolean(env.rpcUrl),
  hasRegistryAddress: Boolean(env.registryContractAddress),
});

initDb()
  .then(() => {
    httpServer.listen(env.port, () => {
      logger.info("Server listening", {
        url: `http://localhost:${env.port}`,
      });
    });
  })
  .catch((error) => {
    logger.error("Failed to initialize server", {
      name: error?.name,
      message: error?.message,
      stack: error?.stack,
    });
    process.exit(1);
  });
