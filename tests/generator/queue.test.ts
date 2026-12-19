import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { expect, onTestFinished, test } from "vitest";
import { withTestLock } from "../../cli/lib/files/test-run.ts";
import {
  queueBatch,
  readRun,
  startBatch,
  waitForBatch,
} from "../../cli/lib/files/runs.ts";

function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "queue-"));
  onTestFinished(() => fs.rmSync(dir, { recursive: true, force: true }));
  const lock = path.join(dir, "notation-blueprints-live.lock");
  return { dir, lock, interrupted: lock + ".interrupted" };
}
const deadPid = () => spawnSync(process.execPath, ["-e", ""]).pid;

test("queued runs wait for the owner and never overlap", async () => {
  const { dir } = setup();
  let active = 0;
  let most = 0;
  let waited = 0;
  const run = async () => {
    most = Math.max(most, ++active);
    await sleep(30);
    active--;
  };
  const queue = { pollMs: 5, onWait: () => void waited++ };
  await Promise.all(
    Array.from({ length: 5 }, () => withTestLock(run, { dir, queue })),
  );
  expect(most).toBe(1);
  expect(waited).toBeGreaterThanOrEqual(4);
  expect(fs.readdirSync(dir)).toEqual([]);
});

test("a queued run starts after a failed run whose tests settled", async () => {
  const { dir } = setup();
  const failed = withTestLock(
    async () => {
      await sleep(30);
      throw new Error("assertion failed");
    },
    { dir },
  );
  const next = withTestLock(async () => "ran", { dir, queue: { pollMs: 5 } });
  await expect(failed).rejects.toThrow("assertion failed");
  expect(await next).toBe("ran");
});

test("a queued run refuses to follow unsettled tests until a person clears them, while a direct run may start", async () => {
  const { dir, lock, interrupted } = setup();
  const owner = withTestLock(
    async (tests) => {
      tests.unsettled = true;
      await sleep(30);
      throw new Error("aborted");
    },
    { dir },
  );
  let ran = false;
  const queued = () =>
    withTestLock(async () => void (ran = true), { dir, queue: { pollMs: 5 } });
  const next = queued();
  await Promise.all([
    expect(owner).rejects.toThrow("aborted"),
    expect(next).rejects.toThrow(/interrupted/),
  ]);
  await expect(queued()).rejects.toThrow(/interrupted/);
  expect(ran).toBe(false);
  expect(fs.existsSync(lock)).toBe(false);
  expect(await withTestLock(async () => "direct", { dir })).toBe("direct");
  expect(fs.existsSync(interrupted)).toBe(true);
  fs.rmSync(interrupted);
  await queued();
  expect(ran).toBe(true);
});

test("a queued run never takes the lock of a dead owner or a lock without an owner", async () => {
  const { dir, lock } = setup();
  for (const text of [JSON.stringify({ pid: deadPid(), cwd: "/gone" }), ""]) {
    fs.writeFileSync(lock, text);
    await expect(
      withTestLock(async () => 1, { dir, queue: { pollMs: 5 } }),
    ).rejects.toThrow(/exited without releasing/);
    expect(fs.readFileSync(lock, "utf8")).toBe(text);
  }
});

test("a cancelled wait leaves the owner's lock, and a run releases only its own", async () => {
  const { dir, lock } = setup();
  const text = JSON.stringify({ pid: process.pid, cwd: "/owner" });
  fs.writeFileSync(lock, text);
  const controller = new AbortController();
  let ran = false;
  const waiting = withTestLock(async () => void (ran = true), {
    dir,
    queue: { signal: controller.signal, onWait: () => controller.abort() },
  });
  await expect(waiting).rejects.toThrow(/abort/i);
  expect(ran).toBe(false);
  expect(fs.readdirSync(dir)).toEqual([path.basename(lock)]);

  fs.rmSync(lock);
  await withTestLock(async () => fs.writeFileSync(lock, text), { dir });
  expect(fs.readFileSync(lock, "utf8")).toBe(text);
});

test("waiting for a run covers its queued batch, not the result before it", async () => {
  const { dir } = setup();
  const batch = {
    files: new Map([["tests/a.test.ts", "passed"]]),
    passed: [],
    success: true,
  };
  startBatch("example", dir)(batch);
  const dequeue = queueBatch("example", dir);
  // The queued batch of another run whose name starts the same is ignored.
  queueBatch("example-2", dir);
  await expect(waitForBatch("example", 1, dir)).rejects.toThrow(/Timed out/);
  const finish = startBatch("example", dir);
  dequeue();
  const waiting = waitForBatch("example", 3000, dir);
  finish({ ...batch, files: new Map([["tests/a.test.ts", "failed"]]) });
  expect((await waiting).status).toBe("failed");
  expect(readRun("example", dir).status).toBe("failed");

  const child = spawn(process.execPath, ["-e", ""]);
  await new Promise((resolve) => child.on("exit", resolve));
  fs.writeFileSync(path.join(dir, `example.${child.pid}.queued`), "");
  await expect(waitForBatch("example", 3000, dir)).rejects.toThrow(
    /exited before it started/,
  );
  queueBatch("example", dir)();
  expect((await waitForBatch("example", 3000, dir)).status).toBe("failed");
});

test("a queued run pauses while another run takes over the lock of a dead owner", async () => {
  const { dir, lock } = setup();
  fs.writeFileSync(
    lock,
    JSON.stringify({ pid: deadPid(), cwd: "/gone", id: "dead" }),
  );
  const claim = `${lock}.dead`;
  fs.writeFileSync(claim, "");
  let checks = 0;
  const isRecoverable = () => ++checks > 0;
  const next = withTestLock(async () => "ran", {
    dir,
    isRecoverable,
    queue: { pollMs: 20 },
  });
  await sleep(200);
  expect(checks).toBeLessThan(50);
  fs.rmSync(claim);
  expect(await next).toBe("ran");
});
