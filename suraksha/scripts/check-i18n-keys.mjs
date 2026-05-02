import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

import { enFallback } from "../src/i18n/enFallback.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT = path.resolve(__dirname, "..");
const SRC_DIR = path.join(ROOT, "src");

const ALLOWED_EXTS = new Set([".js", ".jsx", ".ts", ".tsx"]);

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(full)));
    } else if (entry.isFile()) {
      if (ALLOWED_EXTS.has(path.extname(entry.name))) files.push(full);
    }
  }
  return files;
}

function extractTKeys(code) {
  const keys = new Set();
  let dynamicCount = 0;

  // Match: t('key') or t("key") with optional whitespace.
  // This intentionally ignores non-literal keys.
  const re = /\bt\s*\(\s*(['"])([^'"\\]+)\1\s*(?:,|\))/g;
  let m;
  while ((m = re.exec(code)) !== null) {
    keys.add(m[2]);
  }

  // Count likely dynamic uses for visibility.
  const reDynamic = /\bt\s*\(\s*([^'"\s][^)]*)\)/g;
  while ((m = reDynamic.exec(code)) !== null) {
    dynamicCount += 1;
  }

  return { keys, dynamicCount };
}

const knownKeys = new Set(Object.keys(enFallback));

const files = await walk(SRC_DIR);
const usedKeys = new Set();
let dynamicUses = 0;

for (const file of files) {
  const code = await fs.readFile(file, "utf8");
  const { keys, dynamicCount } = extractTKeys(code);
  dynamicUses += dynamicCount;
  for (const k of keys) usedKeys.add(k);
}

const missing = Array.from(usedKeys).filter((k) => !knownKeys.has(k)).sort();
const unused = Array.from(knownKeys).filter((k) => !usedKeys.has(k)).sort();

const rel = (p) => path.relative(ROOT, p).replace(/\\/g, "/");

console.log(`Scanned: ${files.length} files (${rel(SRC_DIR)})`);
console.log(`Used i18n keys: ${usedKeys.size}`);
console.log(`Known (en) keys: ${knownKeys.size}`);
console.log(`Dynamic t(...) uses (approx): ${dynamicUses}`);
console.log("");

if (missing.length) {
  console.log("Missing keys (used in code but not in enFallback):");
  for (const k of missing) console.log(` - ${k}`);
  console.log("");
}

if (unused.length) {
  console.log("Unused keys (present in enFallback but not found in code):");
  for (const k of unused) console.log(` - ${k}`);
  console.log("");
}

if (missing.length) {
  process.exitCode = 1;
}
