import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { isAlive } from "../../utils/process.ts";
import { userCacheDirectory } from "./outbox.ts";

export type Owner = { pid: number; cwd: string; id?: string };

/** Shared by a run and the lock that it runs under. */
export type LiveTests = {
  /**
   * Whether tests may be calling the provider or may have left fixtures. A run
   * sets it before its tests start and clears it once they and their cleanup
   * have finished.
   */
  unsettled: boolean;
  /**
   * The ID of the lock. A run that failed to clean up after another one sets it
   * to the ID of that one's lock, so that the next run can try again.
   */
  id: string;
};

type Options = {
  dir?: string;
  /**
   * Whether the run can clean up after an earlier one with this lock ID. It
   * then takes over the lock if that run exited without releasing it.
   */
  isRecoverable?: (id: string) => boolean;
  /** Waits for the lock instead of failing when another run owns it. */
  queue?: {
    /** Stops waiting. It has no effect once the run has started. */
    signal?: AbortSignal;
    /** Called once for each owner that the run waits for. */
    onWait?: (owner: Owner) => void;
    pollMs?: number;
  };
};

function read(file: string) {
  try {
    return fs.readFileSync(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
    throw error;
  }
}

function parseOwner(text: string): Owner | undefined {
  try {
    const owner = JSON.parse(text);
    if (Number.isInteger(owner.pid) && owner.pid > 0) return owner;
  } catch {
    return;
  }
}

// Links a complete file into place, so that a waiting run never reads a lock
// that has no owner yet.
function acquire(lock: string, text: string) {
  const draft = `${lock}.${randomUUID()}`;
  fs.writeFileSync(draft, text, { flag: "wx", mode: 0o600 });
  try {
    fs.linkSync(draft, lock);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") return false;
    throw error;
  } finally {
    fs.rmSync(draft, { force: true });
  }
}

async function waitForOwner(
  lock: string,
  { signal, onWait, pollMs = 1000 }: NonNullable<Options["queue"]>,
  isRecoverable: NonNullable<Options["isRecoverable"]>,
) {
  const text = read(lock);
  if (text === undefined) return;
  const owner = parseOwner(text);
  if (owner) onWait?.(owner);
  for (;;) {
    const gone = !!owner && !isAlive(owner.pid);
    // Earlier versions create the lock before they write its owner.
    if (!owner) await sleep(pollMs, undefined, { signal });
    // An owner can release the lock and exit between the two checks.
    if (read(lock) !== text) return;
    if (gone && owner.id && isRecoverable(owner.id)) {
      // Another run may be taking over the lock.
      await sleep(pollMs, undefined, { signal });
      return;
    }
    if (gone || !owner)
      throw new Error(
        `The test run that owns ${lock} exited without releasing it. Verify that its tests stopped and its fixtures are gone, then remove the lock.`,
      );
    await sleep(pollMs, undefined, { signal });
  }
}

/**
 * Removes the lock of a run that exited without releasing it, if its resources
 * can be cleaned up. Returns whether the lock may be free now.
 */
function takeOver(
  lock: string,
  own: string,
  isRecoverable: NonNullable<Options["isRecoverable"]>,
) {
  const text = read(lock);
  if (text === undefined) return true;
  const owner = parseOwner(text);
  if (!owner?.id || isAlive(owner.pid) || !isRecoverable(owner.id))
    return false;
  // Only the run that has this file may remove the lock, so it can't remove
  // the new lock of another run that does the same.
  const claim = `${lock}.${owner.id}`;
  if (!acquire(claim, own)) return false;
  try {
    if (read(lock) === text) fs.rmSync(lock, { force: true });
    return true;
  } finally {
    fs.rmSync(claim, { force: true });
  }
}

// Not in the temporary directory, which can differ between two shells.
const lockFile = (dir = userCacheDirectory()) =>
  path.join(dir, "notation-blueprints-live.lock");

/** Removes the mark of an interrupted run whose resources are gone. */
export function clearInterrupted(id: string, dir?: string) {
  const file = lockFile(dir) + ".interrupted";
  const text = read(file);
  if (text && parseOwner(text)?.id === id) fs.rmSync(file, { force: true });
}

/**
 * Runs while no other local run can, since a second run could exhaust the same
 * quota or overwrite the first run's evidence.
 *
 * A run that ends while its tests are unsettled releases the lock but leaves
 * an `.interrupted` file. A person who starts a run can judge whether that is
 * safe, but a queued run can't. So it refuses to start until the file is
 * removed, unless it can clean up after the interrupted run itself. Queued runs
 * start in no particular order.
 */
export async function withTestLock<T>(
  run: (tests: LiveTests) => Promise<T>,
  { dir, queue, isRecoverable = () => false }: Options = {},
) {
  const lock = lockFile(dir);
  const interrupted = lock + ".interrupted";
  const id = randomUUID();
  const text = JSON.stringify({ pid: process.pid, cwd: process.cwd(), id });
  // Someone may have removed this run's lock and started another run.
  const release = () => {
    if (read(lock) === text) fs.rmSync(lock, { force: true });
  };
  fs.mkdirSync(path.dirname(lock), { recursive: true, mode: 0o700 });
  while (!acquire(lock, text)) {
    if (takeOver(lock, text, isRecoverable)) continue;
    if (!queue)
      throw new Error(
        `Another provider test run owns ${lock}. If interrupted, verify cleanup before removing its lock.`,
      );
    await waitForOwner(lock, queue, isRecoverable);
  }
  const tests: LiveTests = { unsettled: false, id };
  try {
    queue?.signal?.throwIfAborted();
    const left = queue && read(interrupted);
    if (left && !isRecoverable(parseOwner(left)?.id ?? ""))
      throw new Error(
        `An earlier test run was interrupted: ${left}. Verify that its tests stopped and its fixtures are gone, then remove ${interrupted}.`,
      );
    return await run(tests);
  } finally {
    // Written before the release, so that the next owner sees it.
    if (tests.unsettled)
      fs.writeFileSync(
        interrupted,
        JSON.stringify({ ...JSON.parse(text), id: tests.id }),
        { mode: 0o600 },
      );
    release();
  }
}
