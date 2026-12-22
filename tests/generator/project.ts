import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { expect, onTestFinished } from "vitest";
import { readJson } from "../../cli/utils/json.ts";

// The tests that use this module run the real `pok test` in a copy of the repo's CLI, against the
// fake provider of ./timeout. They need pok on the PATH.
if (spawnSync("pok", ["--version"]).error)
  throw new Error("Install pok to run these tests.");

export const TITLE = "a build is stopped after 30 minutes";
export const MODULE = "tests/generator/timeout/timeout.observation.ts";
export const CASE = "tests/generator/timeout/timeout.test.ts";
export const OTHER = "tests/generator/timeout/timeout.other.test.ts";
export const HELPERS = "tests/generator/timeout/helpers.ts";
export const BLUEPRINT = "blueprints/cloudflare/kv/namespace.json";
export const SECRET = "cfut_Zx81hunter2SECRET";

export function citeTest(
  file: string,
  path: string,
  name: string,
  verifiedAt = "2026-01-01",
) {
  const blueprint = readJson(file);
  blueprint.tests = { ...blueprint.tests, T999: { path, name, verifiedAt } };
  blueprint.claims = {
    ...blueprint.claims,
    observed: { statement: "The fixture ran.", tests: ["T999"] },
  };
  fs.writeFileSync(file, JSON.stringify(blueprint, null, 2));
  return () => readJson(file).tests.T999.verifiedAt;
}

/** A day on which evidence can still be reused today. */
export const EARLIER = new Date(Date.now() - 3 * 86_400_000)
  .toISOString()
  .slice(0, 10);

/** An origin that refuses every connection. */
const NO_PROVIDER = "http://127.0.0.1:1";
export const NOT_OFFLINE = "The copy didn't load offline.mjs";

/** A copy of the case study whose files a test can edit between batches. */
export function project() {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "obs-")));
  onTestFinished(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const entry of [
    "cli",
    "test-cache/shared",
    "core",
    "schema",
    "blueprints/cloudflare/package.json",
    "blueprints/cloudflare/transport.ts",
    "blueprints/cloudflare/kv",
    "services/cloudflare/kv.json",
    "tests/observations.ts",
    "tests/shapes.ts",
    "tests/replay.ts",
    "tests/calls.ts",
    "tests/generator/timeout",
    "vitest.config.ts",
    "tsconfig.json",
    "package.json",
    "pnpm-lock.yaml",
    "pnpm-workspace.yaml",
  ])
    fs.cpSync(entry, path.join(root, entry), {
      recursive: true,
      filter: (file) => !/node_modules|\/dist$/.test(file),
    });
  const at = (file: string) => path.join(root, file);
  // A node_modules of its own, so that the runs are saved in the copy.
  fs.mkdirSync(at("node_modules"));
  for (const entry of fs.readdirSync("node_modules"))
    if (!entry.startsWith(".") || entry === ".bin")
      fs.symlinkSync(
        path.resolve("node_modules", entry),
        at("node_modules/" + entry),
      );
  fs.writeFileSync(
    at("pok.config.ts"),
    `import { defineConfig } from "@pokit/core";
if (!globalThis.isOffline) throw new Error("${NOT_OFFLINE}");
export default defineConfig({ commandsDir: "./cli/commands", appName: "copy" });
`,
  );
  fs.renameSync(at(CASE.replace(".test.", ".case.")), at(CASE));
  fs.mkdirSync(at("tmp"));

  // No process of the copy may call a real provider, so its sources name none.
  // A test that needs one gives the origin of its own server.
  const useProvider = (origin: string, before: string) => {
    for (const file of fs.globSync(at("{cli,blueprints}/**/*.{ts,mts}"))) {
      const text = fs.readFileSync(file, "utf8");
      const changed = text.replaceAll(before, origin);
      if (changed !== text) fs.writeFileSync(file, changed);
    }
  };
  for (const host of ["api", "registry"])
    useProvider(NO_PROVIDER, `https://${host}.cloudflare.com`);
  // This also stops calls of other hosts. pok.config.ts checks that it was
  // loaded, as a runtime can ignore the option for it.
  const offline = at("offline.mjs");
  fs.writeFileSync(
    offline,
    `const { fetch } = globalThis;
globalThis.fetch = async (input, init) => {
  const { hostname, origin } = new URL(input instanceof Request ? input.url : input);
  // pok coverage reads Cloudflare's public API description from GitHub.
  if (!["127.0.0.1", "raw.githubusercontent.com"].includes(hostname)) throw new Error("A test tried to call " + origin);
  return fetch(input, init);
};
globalThis.isOffline = true;
`,
  );

  const provider = at("provider.json");
  const state = (changes = {}) =>
    fs.writeFileSync(
      provider,
      JSON.stringify({
        outcome: "terminated",
        cleanupFails: false,
        secret: SECRET,
        ...changes,
      }),
    );
  state();
  const edit = (file: string, from: string, to: string) => {
    const text = fs.readFileSync(at(file), "utf8");
    expect(text).toContain(from);
    fs.writeFileSync(at(file), text.replace(from, to));
  };
  const runs = at("node_modules/.cache/blueprints/runs");
  const files = (dir: string): string[] =>
    fs.existsSync(dir)
      ? fs
          .readdirSync(dir, { recursive: true, encoding: "utf8" })
          .map((file) => path.join(dir, file))
          .filter((file) => fs.statSync(file).isFile())
          .sort()
      : [];
  const record = () => readJson(path.join(runs, "r.json"));

  /** Runs `pok test --run r` and reports the live calls that it made. */
  const pok = (
    args: string[] = [],
    env: Record<string, string> = {},
    onStart?: (child: ChildProcess) => void,
  ) => command(["test", "--run", "r", ...args], env, onStart);
  /** Runs any command of the copy. */
  const command = async (
    args: string[],
    env: Record<string, string> = {},
    onStart?: (child: ChildProcess) => void,
  ) => {
    fs.rmSync(provider + ".log", { force: true });
    // No variable of this process that could hold a credential is passed on.
    const child = spawn("pok", args, {
      cwd: root,
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        TMPDIR: at("tmp"),
        // Keeps the copy's lock apart from the lock of real live tests.
        XDG_CACHE_HOME: at("tmp/cache"),
        NO_COLOR: "1",
        FAKE_PROVIDER: provider,
        CLOUDFLARE_ACCOUNT_ID: "account-one",
        // pok runs on Bun, and Vitest on Node.
        BUN_OPTIONS: `--preload=${offline}`,
        NODE_OPTIONS: `--import=${offline}`,
        // The AWS SDK doesn't use fetch.
        AWS_ENDPOINT_URL: NO_PROVIDER,
        AWS_CONFIG_FILE: "/dev/null",
        AWS_SHARED_CREDENTIALS_FILE: "/dev/null",
        AWS_EC2_METADATA_DISABLED: "true",
        ...env,
      },
    });
    onStart?.(child);
    let output = "";
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    const code = await new Promise<number | null>((resolve) =>
      child.on("close", resolve),
    );
    const events = fs.existsSync(provider + ".log")
      ? fs
          .readFileSync(provider + ".log", "utf8")
          .trim()
          .split("\n")
      : [];
    return { passes: code === 0, output, events };
  };
  const locks = () =>
    fs
      .readdirSync(at("tmp/cache/notation-blueprints"))
      .filter((file) => file.startsWith("notation-blueprints-live"));
  const observations = () =>
    files(path.join(runs, "r.observations")).filter((f) => f.endsWith(".json"));
  /** Makes the newest observation as old as one of an earlier day. */
  const age = () => {
    const file = observations().at(-1)!;
    const saved = readJson(file);
    saved.startedAt = EARLIER + "T10:00:00.000Z";
    saved.finishedAt = EARLIER + "T10:31:00.000Z";
    fs.writeFileSync(file, JSON.stringify(saved));
  };
  return {
    at,
    edit,
    useProvider: (origin: string) => useProvider(origin, NO_PROVIDER),
    state,
    pok,
    command,
    record,
    observations,
    age,
    runs,
    files,
    locks,
  };
}

export const CACHE_TOKEN = "cache-token-of-the-test";

export type Body = { scope: string; results?: any[]; files?: any[] };

/** A cache that answers lookups with `answer` and keeps what it is sent. */
export async function testCache() {
  const state = {
    requests: [] as { path: string; token?: string; body: Body }[],
    answer: { passes: {}, failures: {} } as object,
    status: 200,
    /** The machine that has the lock, if any. */
    holder: undefined as object | undefined,
  };
  const server = http.createServer(async (request, response) => {
    let text = "";
    for await (const chunk of request) text += chunk;
    state.requests.push({
      path: request.url!,
      token: request.headers.authorization,
      body: JSON.parse(text),
    });
    response.writeHead(state.status, { "content-type": "application/json" });
    const { holder } = state;
    const answers: Record<string, object> = {
      "/v1/lookup": state.answer,
      "/v1/lock/acquire": holder
        ? { acquired: false, holder }
        : { acquired: true },
      "/v1/lock/renew": { held: true },
      "/v1/lock/release": { held: true },
    };
    response.end(JSON.stringify(answers[request.url!] ?? {}));
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  onTestFinished(() => void server.close());
  const sent = (path: string) =>
    state.requests.filter((r) => r.path === path).map(({ body }) => body);
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    state,
    recorded: () => sent("/v1/record"),
    lookups: () => sent("/v1/lookup"),
    paths: () => state.requests.map(({ path }) => path),
    env: {
      BLUEPRINTS_CACHE_URL: url,
      BLUEPRINTS_CACHE_TOKEN: CACHE_TOKEN,
    },
  };
}

/** Stands for the calls that ask a provider for the account. */
export function fakeIdentity({ at }: ReturnType<typeof project>) {
  fs.writeFileSync(
    at("cli/lib/providers/identity.ts"),
    `import { accountKey } from "../files/account.ts";
export const confirmedAccount = async () =>
  process.env.OFFLINE ? undefined : process.env.CLOUDFLARE_ACCOUNT_ID;
export const lockedAccount = async (provider) =>
  accountKey(provider, process.env.CLOUDFLARE_ACCOUNT_ID);
export const lockedAccounts = async (providers) => {
  const accounts = {};
  for (const p of providers) accounts[p] = await lockedAccount(p);
  return accounts;
};
`,
  );
}
