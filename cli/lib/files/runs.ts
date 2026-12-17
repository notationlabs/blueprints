import fs from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { z } from "zod";
import type { Test } from "../../../schema/index.d.ts";
import { readJson } from "../../utils/json.ts";

export const runName = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/);
export const runDirectory = "node_modules/.cache/blueprints/runs";

type Run = {
  status: "running" | "passed" | "failed" | "incomplete";
  pid: number;
  failed: string[];
  passed: Test[];
};

function file(name: string, dir: string) {
  return path.join(dir, runName.parse(name) + ".json");
}

export function readRun(name: string, dir = runDirectory): Run {
  const target = file(name, dir);
  if (!fs.existsSync(target)) throw new Error("Unknown test run: " + name);
  return readJson(target);
}

// The test lock serialises writers. Atomic replacement also lets a waiter read during a batch.
export function startBatch(name: string, dir = runDirectory) {
  const target = file(name, dir);
  const previous = fs.existsSync(target) ? readRun(name, dir) : undefined;
  if (previous?.status === "running" || previous?.status === "incomplete")
    throw new Error(
      "Incomplete run. Check fixture cleanup and start a fresh run.",
    );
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
  };
  save(current);
  return (batch?: {
    files: Map<string, string>;
    passed: Test[];
    success: boolean;
  }) => {
    if (
      !batch ||
      !batch.files.size ||
      (!batch.success && ![...batch.files.values()].includes("failed"))
    ) {
      save({ ...current, status: "incomplete" });
      return;
    }
    // A failed hook invalidates even a previous pass of the same file.
    const failed = current.failed.filter((f) => !batch.files.has(f));
    for (const [f, status] of batch.files)
      if (status === "failed") failed.push(f);
    save({
      pid: process.pid,
      status: failed.length ? "failed" : "passed",
      failed,
      passed: [
        ...current.passed.filter((t) => !batch.files.has(t.path)),
        ...batch.passed,
      ],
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
    const run = readRun(name, dir);
    if (run.status !== "running") return run;
    try {
      process.kill(run.pid, 0);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ESRCH")
        throw new Error(
          "Test process exited without a result. Check fixture cleanup.",
        );
      throw error;
    }
    const left = deadline - Date.now();
    if (left <= 0)
      throw new Error(
        "Timed out waiting for " + name + ". The test process was not stopped.",
      );
    await sleep(Math.min(1000, left));
  }
}
