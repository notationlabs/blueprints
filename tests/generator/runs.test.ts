import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test, expect } from "vitest";
import {
  type FileResult,
  partition,
  readRun,
  startBatch,
  waitForBatch,
} from "../../cli/lib/files/runs.ts";
import { LIFETIME_MS } from "../../test-cache/shared/protocol.ts";
import { localAccount } from "../../cli/lib/files/account.ts";
import { environmentKey } from "../../cli/lib/files/environment.ts";
import { reconcile } from "../../cli/lib/reports/evidence.ts";
import { readBlueprints } from "../../cli/lib/files/blueprints.ts";
import { listCitations } from "../../cli/lib/queries/citations.ts";

const first = {
  path: "tests/aws/example/a/first.test.ts",
  name: "a",
  verifiedAt: "2026-12-16",
};
const second = {
  ...first,
  path: "tests/aws/example/b/second.test.ts",
  name: "b",
};

const result = (time = Date.now()): FileResult => ({
  status: "passed",
  account: localAccount(),
  judged: time,
  observed: time,
});

test("a file's latest batch replaces old evidence, including on failure", async ({
  onTestFinished,
}) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "run-"));
  onTestFinished(() => fs.rmSync(dir, { recursive: true, force: true }));
  const start = () => startBatch("example", dir);
  const batch = (t: typeof first) => ({
    files: new Map([[t.path, "passed"]]),
    passed: [t],
    success: true,
  });
  start()(batch(first));
  start()(batch(second));
  expect(readRun("example", dir).passed).toEqual([first, second]);
  start()({
    files: new Map([[first.path, "failed"]]),
    passed: [],
    success: false,
  });
  expect(readRun("example", dir)).toMatchObject({
    status: "failed",
    failed: [first.path],
    passed: [second],
  });
  start()(batch(second));
  expect(readRun("example", dir).status).toBe("failed");
  const finish = start();
  const waiting = waitForBatch("example", 2000, dir);
  finish(batch(first));
  expect(await waiting).toMatchObject({
    status: "passed",
    failed: [],
    passed: [second, first],
  });
});

test("a timeout leaves the batch running and an interrupted run cannot be reused", async ({
  onTestFinished,
}) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "run-"));
  onTestFinished(() => fs.rmSync(dir, { recursive: true, force: true }));
  expect(() => startBatch("../escape", dir)).toThrow();
  await expect(waitForBatch("absent", 1, dir)).rejects.toThrow(/Unknown/);
  const finish = startBatch("new", dir);
  await expect(waitForBatch("new", 1, dir)).rejects.toThrow(/Timed out/);
  expect(readRun("new", dir).status).toBe("running");
  finish();
  expect(readRun("new", dir).status).toBe("incomplete");
  expect(() => startBatch("new", dir)).toThrow(/Incomplete/);
});

test("a run reuses only unchanged passing files and keeps their evidence", ({
  onTestFinished,
}) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "run-"));
  onTestFinished(() => fs.rmSync(dir, { recursive: true, force: true }));
  const third = { ...first, path: "tests/aws/example/c/third.test.ts" };
  startBatch(
    "reuse",
    dir,
  )({
    files: new Map([
      [first.path, "passed"],
      [second.path, "passed"],
      [third.path, "failed"],
    ]),
    passed: [first, second],
    success: false,
    fingerprints: new Map([
      [first.path, "1"],
      [second.path, "2"],
      [third.path, "3"],
    ]),
    results: new Map([
      [first.path, result()],
      [second.path, result()],
      [third.path, { ...result(), status: "failed" }],
    ]),
  });
  const run = readRun("reuse", dir);
  expect(run.fingerprints).toEqual({ [first.path]: "1", [second.path]: "2" });
  const newFile = "tests/aws/example/d/new.test.ts";
  // The second file changed, the third failed and the fourth is new.
  expect(
    partition(
      run,
      new Map([
        [first.path, "1"],
        [second.path, "changed"],
        [third.path, "3"],
        [newFile, "4"],
      ]),
    ),
  ).toEqual({
    reused: [first.path],
    execute: [second.path, third.path, newFile],
  });
  expect(partition(undefined, new Map([[first.path, "1"]]))).toEqual({
    reused: [],
    execute: [first.path],
  });

  // A batch that reruns only the third file keeps the others' evidence and dates.
  const fixed = { ...third, verifiedAt: "2026-12-18" };
  startBatch(
    "reuse",
    dir,
  )({
    files: new Map([[third.path, "passed"]]),
    passed: [fixed],
    success: true,
    fingerprints: new Map([[third.path, "3"]]),
    reused: true,
  });
  expect(readRun("reuse", dir)).toMatchObject({
    status: "passed",
    failed: [],
    passed: [first, second, fixed],
    fingerprints: { [first.path]: "1", [second.path]: "2", [third.path]: "3" },
  });

  // A batch that reuses every file runs none and leaves the run as it was.
  startBatch(
    "reuse",
    dir,
  )({
    files: new Map(),
    passed: [],
    success: true,
    reused: true,
  });
  expect(readRun("reuse", dir)).toMatchObject({
    status: "passed",
    passed: [first, second, fixed],
  });

  // A file that fails loses its fingerprint, so the next batch reruns it.
  startBatch(
    "reuse",
    dir,
  )({
    files: new Map([[first.path, "failed"]]),
    passed: [],
    success: false,
    fingerprints: new Map([[first.path, "1"]]),
  });
  expect(readRun("reuse", dir).fingerprints).not.toHaveProperty(first.path);
});

test("reconciliation requires exact path, title and date and ignores unrelated services", () => {
  const service = "cloudflare/vectorize";
  const blueprints = readBlueprints(service).map((f) => f.blueprint);
  const citations = blueprints.flatMap((b) =>
    listCitations(b).map((c) => c.test),
  );
  const matched = new Set(
    citations.map((t) => JSON.stringify([t.path, t.name, t.verifiedAt])),
  ).size;
  expect(matched).toBeGreaterThan(1);
  expect(reconcile(blueprints, [first, ...citations], [service])).toEqual({
    matched,
    missing: [],
    uncited: [],
    relevant: expect.any(Array),
  });
  for (const change of [
    { verifiedAt: "2000-01-01" },
    { name: "new title" },
    { path: "tests/cloudflare/vectorize/unrelated.test.ts" },
  ]) {
    const changed = citations.map((t) =>
      t.name === citations[0]!.name && t.path === citations[0]!.path
        ? { ...t, ...change }
        : t,
    );
    const result = reconcile(blueprints, changed, [service], () => true);
    expect(result.missing).toHaveLength(1);
    expect(result.uncited).toHaveLength(1);
  }
});

test("a pass of a deleted test file doesn't count, also when a blueprint cites it", () => {
  const service = "cloudflare/vectorize";
  const blueprints = readBlueprints(service).map((f) => f.blueprint);
  const citations = blueprints.flatMap((b) =>
    listCitations(b).map((c) => c.test),
  );
  const cited = citations[0]!.path;
  const deleted = { ...first, path: "tests/cloudflare/vectorize/tmp.test.ts" };
  const result = reconcile(
    blueprints,
    [...citations, deleted],
    [service],
    (path) => path !== deleted.path && path !== cited,
  );
  expect(result.uncited).toEqual([]);
  expect(result.missing.length).toBeGreaterThan(0);
  expect(result.missing.every((key) => key.includes(cited))).toBe(true);
  expect(result.relevant).not.toContain(deleted.path);
});

test("a replay that judged no file leaves the run as it was, and the account limits reuse", ({
  onTestFinished,
}) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "run-"));
  onTestFinished(() => {
    delete process.env.RUNS_TEST_ACCOUNT;
    fs.rmSync(dir, { recursive: true, force: true });
  });
  process.env.RUNS_TEST_ACCOUNT = "one";
  const names = ["RUNS_TEST_ACCOUNT"];
  const observation = {
    module: "tests/a.observation.ts",
    key: "key",
    environment: { names, key: environmentKey(names)! },
    sha256: "hash",
    startedAt: "2026-12-16T10:00:00.000Z",
    finishedAt: "2026-12-16T10:31:00.000Z",
    observedBy: "a",
    reused: false,
  };
  const fingerprints = new Map([[first.path, "1"]]);
  startBatch(
    "a",
    dir,
  )({
    files: new Map([[first.path, "passed"]]),
    passed: [first],
    success: true,
    fingerprints,
    observations: new Map([[first.path, [observation]]]),
    results: new Map([[first.path, result()]]),
  });
  const before = readRun("a", dir);
  startBatch(
    "a",
    dir,
  )({
    files: new Map(),
    passed: [],
    success: false,
    replay: true,
  });
  expect(readRun("a", dir)).toEqual(before);

  const reused = () => partition(before, fingerprints).reused;
  expect(reused()).toEqual([first.path]);
  process.env.RUNS_TEST_ACCOUNT = "two";
  expect(reused()).toEqual([]);
  delete process.env.RUNS_TEST_ACCOUNT;
  expect(reused()).toEqual([]);
});

test("a pass is reused only in the same account and region, and until it is old", ({
  onTestFinished,
}) => {
  const set = (name: string, value: string | undefined) => {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  };
  const names = ["AWS_PROFILE", "AWS_REGION", "CLOUDFLARE_ACCOUNT_ID"];
  const saved = names.map((name) => [name, process.env[name]] as const);
  onTestFinished(() => saved.forEach(([name, value]) => set(name, value)));
  for (const name of names) set(name, "one");

  const kv = "tests/cloudflare/kv/a.test.ts";
  const fingerprints = new Map([
    [first.path, "1"],
    [kv, "2"],
  ]);
  const run = (time?: number) => ({
    fingerprints: Object.fromEntries(fingerprints),
    results: {
      [first.path]: result(time),
      [kv]: result(time),
    },
  });
  const original = run();
  const reused = (of: Parameters<typeof partition>[0] = original) =>
    partition(of, fingerprints).reused;
  expect(reused()).toEqual([first.path, kv]);
  for (const name of names) {
    set(name, "two");
    expect(reused(), name).toEqual([]);
    set(name, "one");
  }
  expect(reused(run(Date.now() - LIFETIME_MS + 60_000))).toHaveLength(2);
  expect(reused(run(Date.now() - LIFETIME_MS))).toEqual([]);
  // A run of an earlier version doesn't say which account it was of.
  expect(reused({ ...original, results: undefined })).toEqual([]);
});
