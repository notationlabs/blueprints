import fs from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { z } from "zod";
import type { Test } from "../../../schema/index.d.ts";
import { readJson } from "../../utils/json.ts";
import {
  isExpired,
  type Times,
} from "../../../evidence-cache/shared/protocol.ts";
import { localAccount } from "./account.ts";
import type { ClientParts } from "./client-parts.ts";
import { environmentKey } from "./environment.ts";
import type { Inputs } from "./fingerprints.ts";
import { isAlive } from "../../utils/process.ts";

export const runName = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/);
export const runDirectory = "node_modules/.cache/blueprints/runs";

/** Where the provider answers that a test judged came from. */
export type Provenance = {
  /** The module that made the observation. */
  module: string;
  /** Identifies the code, config and account that made the observation. */
  key: string;
  /** The variables that identify the account, and the hash of their values. */
  environment: { names: string[]; key: string };
  /** The hash of the observed value. */
  sha256: string;
  startedAt: string;
  finishedAt: string;
  /** The name of the test that made the observation. */
  observedBy: string;
  /** Whether the test judged a saved observation. */
  reused: boolean;
};

/** The last result of a test file. */
export type FileResult = Times & {
  status: "passed" | "failed";
  /** The {@link localAccount} that the file ran against. */
  account?: string;
  /** Whether the result is of another run, from the shared cache. */
  shared?: boolean;
};

export type Run = {
  status: "running" | "passed" | "failed" | "incomplete";
  pid: number;
  failed: string[];
  passed: Test[];
  /** The fingerprint of each test file whose last batch passed. */
  fingerprints?: Record<string, string>;
  /** When and against which account each test file last ran. */
  results?: Record<string, FileResult>;
  /** The observations that each test file judged in its last batch. */
  observations?: Record<string, Provenance[]>;
  /** The inputs behind each fingerprint, to explain why a file runs again. */
  inputs?: Record<string, Pick<Inputs, "flags" | "files">>;
  /** The parts of the generated clients among the inputs, by their hash. */
  clients?: Record<string, ClientParts>;
  /**
   * The client methods that each file called in its last passing batch. A file
   * whose calls aren't all known is absent.
   */
  calls?: Record<string, string[]>;
  /**
   * How method-level reuse would have done so far. It is only reported, so the
   * files that it would skip still run.
   */
  trial?: { skipped: number; failed: { file: string; at: string }[] };
};

function file(name: string, dir: string) {
  return path.join(dir, runName.parse(name) + ".json");
}

export function readRun(name: string, dir = runDirectory): Run {
  const target = file(name, dir);
  if (!fs.existsSync(target)) throw new Error("Unknown test run: " + name);
  return readJson(target);
}

/** Reads a named run, or returns undefined when there is none. */
export function findRun(name: string, dir = runDirectory): Run | undefined {
  return fs.existsSync(file(name, dir)) ? readRun(name, dir) : undefined;
}

// The processes that wait to start a batch of the run.
function queued(name: string, dir: string) {
  if (!fs.existsSync(dir)) return [];
  const prefix = runName.parse(name) + ".";
  return fs
    .readdirSync(dir)
    .filter((entry) => entry.startsWith(prefix) && entry.endsWith(".queued"))
    .map((entry) => ({
      pid: Number(entry.slice(prefix.length, -".queued".length)),
      marker: path.join(dir, entry),
    }));
}

/**
 * Marks a batch as waiting for the test lock, so that `waitForBatch` doesn't
 * return the result of the batch before it. Returns a function that removes
 * the mark, to call once the batch has started or stopped waiting.
 */
export function queueBatch(name: string, dir = runDirectory) {
  // A queued batch that was killed started no tests, so its mark can go.
  for (const { pid, marker } of queued(name, dir))
    if (!isAlive(pid)) fs.rmSync(marker, { force: true });
  fs.mkdirSync(dir, { recursive: true });
  const marker = path.join(dir, `${runName.parse(name)}.${process.pid}.queued`);
  fs.writeFileSync(marker, "", { mode: 0o600 });
  return () => fs.rmSync(marker, { force: true });
}

/** Throws when the last batch of a run didn't end, so that none can follow. */
export function assertComplete(run: Run | undefined) {
  if (run?.status === "running" || run?.status === "incomplete")
    throw new Error(
      "Incomplete run. Check fixture cleanup and start a fresh run.",
    );
}

// The test lock serialises writers. Atomic replacement also lets a waiter read during a batch.
export function startBatch(name: string, dir = runDirectory) {
  const target = file(name, dir);
  const previous = fs.existsSync(target) ? readRun(name, dir) : undefined;
  assertComplete(previous);
  fs.mkdirSync(dir, { recursive: true });
  const save = (run: Run) => {
    fs.writeFileSync(target + ".tmp", JSON.stringify(run, null, 2) + "\n", {
      mode: 0o600,
    });
    fs.renameSync(target + ".tmp", target);
  };
  const current: Run = {
    pid: process.pid,
    status: "running",
    passed: previous?.passed ?? [],
    failed: previous?.failed ?? [],
    fingerprints: previous?.fingerprints ?? {},
    results: previous?.results ?? {},
    observations: previous?.observations ?? {},
    inputs: previous?.inputs ?? {},
    clients: previous?.clients ?? {},
    calls: previous?.calls ?? {},
    trial: previous?.trial ?? { skipped: 0, failed: [] },
  };
  save(current);
  /**
   * Records a batch. Its files replace their previous results. A file that
   * the batch reused keeps its previous evidence and date.
   */
  return (batch?: {
    files: Map<string, string>;
    passed: Test[];
    success: boolean;
    /** The fingerprints of the batch's files, from before they ran. */
    fingerprints?: Map<string, string>;
    /** When the batch's files were judged, and against which account. */
    results?: Map<string, FileResult>;
    /** The run with the shared evidence that the batch reused. */
    adopted?: Run;
    observations?: Map<string, Provenance[]>;
    /** The inputs that the fingerprints are of. */
    inputs?: Map<string, Inputs>;
    /** The client methods that the batch's files called, where known. */
    calls?: Map<string, string[]>;
    /** The batch's files that method-level reuse would have skipped. */
    skippable?: string[];
    /** Whether the batch reused files. A batch that reused all ran none. */
    reused?: boolean;
    /**
     * Whether the batch made no provider calls. It then left no fixtures, so
     * the run stays usable even if the batch judged no file.
     */
    replay?: boolean;
  }) => {
    if (
      !batch ||
      (!batch.replay &&
        ((!batch.files.size && !(batch.success && batch.reused)) ||
          (!batch.success && ![...batch.files.values()].includes("failed"))))
    ) {
      save({ ...current, status: "incomplete" });
      return;
    }
    const base = { ...current, ...batch.adopted };
    // A failed hook invalidates even a previous pass of the same file.
    const failed = base.failed.filter((f) => !batch.files.has(f));
    for (const [f, status] of batch.files)
      if (status === "failed") failed.push(f);
    const fingerprints = { ...base.fingerprints };
    const observations = { ...base.observations };
    const results = { ...base.results };
    const inputs = { ...base.inputs };
    const calls = { ...base.calls };
    const clients = { ...base.clients };
    for (const [f, status] of batch.files) {
      const fingerprint = batch.fingerprints?.get(f);
      if (status === "passed" && fingerprint) fingerprints[f] = fingerprint;
      else delete fingerprints[f];
      const result = batch.results?.get(f);
      if (result) results[f] = result;
      else delete results[f];
      const observed = batch.observations?.get(f);
      if (observed?.length) observations[f] = observed;
      else delete observations[f];
      const input = batch.inputs?.get(f);
      if (fingerprints[f] && input) {
        inputs[f] = { flags: input.flags, files: input.files };
        Object.assign(clients, input.clients);
      } else delete inputs[f];
      const called = batch.calls?.get(f);
      // A saved observation stands for calls that this batch didn't make.
      if (inputs[f] && called && !observed?.some((o) => o.reused))
        calls[f] = called;
      else delete calls[f];
    }
    const used = new Set(
      Object.values(inputs).flatMap(({ files }) => Object.values(files)),
    );
    for (const hash of Object.keys(clients))
      if (!used.has(hash)) delete clients[hash];
    const ran = (batch.skippable ?? []).filter((f) => batch.files.has(f));
    const trial = {
      skipped: current.trial!.skipped + ran.length,
      failed: [
        ...current.trial!.failed,
        ...ran
          .filter((f) => batch.files.get(f) === "failed")
          .map((f) => ({ file: f, at: new Date().toISOString() })),
      ],
    };
    save({
      pid: process.pid,
      status: failed.length ? "failed" : "passed",
      failed,
      passed: [
        ...base.passed.filter((t) => !batch.files.has(t.path)),
        ...batch.passed,
      ],
      fingerprints,
      results,
      observations,
      inputs,
      clients,
      calls,
      trial,
    });
  };
}

export async function waitForBatch(
  name: string,
  timeoutMs: number,
  dir = runDirectory,
) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    // A batch saves its run before it removes its mark, so the marks are read
    // before the run.
    const waiting = queued(name, dir);
    if (waiting.length) {
      if (!waiting.some(({ pid }) => isAlive(pid)))
        throw new Error("The queued batch exited before it started.");
    } else {
      const run = readRun(name, dir);
      if (run.status !== "running") return run;
      if (!isAlive(run.pid))
        throw new Error(
          "Test process exited without a result. Check fixture cleanup.",
        );
    }
    const left = deadline - Date.now();
    if (left <= 0)
      throw new Error(
        "Timed out waiting for " + name + ". The test process was not stopped.",
      );
    await sleep(Math.min(1000, left));
  }
}

/** Whether the observations that a file judged are of the current account. */
export const sameAccount = (observations: Provenance[] = []) =>
  observations.every(
    ({ environment }) =>
      environment?.key === environmentKey(environment?.names ?? []) &&
      environment?.key !== undefined,
  );

/**
 * Whether a run's evidence can stand for running the file now. The file must
 * have passed with the same fingerprint against the same account, which the
 * observations that it judged must be of too, and the pass must not be old.
 */
export function isReusable(
  run: Pick<Run, "fingerprints" | "observations" | "results"> | undefined,
  file: string,
  fingerprint: string,
) {
  const result = run?.results?.[file];
  return (
    run?.fingerprints?.[file] === fingerprint &&
    result?.status === "passed" &&
    result.account === localAccount() &&
    !isExpired(result, Date.now()) &&
    sameAccount(run.observations?.[file])
  );
}

/**
 * Splits test files into those whose evidence a named run can reuse, and those
 * to run. A file is reused if it {@link isReusable} and isn't in `forced`.
 */
export function partition(
  run: Pick<Run, "fingerprints" | "observations" | "results"> | undefined,
  fingerprints: Map<string, string>,
  forced: ReadonlySet<string> = new Set(),
) {
  const reused: string[] = [];
  const execute: string[] = [];
  for (const [file, fingerprint] of fingerprints) {
    const reusable = !forced.has(file) && isReusable(run, file, fingerprint);
    (reusable ? reused : execute).push(file);
  }
  return { reused, execute };
}
