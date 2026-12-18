import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { evidence, testResults } from "../../cli/lib/files/tests.ts";
import { readRun, startBatch } from "../../cli/lib/files/runs.ts";
import { readJson } from "../../cli/utils/json.ts";
import { today } from "../../cli/utils/date.ts";

const TITLE = "a build is stopped after 30 minutes";
const OBSERVED = "tests/generator/timeout/timeout.observation.ts";
const CASE = "tests/generator/timeout/timeout.test.ts";
const HELPERS = "tests/generator/timeout/helpers.ts";

/** A copy of the case study whose files a test can edit between batches. */
function project() {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "obs-")));
  onTestFinished(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const entry of [
    "cli",
    "core",
    "schema/index.d.ts",
    "tests/observations.ts",
    "tests/generator/timeout",
    "vitest.config.ts",
    "tsconfig.json",
    "package.json",
    "pnpm-lock.yaml",
  ])
    fs.cpSync(entry, path.join(root, entry), {
      recursive: true,
      filter: (file) => !/node_modules|dist$/.test(file),
    });
  fs.symlinkSync(path.resolve("node_modules"), path.join(root, "node_modules"));
  const at = (file: string) => path.join(root, file);
  fs.renameSync(at(CASE.replace(".test.", ".case.")), at(CASE));

  const provider = at("provider.json");
  const state = (changes = {}) =>
    fs.writeFileSync(
      provider,
      JSON.stringify({
        account: "one",
        outcome: "terminated",
        cleanupFails: false,
        ...changes,
      }),
    );
  state();
  const edit = (file: string, from: string, to: string) => {
    const text = fs.readFileSync(at(file), "utf8");
    expect(text).toContain(from);
    fs.writeFileSync(at(file), text.replace(from, to));
  };
  const saved = path.join(root, "observations");
  const observations = () =>
    fs.existsSync(saved)
      ? fs
          .readdirSync(saved, { recursive: true, encoding: "utf8" })
          .filter((file) => file.endsWith(".json"))
          .map((file) => path.join(saved, file))
          .sort()
      : [];

  /** Runs the test as `pok test` does, and counts the live builds it made. */
  const run = (env: Record<string, string> = {}) => {
    const report = at("report.json");
    fs.rmSync(report, { force: true });
    fs.rmSync(provider + ".log", { force: true });
    const inherited = Object.fromEntries(
      Object.entries(process.env).filter(
        ([key]) => !/^(VITEST|BLUEPRINTS_)/.test(key),
      ),
    );
    const { stderr } = spawnSync(
      process.execPath,
      [
        path.resolve("node_modules/vitest/vitest.mjs"),
        "run",
        "--includeTaskLocation",
        "--reporter=json",
        `--outputFile.json=${report}`,
        CASE,
      ],
      {
        cwd: root,
        encoding: "utf8",
        env: {
          ...inherited,
          FAKE_PROVIDER: provider,
          BLUEPRINTS_OBSERVATIONS: saved,
          ...env,
        },
      },
    );
    if (!fs.existsSync(report)) throw new Error(stderr);
    const log = fs.existsSync(provider + ".log")
      ? fs.readFileSync(provider + ".log", "utf8")
      : "";
    const results = testResults(report);
    return {
      ...results,
      passes: [...results.files.values()].every((s) => s === "passed"),
      builds: log.split("build").length - 1,
      events: log.trim().split("\n").filter(Boolean),
      evidence: evidence(results.passed),
      provenance: [...results.observations.values()].flat(),
    };
  };
  return { edit, observations, run, state };
}

test("a corrected assertion judges the saved observation and keeps its date", () => {
  const { edit, observations, run } = project();
  edit(CASE, 'toBe("terminated")', 'toBe("fail")');
  const live = run();
  expect(live).toMatchObject({ passes: false, builds: 1, evidence: [] });
  expect(live.events).toEqual(["fixture", "build", "cleanup"]);
  const [file] = observations();
  expect(fs.statSync(file!).mode & 0o777).toBe(0o600);

  // As if the live batch ran on an earlier day.
  const before = readJson(file!);
  const finishedAt = "2026-12-16T10:31:00.000Z";
  fs.writeFileSync(file!, JSON.stringify({ ...before, finishedAt }));

  edit(CASE, 'toBe("fail")', 'toBe("terminated")');
  const recheck = run();
  expect(recheck).toMatchObject({ passes: true, builds: 0, events: [] });
  expect(recheck.evidence).toMatchObject([
    { name: TITLE, verifiedAt: "2026-12-16" },
  ]);
  expect(recheck.provenance).toEqual([
    {
      module: OBSERVED,
      key: live.provenance[0]!.key,
      sha256: live.provenance[0]!.sha256,
      startedAt: before.startedAt,
      finishedAt,
      observedBy: TITLE,
      reused: true,
    },
  ]);

  // The saved answers can also fail a changed assertion.
  edit(CASE, "toBeLessThan(minutes(33))", "toBeLessThan(minutes(31))");
  expect(run()).toMatchObject({ passes: false, builds: 0, evidence: [] });
}, 60_000);

test("a change to the observation, its imports or its inputs observes again", () => {
  const { edit, observations, run, state } = project();
  expect(run()).toMatchObject({ passes: true, builds: 1 });
  expect(run()).toMatchObject({ passes: true, builds: 0 });
  edit(OBSERVED, "seq 1 90", "seq 1 95");
  expect(run()).toMatchObject({ passes: true, builds: 1 });
  edit(HELPERS, "const start", "// A comment.\nconst start");
  expect(run()).toMatchObject({ passes: true, builds: 1 });
  edit("pnpm-lock.yaml", "lockfileVersion", "# A comment.\nlockfileVersion");
  expect(run()).toMatchObject({ passes: true, builds: 1 });
  state({ account: "two" });
  const last = run();
  expect(last).toMatchObject({ passes: true, builds: 1 });
  expect(last.evidence).toMatchObject([{ verifiedAt: today() }]);
  // Each earlier observation stays, and none names the account.
  expect(observations()).toHaveLength(5);
  for (const file of observations())
    expect(fs.readFileSync(file, "utf8")).not.toMatch(/"(one|two)"/);
}, 60_000);

test("an observation is not reused after failed cleanup, damage or --force", () => {
  const { observations, run, state } = project();
  state({ cleanupFails: true });
  expect(run()).toMatchObject({ passes: false, builds: 1 });
  expect(observations()).toEqual([]);
  state();
  expect(run()).toMatchObject({ passes: true, builds: 1 });

  const [file] = observations();
  const text = fs.readFileSync(file!, "utf8");
  fs.writeFileSync(file!, text.replace('"terminated"', '"fail"'));
  expect(run()).toMatchObject({ passes: true, builds: 1 });

  // A saved observation can't show that the provider has changed since.
  state({ outcome: "fail" });
  expect(run()).toMatchObject({ passes: true, builds: 0 });
  const force = { BLUEPRINTS_OBSERVE_AFTER: new Date().toISOString() };
  expect(run(force)).toMatchObject({ passes: false, builds: 1 });
  expect(run()).toMatchObject({ passes: false, builds: 0 });

  // Without a named run there is nowhere to save or find observations.
  expect(run({ BLUEPRINTS_OBSERVATIONS: "" })).toMatchObject({ builds: 1 });
}, 60_000);

test("a run keeps the provenance of its latest batch", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "run-"));
  onTestFinished(() => fs.rmSync(dir, { recursive: true, force: true }));
  const observation = {
    module: OBSERVED,
    key: "key",
    sha256: "hash",
    startedAt: "2026-12-16T10:00:00.000Z",
    finishedAt: "2026-12-16T10:31:00.000Z",
    observedBy: TITLE,
    reused: true,
  };
  const batch = {
    files: new Map([[CASE, "passed"]]),
    passed: [{ path: CASE, name: TITLE, verifiedAt: "2026-12-16" }],
    success: true,
  };
  startBatch(
    "a",
    dir,
  )({
    ...batch,
    observations: new Map([[CASE, [observation]]]),
  });
  // A batch that reuses the whole file keeps it.
  startBatch(
    "a",
    dir,
  )({
    files: new Map(),
    passed: [],
    success: true,
    reused: true,
  });
  expect(readRun("a", dir).observations).toEqual({ [CASE]: [observation] });
  startBatch("a", dir)(batch);
  expect(readRun("a", dir).observations).toEqual({});
});
