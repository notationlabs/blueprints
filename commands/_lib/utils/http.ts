import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const CACHE_DIR = "node_modules/.cache/blueprints";
const DAY_MS = 24 * 60 * 60 * 1000;

/** Fetches a JSON document. A response is reused from the disk cache for `maxAgeMs`. */
export async function fetchJsonCached<T>(
  url: string,
  { maxAgeMs = DAY_MS } = {},
): Promise<T> {
  const hash = crypto.createHash("sha256").update(url).digest("hex");
  const cached = path.join(CACHE_DIR, `${hash.slice(0, 16)}.json`);
  if (
    fs.existsSync(cached) &&
    Date.now() - fs.statSync(cached).mtimeMs < maxAgeMs
  ) {
    return JSON.parse(fs.readFileSync(cached, "utf8"));
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  const text = await response.text();
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(cached, text);
  return JSON.parse(text);
}
