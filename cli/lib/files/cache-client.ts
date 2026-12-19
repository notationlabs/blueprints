import type { z } from "zod";
import { TIMEOUT_MS } from "../../../evidence-cache/shared/protocol.ts";

/** The cache refused a request, so sending it again can't succeed. */
export class Refused extends Error {}

function origin(text: string) {
  const url = new URL(text);
  // The token must not travel in plain text.
  if (
    url.protocol !== "https:" &&
    !["127.0.0.1", "localhost"].includes(url.hostname)
  )
    throw new Error("BLUEPRINTS_EVIDENCE_URL must start with https://");
  return url.origin;
}

export type CacheClient = <T>(
  path: string,
  body: unknown,
  schema: z.ZodType<T>,
) => Promise<T>;

/**
 * Connects to the cache that BLUEPRINTS_EVIDENCE_URL names, or returns undefined
 * when it isn't set.
 */
export function cacheClient(
  url = process.env.BLUEPRINTS_EVIDENCE_URL,
  token = process.env.BLUEPRINTS_EVIDENCE_TOKEN,
): CacheClient | undefined {
  if (!url) return;
  if (!token)
    throw new Error(
      "Set BLUEPRINTS_EVIDENCE_TOKEN, or unset BLUEPRINTS_EVIDENCE_URL.",
    );
  const base = origin(url);
  return async (path, body, schema) => {
    const response = await fetch(base + path, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
      // Following a redirect could send the token to another host.
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const why = `the cache answered ${response.status}`;
    if (response.status === 400) throw new Refused(why);
    if (!response.ok) throw new Error(why);
    return schema.parse(await response.json());
  };
}

export const reason = (error: unknown) =>
  error instanceof Error ? error.message : String(error);
