import axios from "axios";
import crypto from "crypto";

function chunkArray(items, chunkSize) {
  const chunks = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    chunks.push(items.slice(i, i + chunkSize));
  }
  return chunks;
}

function protectTemplates(text) {
  // Protect handlebars-like templates so translation doesn't alter placeholder names.
  // Example: "Hello {{name}}" -> "Hello @@VAR0@@" + map {"@@VAR0@@": "{{name}}"}
  const map = new Map();
  let idx = 0;
  const protectedText = String(text).replace(/\{\{\s*[^}]+\s*\}\}/g, (match) => {
    const token = `@@VAR${idx++}@@`;
    map.set(token, match);
    return token;
  });
  return { protectedText, map };
}

function restoreTemplates(text, map) {
  let restored = String(text);
  for (const [token, original] of map.entries()) {
    restored = restored.split(token).join(original);
  }
  return restored;
}

/**
 * Translates an array of texts using Azure Translator.
 *
 * @param {object} params
 * @param {string[]} params.texts
 * @param {string} params.from
 * @param {string} params.to
 * @param {string} params.key
 * @param {string} params.region
 * @param {string} params.endpoint
 * @returns {Promise<string[]>}
 */
export async function azureTranslateTexts({ texts, from, to, key, region, endpoint }) {
  if (!Array.isArray(texts) || texts.length === 0) return [];
  if (!key || !region || !endpoint) {
    throw new Error("Azure Translator is not configured (missing key/region/endpoint)");
  }

  // Azure API has size limits; keep batches conservative.
  const batches = chunkArray(texts, 80);
  const out = [];

  for (const batch of batches) {
    const protectedItems = batch.map((t) => protectTemplates(t));

    const url = new URL("/translate", endpoint);
    url.searchParams.set("api-version", "3.0");
    url.searchParams.set("from", from);
    url.searchParams.set("to", to);

    const traceId = crypto.randomUUID?.() || crypto.randomBytes(16).toString("hex");

    const response = await axios.post(
      url.toString(),
      protectedItems.map((p) => ({ Text: p.protectedText })),
      {
        headers: {
          "Content-Type": "application/json",
          "Ocp-Apim-Subscription-Key": key,
          "Ocp-Apim-Subscription-Region": region,
          "X-ClientTraceId": traceId,
        },
        timeout: 15000,
        validateStatus: () => true,
      },
    );

    if (response.status < 200 || response.status >= 300) {
      const message =
        response?.data?.error?.message ||
        response?.data?.message ||
        `Azure Translator failed (${response.status})`;
      const err = new Error(message);
      err.statusCode = response.status;
      err.details = response.data;
      throw err;
    }

    const translations = Array.isArray(response.data) ? response.data : [];
    for (let i = 0; i < translations.length; i += 1) {
      const translatedText = translations[i]?.translations?.[0]?.text ?? "";
      out.push(restoreTemplates(translatedText, protectedItems[i].map));
    }
  }

  return out;
}
