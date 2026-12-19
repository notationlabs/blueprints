import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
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
/** A day on which evidence can still be reused today. */
export const EARLIER = new Date(Date.now() - 3 * 86_400_000)
  .toISOString()
  .slice(0, 10);

/** A copy of the case study whose files a test can edit between batches. */
export function project() {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "obs-")));
  onTestFinished(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const entry of [
    "cli",
    "evidence-cache/shared",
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
export default defineConfig({ commandsDir: "./cli/commands", appName: "copy" });
`,
  );
  fs.renameSync(at(CASE.replace(".test.", ".case.")), at(CASE));
  fs.mkdirSync(at("tmp"));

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
        // Keeps the copy's lock apart from the lock of real live tests.
        TMPDIR: at("tmp"),
        XDG_CACHE_HOME: at("tmp/cache"),
        NO_COLOR: "1",
        FAKE_PROVIDER: provider,
        CLOUDFLARE_ACCOUNT_ID: "account-one",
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
    fs.readdirSync(at("tmp")).filter((file) => file.startsWith("notation-"));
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
