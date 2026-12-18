import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { readJson } from "../../cli/utils/json.ts";
import { today } from "../../cli/utils/date.ts";

// These tests run the real `pok test` in a copy of the repo's CLI, against the
// fake provider of ./timeout. They need pok on the PATH.
if (spawnSync("pok", ["--version"]).error)
  throw new Error("Install pok to run these tests.");

const TITLE = "a build is stopped after 30 minutes";
const MODULE = "tests/generator/timeout/timeout.observation.ts";
const CASE = "tests/generator/timeout/timeout.test.ts";
const OTHER = "tests/generator/timeout/timeout.other.test.ts";
const HELPERS = "tests/generator/timeout/helpers.ts";
const BLUEPRINT = "blueprints/cloudflare/kv/namespace.json";
const SECRET = "cfut_Zx81hunter2SECRET";
const EARLIER = "2026-12-16";

/** A copy of the case study whose files a test can edit between batches. */
function project() {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "obs-")));
  onTestFinished(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const entry of [
    "cli",
    "core",
    "schema",
    "blueprints/cloudflare/package.json",
    "blueprints/cloudflare/transport.ts",
    "blueprints/cloudflare/kv",
    "services/cloudflare/kv.json",
    "tests/observations.ts",
    "tests/shapes.ts",
    "tests/replay.ts",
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
  const pok = async (
    args: string[] = [],
    env: Record<string, string> = {},
    onStart?: (child: ChildProcess) => void,
  ) => {
    fs.rmSync(provider + ".log", { force: true });
    // No variable of this process that could hold a credential is passed on.
    const child = spawn("pok", ["test", "--run", "r", ...args], {
      cwd: root,
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        // Keeps the copy's lock apart from the lock of real live tests.
        TMPDIR: at("tmp"),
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
    saved.finishedAt = EARLIER + "T10:31:00.000Z";
    fs.writeFileSync(file, JSON.stringify(saved));
  };
  return {
    at,
    edit,
    state,
    pok,
    record,
    observations,
    age,
    runs,
    files,
    locks,
  };
}

const live = ["fixture", "build", "cleanup"];
const replay = ["--replay", "timeout"];

test("--replay judges corrected assertions with the date of the observation", async () => {
  const { at, edit, pok, record, age } = project();
  const blueprint = readJson(at(BLUEPRINT));
  const citation = JSON.stringify(blueprint).match(
    /\{"path":"[^"]+","name":"[^"]+","verifiedAt":"[^"]+"\}/,
  )![0];
  fs.writeFileSync(
    at(BLUEPRINT),
    JSON.stringify(blueprint).replace(
      citation,
      JSON.stringify({ path: CASE, name: TITLE, verifiedAt: "2026-01-01" }),
    ),
  );
  edit(CASE, 'toBe("terminated")', 'toBe("fail")');
  expect(await pok(["timeout"])).toMatchObject({ passes: false, events: live });
  age();
  expect(await pok(replay)).toMatchObject({ passes: false, events: [] });
  expect(record()).toMatchObject({ status: "failed", failed: [CASE] });

  edit(CASE, 'toBe("fail")', 'toBe("terminated")');
  const judged = await pok([...replay, "--record"]);
  expect(judged, judged.output).toMatchObject({ passes: true, events: [] });
  expect(record()).toMatchObject({
    status: "passed",
    passed: [{ path: CASE, name: TITLE, verifiedAt: EARLIER }],
    observations: { [CASE]: [{ module: MODULE, reused: true }] },
  });
  expect(fs.readFileSync(at(BLUEPRINT), "utf8")).toMatch(
    new RegExp(`"name": "${TITLE}",\\s+"verifiedAt": "${EARLIER}"`),
  );
}, 120_000);

test("a miss makes no live call under --replay and keeps the run's evidence", async () => {
  const { edit, pok, record, observations, locks } = project();
  // A run that doesn't exist has nothing to judge.
  expect(await pok(replay)).toMatchObject({ passes: false, events: [] });
  expect((await pok(["timeout"])).events).toEqual(live);
  const before = record();
  for (const [file, from, to] of [
    [MODULE, "seq 1 90", "seq 1 95"],
    [HELPERS, "const start", "// A comment.\nconst start"],
    ["pnpm-lock.yaml", "lockfileVersion", "# A comment.\nlockfileVersion"],
  ] as const) {
    edit(file, from, to);
    const missed = await pok(replay);
    expect(missed).toMatchObject({ passes: false, events: [] });
    expect(missed.output).toContain("No saved observation");
    expect(missed.output).toContain("could not judge");
    expect(record()).toEqual({ ...before, pid: expect.any(Number) });
  }
  expect(locks()).toEqual([]);
  // The run is still usable, and a normal batch observes again.
  expect(await pok(["timeout"])).toMatchObject({ passes: true, events: live });
  expect(observations()).toHaveLength(2);
  expect((await pok([...replay, "--force"])).output).toContain("excludes");
}, 120_000);

test("an interrupted replay leaves the run usable and needs no fixture check", async () => {
  const { at, pok, record, locks } = project();
  expect((await pok(["timeout.test"])).passes).toBe(true);
  const before = record();
  const started = at("started");
  fs.writeFileSync(
    at(OTHER),
    `import fs from "node:fs";
import { test } from "vitest";
test("other", async () => {
  fs.writeFileSync("${started}", "");
  await new Promise((resolve) => setTimeout(resolve, 60_000));
});`,
  );
  const { passes } = await pok(["--replay", "timeout.other"], {}, (child) => {
    const timer = setInterval(() => {
      if (!fs.existsSync(started)) return;
      clearInterval(timer);
      child.kill("SIGINT");
    }, 50);
  });
  expect(passes).toBe(false);
  expect(locks()).toEqual([]);
  expect(record()).toEqual({ ...before, pid: expect.any(Number) });
  expect((await pok(["--replay", "timeout.test"])).passes).toBe(true);
}, 120_000);

test("--replay blocks every other way to the provider, even if the test hides the error", async () => {
  const { at, pok, record } = project();
  let requests = 0;
  const server = http.createServer((_, response) => {
    requests++;
    response.end("{}");
  });
  await new Promise<void>((resolve) =>
    server.listen(0, "127.0.0.1", () => resolve()),
  );
  onTestFinished(() => void server.close());
  const { port } = server.address() as AddressInfo;
  const url = `http://127.0.0.1:${port}/`;
  const touched = at("touched");
  const bodies = {
    fetch: `await fetch("${url}").catch(() => {});`,
    http: `await new Promise((r) => { try { http.get("${url}", (res) => res.resume().on("end", r)).on("error", r); } catch { r(0); } });`,
    spawn: `try { await new Promise((r) => cp.spawn("touch", ["${touched}"]).on("close", r)); } catch {}`,
    execFileSync: `try { execFileSync("touch", ["${touched}"]); } catch {}`,
    thread: `try { await new Promise((r) => new Worker('require("fs").writeFileSync("${touched}", "")', { eval: true }).on("exit", r)); } catch {}`,
    dns: `await Promise.resolve().then(() => lookup("localhost")).catch(() => {});`,
    nothing: "",
  };
  const source = (body: string) => `import http from "node:http";
import * as cp from "node:child_process";
import { execFileSync } from "node:child_process";
import { lookup } from "node:dns/promises";
import { Worker } from "node:worker_threads";
import { test } from "vitest";
import { timedOutBuild } from "./timeout.observation.ts";
void [http, cp, execFileSync, lookup, Worker, timedOutBuild];
${body}`;
  // The observation fits, so only the other calls can stop the replay.
  expect((await pok(["timeout.test"])).passes).toBe(true);
  const before = record();
  for (const [name, body] of Object.entries(bodies)) {
    const observe = name === "nothing" ? "" : "await timedOutBuild(context);";
    fs.writeFileSync(
      at(OTHER),
      source(`test("other", async (context) => { ${observe} ${body} });`),
    );
    const { passes, events, output } = await pok(["--replay", "timeout.other"]);
    expect({ passes, events, requests }, name + output).toEqual({
      passes: false,
      events: [],
      requests: 0,
    });
    expect(fs.existsSync(touched), name).toBe(false);
    expect(output, name).toContain("could not judge");
    expect(record(), name).toEqual({ ...before, pid: expect.any(Number) });
  }
  // A call while the file loads is stopped too.
  fs.writeFileSync(
    at(OTHER),
    source(`${bodies.fetch}
test("other", async (context) => { await timedOutBuild(context); });`),
  );
  expect((await pok(["--replay", "timeout.other"])).passes).toBe(false);
  expect(requests).toBe(0);
  // Without --replay the same file does reach the server.
  await pok(["timeout.other"]);
  expect(requests).toBe(1);
}, 240_000);

test("a passing file is not reused for another account", async () => {
  const { pok, record, observations, runs, files } = project();
  const two = { CLOUDFLARE_ACCOUNT_ID: "account-two" };
  expect(await pok(["timeout"])).toMatchObject({ passes: true, events: live });
  const same = await pok(["timeout"]);
  expect(same.output).toContain("1 file reused");
  expect(same.events).toEqual([]);

  const missed = await pok(replay, two);
  expect(missed).toMatchObject({ passes: false, events: [] });
  expect(missed.output).toContain("0 files reused");
  const unset = await pok(["timeout"], { CLOUDFLARE_ACCOUNT_ID: "" });
  expect(unset).toMatchObject({ passes: false, events: [] });

  expect(await pok(["timeout"], two)).toMatchObject({
    passes: true,
    events: live,
  });
  expect(observations()).toHaveLength(2);
  const second = record().observations[CASE][0].key;
  // Each account finds its own observation again.
  expect(await pok(replay)).toMatchObject({ passes: true, events: [] });
  expect(record().observations[CASE][0].key).not.toBe(second);
  for (const file of files(runs))
    expect(fs.readFileSync(file, "utf8")).not.toMatch(/account-(one|two)/);
}, 120_000);

test("credentials and log text stay out of the saved files", async () => {
  const { edit, state, pok, observations, runs, files } = project();
  // The outcome is a text that the provider chose and the shape doesn't list.
  state({ outcome: "leak " + SECRET });
  expect(await pok(["timeout"])).toMatchObject({ passes: false, events: live });
  const [file] = observations();
  expect(fs.statSync(file!).mode & 0o777).toBe(0o600);
  expect(files(runs)).toHaveLength(2);
  for (const saved of files(runs))
    expect(fs.readFileSync(saved, "utf8")).not.toMatch(
      /cfut_|Bearer|Authorization|secret|Build took|tick \d/i,
    );
  const { value } = readJson(file!);
  expect(value.build.build_outcome).toBe("(not recorded)");
  expect(value.pages[0].lines[0].text).toBe("(not recorded)");
  expect(value.pages[0].lines[1].text).toBe("tick");
  expect(value.pages[1].lines[0].text).toBe("timed out");

  // A shape that could pass a value through is refused before any call.
  edit(
    MODULE,
    "shape: fields({",
    "shape: { record: (v: any) => v, accepts: () => true } as any,\n  // @ts-ignore\n  unused: fields({",
  );
  const refused = await pok(["timeout"]);
  expect(refused.output).toContain("tests/shapes.ts");
  expect(refused.events).toEqual([]);
}, 120_000);

test("an observation is not reused after failed cleanup, damage or --force", async () => {
  const { state, pok, observations, age, record } = project();
  state({ cleanupFails: true });
  expect(await pok(["timeout"])).toMatchObject({ passes: false, events: live });
  expect(observations()).toEqual([]);
  state();
  expect((await pok(["timeout"])).events).toEqual(live);

  const [file] = observations();
  const text = fs.readFileSync(file!, "utf8");
  fs.writeFileSync(file!, text.replace('"terminated"', '"fail"'));
  // Other flags stop the whole-file reuse, which would hide the damage.
  expect(await pok([...replay, "--cost"])).toMatchObject({
    passes: false,
    events: [],
  });
  fs.writeFileSync(file!, text);
  age();
  expect((await pok([...replay, "--cost"])).passes).toBe(true);

  // A saved observation can't show that the provider has changed since.
  state({ outcome: "fail" });
  expect((await pok(replay)).passes).toBe(true);
  expect(await pok(["--force", "timeout"])).toMatchObject({
    passes: false,
    events: live,
  });
  expect((await pok(replay)).passes).toBe(false);
  state();
  expect((await pok(["--force", "timeout"])).passes).toBe(true);
  expect(record().passed).toMatchObject([{ verifiedAt: today() }]);
}, 120_000);
