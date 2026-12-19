import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import {
  acquireResponse,
  type Holder,
  holdResponse,
} from "../../../evidence-cache/shared/protocol.ts";
import { lockedAccount } from "../providers/identity.ts";
import type { Provider } from "./account.ts";
import { type CacheClient, reason } from "./cache-client.ts";
import { userCacheDirectory } from "./outbox.ts";

const RENEW_MS = 20_000;
const SILENT_MS = 2 * 60_000;

/** An ID that stays the same for all the worktrees of this machine. */
function machineId(dir = userCacheDirectory()) {
  const file = path.join(dir, "machine-id");
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  try {
    fs.writeFileSync(file, randomUUID(), { flag: "wx", mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }
  return fs.readFileSync(file, "utf8").trim();
}

const minutes = (ms: number) => {
  const count = Math.max(1, Math.round(ms / 60_000));
  return `${count} minute${count === 1 ? "" : "s"}`;
};

const describe = (provider: Provider, { name, held }: Holder) =>
  `${name} has been running live tests against the same ${provider} account for ${minutes(held)}`;

const clear = (provider: Provider, { id, name }: Holder) =>
  `If that run was interrupted, run on ${name}: pok teardown. If that machine is lost, verify that its tests stopped and its fixtures are gone, then run: pok unlock ${provider} --id ${id}`;

const BYPASS =
  "Use --without-shared-lock only when you know that no other machine is testing.";

/** Waits for the lock instead of failing when another machine has it. */
export type SharedQueue = {
  signal?: AbortSignal;
  /** Called when the lock has another holder than before. */
  onWait?: (message: string) => void;
  pollMs?: number;
};

/**
 * Locks provider accounts for this machine, so that no other machine runs live
 * tests against them. Take the local test lock first, since a batch takes over
 * a shared lock that an earlier batch of the same machine left behind. Clean up
 * after that batch before the lock is released.
 */
export function sharedLock(
  post: CacheClient,
  warn: (message: string) => void,
  {
    queue,
    account = lockedAccount,
    machine = machineId(),
    name = os.hostname(),
    renewMs = RENEW_MS,
  }: {
    queue?: SharedQueue;
    account?: (provider: Provider) => Promise<string | undefined>;
    machine?: string;
    name?: string;
    renewMs?: number;
  } = {},
) {
  const id = randomUUID();
  const held = new Map<Provider, string>();
  let renewing: NodeJS.Timeout | undefined;

  const renew = async () => {
    for (const [provider, key] of held) {
      // A missed renewal is harmless, as the lock doesn't expire.
      const answer = await post(
        "/v1/lock/renew",
        { account: key, id },
        holdResponse,
      ).catch(() => undefined);
      if (!answer || answer.held || !held.has(provider)) continue;
      held.delete(provider);
      warn(
        `Someone released this run's lock on the ${provider} account, so another machine may be testing at the same time.`,
      );
    }
  };

  async function take(provider: Provider, key: string) {
    const request = { account: key, id, machine, name };
    const attempt = () => post("/v1/lock/acquire", request, acquireResponse);
    let waitingFor: string | undefined;
    let answered = Date.now();
    for (;;) {
      queue?.signal?.throwIfAborted();
      const answer = await attempt().catch((error: unknown) => {
        // A wait survives a short loss of the connection.
        if (waitingFor && Date.now() - answered < SILENT_MS) return;
        throw new Error(
          `Can't reach the lock that other machines share for the ${provider} account: ${reason(error)}. ${BYPASS}`,
        );
      });
      if (answer) {
        answered = Date.now();
        if (answer.acquired) return;
        const { holder } = answer;
        const who = describe(provider, holder);
        if (!queue)
          throw new Error(
            `${who}. Add --queue to wait. ${clear(provider, holder)}`,
          );
        if (holder.silent > SILENT_MS)
          throw new Error(
            `${who}, but was last heard of ${minutes(holder.silent)} ago. ${clear(provider, holder)}`,
          );
        if (waitingFor !== holder.id) queue.onWait?.(`Waiting, as ${who}.`);
        waitingFor = holder.id;
      }
      await sleep(queue!.pollMs ?? 10_000, undefined, {
        signal: queue!.signal,
      });
    }
  }

  return {
    /**
     * Takes the locks that this run doesn't have yet. Returns whether it took
     * any, in which case another machine may have finished a batch meanwhile.
     */
    async acquire(providers: Iterable<Provider>) {
      // The same order on every machine, so that two can't wait for each other.
      const missing = [...new Set(providers)]
        .filter((p) => !held.has(p))
        .sort();
      for (const provider of missing) {
        const key = await account(provider);
        if (!key)
          throw new Error(
            `Can't confirm the ${provider} account, so it can't be locked for this machine. Check the credentials. ${BYPASS}`,
          );
        await take(provider, key);
        held.set(provider, key);
        renewing ??= setInterval(() => void renew(), renewMs).unref();
      }
      return missing.length > 0;
    },

    /**
     * Releases the locks. After unsettled tests it keeps them, as the tests may
     * still be running or may have left fixtures.
     */
    async release(unsettled: boolean) {
      clearInterval(renewing);
      renewing = undefined;
      for (const [provider, key] of held) {
        const command = `pok unlock ${provider} --id ${id}`;
        if (unsettled)
          warn(
            `The tests may have left resources, so other machines can't test the ${provider} account. To clean up and release the lock, run: pok teardown`,
          );
        else
          await post("/v1/lock/release", { account: key, id }, holdResponse)
            .catch(() =>
              post("/v1/lock/release", { account: key, id }, holdResponse),
            )
            .catch((error: unknown) =>
              warn(
                `Can't release the lock on the ${provider} account: ${reason(error)}. Other machines can't test it until this machine runs another batch or: ${command}`,
              ),
            );
      }
      held.clear();
    },
  };
}
