import { MongoClient } from "mongodb";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

let client;
let db;

export async function getDb() {
  if (db) {
    logger.debug("Returning cached MongoDB database instance");
    return db;
  }

  if (!client) {
    // Assumption: this app is a long-running server, so one shared client is preferred.
    logger.info("Creating MongoDB client", {
      mongoUri: env.mongoUri,
      mongoDbName: env.mongoDbName,
    });

    client = new MongoClient(env.mongoUri, {
      maxPoolSize: 30,
      minPoolSize: 5,
      maxIdleTimeMS: 300000,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 30000,
      serverSelectionTimeoutMS: 5000,
    });
  }

  logger.info("Connecting MongoDB client");
  await client.connect();
  logger.info("MongoDB connected", {
    mongoDbName: env.mongoDbName,
  });

  db = client.db(env.mongoDbName);
  return db;
}

export async function initDb() {
  logger.info("Initializing MongoDB indexes");
  const database = await getDb();

  await database.collection("tourist_profiles").createIndexes([
    { key: { phone: 1 }, name: "idx_phone" },
    { key: { createdAt: -1 }, name: "idx_created_at" },
  ]);

  logger.info("MongoDB indexes ensured", {
    collection: "tourist_profiles",
  });

  await database.collection("i18n_bundles").createIndexes([
    {
      key: { lang: 1, sourceVersion: 1 },
      name: "uniq_lang_sourceVersion",
      unique: true,
    },
    { key: { updatedAt: -1 }, name: "idx_updated_at" },
  ]);

  logger.info("MongoDB indexes ensured", {
    collection: "i18n_bundles",
  });

  return database;
}
