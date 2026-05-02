import crypto from "crypto";
import axios from "axios";
import express from "express";
import { env } from "../config/env.js";
import { getDb } from "../db/mongo.js";
import { azureTranslateTexts } from "../services/azureTranslator.js";
import { logger } from "../utils/logger.js";

// Shared source strings (English) that both client and server agree on.
import { enFallback as sourceStrings } from "../../src/i18n/enFallback.js";

const router = express.Router();

const SOURCE_LANG_RAW = env.i18nSourceLanguage || "en";

function normalizeLangTag(tag) {
  const raw = String(tag || "")
    .trim()
    .replace(/_/g, "-");

  if (!raw) return null;

  const parts = raw.split("-").filter(Boolean);
  if (parts.length === 0 || parts.length > 3) return null;

  // Azure Translator supports common BCP-47-ish tags like:
  // - en
  // - es
  // - pt-BR
  // - zh-Hans / zh-Hant
  // - sr-Latn / sr-Cyrl
  for (const part of parts) {
    if (!/^[A-Za-z0-9]{2,8}$/.test(part)) return null;
  }

  const [primary, sub1, sub2] = parts;
  const normalized = [
    primary.toLowerCase(),
    sub1
      ? sub1.length === 2
        ? sub1.toUpperCase()
        : sub1.length === 4
          ? `${sub1[0].toUpperCase()}${sub1.slice(1).toLowerCase()}`
          : sub1.toLowerCase()
      : null,
    sub2
      ? sub2.length === 2
        ? sub2.toUpperCase()
        : sub2.length === 4
          ? `${sub2[0].toUpperCase()}${sub2.slice(1).toLowerCase()}`
          : sub2.toLowerCase()
      : null,
  ].filter(Boolean);

  return normalized.join("-");
}

const SOURCE_LANG = normalizeLangTag(SOURCE_LANG_RAW) || "en";

function stableSourceVersion(strings) {
  const entries = Object.entries(strings || {}).sort(([a], [b]) => a.localeCompare(b));
  const payload = JSON.stringify(entries);
  return crypto.createHash("sha256").update(payload).digest("hex");
}

const SOURCE_VERSION = stableSourceVersion(sourceStrings);

let cachedLanguagesResponse = null;
let cachedLanguagesAtMs = 0;
const LANGUAGES_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

function pickLang(req) {
  return normalizeLangTag(req.params.lang);
}

router.get("/keys", (_req, res) => {
  res.json({
    sourceLanguage: SOURCE_LANG,
    version: SOURCE_VERSION,
    keys: Object.keys(sourceStrings).sort(),
    supported: "azure-translator",
  });
});

router.get("/languages", async (_req, res) => {
  try {
    if (cachedLanguagesResponse && Date.now() - cachedLanguagesAtMs < LANGUAGES_CACHE_TTL_MS) {
      return res.json({ ...cachedLanguagesResponse, cached: true });
    }

    const endpoint = env.azureTranslatorEndpoint || "https://api.cognitive.microsofttranslator.com";
    const url = new URL("/languages", endpoint);
    url.searchParams.set("api-version", "3.0");
    url.searchParams.set("scope", "translation");

    const response = await axios.get(url.toString(), {
      timeout: 10000,
      validateStatus: () => true,
    });

    if (response.status < 200 || response.status >= 300) {
      return res.status(502).json({
        error: `Failed to fetch Azure language list (${response.status}).`,
      });
    }

    const translation = response?.data?.translation || {};
    const languages = Object.entries(translation)
      .map(([code, info]) => {
        const value = normalizeLangTag(code) || String(code);
        const nativeName = info?.nativeName || info?.name || value;
        return {
          value,
          label: nativeName,
          name: info?.name,
          nativeName: info?.nativeName,
          dir: info?.dir,
        };
      })
      .filter((x) => x.value && x.label)
      .sort((a, b) => String(a.label).localeCompare(String(b.label)));

    cachedLanguagesResponse = {
      source: "azure",
      fetchedAt: new Date().toISOString(),
      languages,
    };
    cachedLanguagesAtMs = Date.now();

    return res.json({ ...cachedLanguagesResponse, cached: false });
  } catch (error) {
    logger.warn("Failed to serve i18n languages", {
      name: error?.name,
      message: error?.message,
    });
    return res.status(500).json({
      error: "Failed to load languages.",
    });
  }
});

router.get("/:lang", async (req, res, next) => {
  try {
    const lang = pickLang(req);
    if (!lang) {
      return res.status(400).json({
        error: "Invalid language tag.",
      });
    }

    if (lang === SOURCE_LANG) {
      return res.json({
        lang,
        sourceLanguage: SOURCE_LANG,
        version: SOURCE_VERSION,
        provider: "local",
        strings: sourceStrings,
      });
    }

    const database = await getDb();
    const bundles = database.collection("i18n_bundles");

    const cached = await bundles.findOne({ lang, sourceVersion: SOURCE_VERSION });
    if (cached?.strings && typeof cached.strings === "object") {
      return res.json({
        lang,
        sourceLanguage: SOURCE_LANG,
        version: SOURCE_VERSION,
        provider: cached.provider || "cache",
        strings: cached.strings,
        cachedAt: cached.updatedAt || cached.createdAt,
      });
    }

    if (!env.azureTranslatorKey || !env.azureTranslatorRegion || !env.azureTranslatorEndpoint) {
      return res.status(503).json({
        error:
          "Translations are not configured on the server (missing AZURE_TRANSLATOR_KEY/REGION/ENDPOINT).",
      });
    }

    const keys = Object.keys(sourceStrings);
    const sourceTexts = keys.map((k) => String(sourceStrings[k] ?? ""));

    logger.info("Generating i18n bundle", {
      lang,
      sourceVersion: SOURCE_VERSION,
      keyCount: keys.length,
      requestId: req?.requestId,
    });

    const translatedTexts = await azureTranslateTexts({
      texts: sourceTexts,
      from: SOURCE_LANG,
      to: lang,
      key: env.azureTranslatorKey,
      region: env.azureTranslatorRegion,
      endpoint: env.azureTranslatorEndpoint,
    });

    const strings = {};
    for (let i = 0; i < keys.length; i += 1) {
      strings[keys[i]] = translatedTexts[i] ?? "";
    }

    const now = new Date();
    const doc = {
      lang,
      sourceVersion: SOURCE_VERSION,
      provider: "azure",
      strings,
      createdAt: now,
      updatedAt: now,
    };

    await bundles.updateOne(
      { lang, sourceVersion: SOURCE_VERSION },
      { $setOnInsert: doc },
      { upsert: true },
    );

    return res.json({
      lang,
      sourceLanguage: SOURCE_LANG,
      version: SOURCE_VERSION,
      provider: "azure",
      strings,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
