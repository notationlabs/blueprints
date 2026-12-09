import { createHash } from "node:crypto";
import { test, expect, beforeAll, afterAll } from "vitest";
import {
  call,
  CloudflareInvalidInputError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createVersion,
  createWorker,
  expectError,
  failure,
  modules,
  okCode,
  removeWorkers,
  workerName,
} from "../helpers.ts";
import { readVersion } from "./bindings-helpers.ts";

// A version's static assets, and `run_worker_first`, which is a boolean or a
// list of path rules.

const name = workerName("assets");

const page = Buffer.from("<h1>assets</h1>");
const hash = createHash("sha256").update(page).digest("hex").slice(0, 32);

/**
 * The completion token of an upload of one page, which a version's
 * `assets.jwt` takes once. No blueprint has the upload calls, so they are
 * made with `call` and `fetch`. Once the page is uploaded, a new session
 * returns the completion token itself.
 */
async function assetsToken(): Promise<string> {
  const { result } = await call<{
    result: { jwt: string; buckets?: string[][] };
  }>(
    "POST /accounts/{account_id}/workers/scripts/{script_name}/assets-upload-session",
    {
      path: { account_id: accountId, script_name: name },
      body: { manifest: { "/index.html": { hash, size: page.length } } },
    },
  );
  if (!result.buckets?.length) return result.jwt;
  const form = new FormData();
  form.append(
    hash,
    new Blob([page.toString("base64")], { type: "text/html" }),
    hash,
  );
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/assets/upload?base64=true`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${result.jwt}` },
      body: form,
    },
  );
  const uploaded = (await response.json()) as { result: { jwt: string } };
  return uploaded.result.jwt;
}

const withAssets = async (config: Record<string, unknown>) =>
  createVersion(
    name,
    { ...modules(okCode), assets: { jwt: await assetsToken(), config } },
    { deploy: false },
  );

beforeAll(() => createWorker(name));

afterAll(removeWorkers);

test("run_worker_first takes a boolean or a list of path rules, which the read gives back as sent", async () => {
  for (const runWorkerFirst of [true, false, ["/api/*", "!/api/public/*"]]) {
    const version = await withAssets({ run_worker_first: runWorkerFirst });
    const read = await readVersion(name, version.id!);
    for (const { assets } of [version, read]) {
      expect(assets?.config?.run_worker_first).toEqual(runWorkerFirst);
    }
  }
});

test("a run_worker_first that is neither a boolean nor a list is refused", async () => {
  for (const runWorkerFirst of ["/api/*", 1]) {
    expectError(
      await failure(withAssets({ run_worker_first: runWorkerFirst })),
      CloudflareInvalidInputError,
      {
        kind: "invalid input",
        code: "10021",
        status: 400,
        message: `expected boolean or string array, but got ${JSON.stringify(runWorkerFirst)}`,
      },
    );
  }
});
