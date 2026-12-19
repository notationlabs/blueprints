import { $worker, type WorkerHandler } from "@notation/cloudflare/workers";
import type { z } from "zod";
import { cacheToken } from "../infra/token.ts";
import {
  acquireRequest,
  holdRequest,
  lookupRequest,
  recordRequest,
} from "../shared/protocol.ts";
import { accountLock } from "./account-lock.ts";
import { evidenceStore } from "./evidence-store.ts";

export { AccountLock } from "./account-lock.ts";
export { EvidenceStore } from "./evidence-store.ts";

export const api = $worker({
  id: "api",
  compatibilityDate: "2026-10-12",
  bindings: () => ({
    STORE: evidenceStore,
    LOCK: accountLock,
    TOKEN: cacheToken.credentials.value,
  }),
});

const MAX_BYTES = 4 * 1024 * 1024;

const digest = (text: string) =>
  crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));

// Compares digests, since timingSafeEqual needs values of the same length.
async function isAuthorized(request: Request, token: string) {
  const given = request.headers.get("authorization") ?? "";
  return crypto.subtle.timingSafeEqual(
    await digest(given),
    await digest(`Bearer ${token}`),
  );
}

const refuse = (status: number, error: string) =>
  Response.json({ error }, { status });

async function parse<T>(request: Request, schema: z.ZodType<T>) {
  try {
    const text = await request.text();
    if (text.length > MAX_BYTES) return;
    return schema.safeParse(JSON.parse(text)).data;
  } catch {
    return;
  }
}

export default {
  async fetch(request, env) {
    if (!(await isAuthorized(request, env.TOKEN)))
      return refuse(401, "Unauthorized");
    const { pathname } = new URL(request.url);
    if (request.method !== "POST") return refuse(405, "Use POST");
    if (pathname === "/v1/lookup") {
      const body = await parse(request, lookupRequest);
      if (!body) return refuse(400, "Invalid request");
      const store = env.STORE.getByName(body.scope);
      return Response.json(await store.lookup(body.files));
    }
    if (pathname === "/v1/record") {
      const body = await parse(request, recordRequest);
      if (!body) return refuse(400, "Invalid request");
      await env.STORE.getByName(body.scope).record(body.results);
      return Response.json({});
    }
    if (pathname === "/v1/lock/acquire") {
      const body = await parse(request, acquireRequest);
      if (!body) return refuse(400, "Invalid request");
      const { account, ...by } = body;
      return Response.json(await env.LOCK.getByName(account).acquire(by));
    }
    if (pathname === "/v1/lock/renew" || pathname === "/v1/lock/release") {
      const body = await parse(request, holdRequest);
      if (!body) return refuse(400, "Invalid request");
      const lock = env.LOCK.getByName(body.account);
      const held = await (pathname === "/v1/lock/renew"
        ? lock.renew(body.id)
        : lock.release(body.id));
      return Response.json({ held });
    }
    return refuse(404, "Not found");
  },
} satisfies WorkerHandler<typeof api>;
