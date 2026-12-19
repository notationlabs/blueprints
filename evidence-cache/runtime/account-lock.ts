import { DurableObject } from "cloudflare:workers";
import { $durableObject } from "@notation/cloudflare/workers";
import type { AcquireRequest, AcquireResponse } from "../shared/protocol.ts";

type Lock = Omit<AcquireRequest, "account"> & { since: number; seen: number };

/**
 * The lock on one provider account. It never expires, since a machine that lost
 * its connection can still be running tests. A person releases the lock of a
 * machine that stopped, once they know that its tests and fixtures are gone.
 */
export class AccountLock extends DurableObject {
  #read() {
    return this.ctx.storage.kv.get<Lock>("lock");
  }

  async acquire({
    id,
    machine,
    name,
  }: Omit<AcquireRequest, "account">): Promise<AcquireResponse> {
    const now = Date.now();
    const lock = this.#read();
    // A machine runs one batch at a time, which its local lock ensures. A lock
    // that it left behind is of a batch that ended.
    if (lock && lock.machine !== machine)
      return {
        acquired: false,
        holder: {
          id: lock.id,
          name: lock.name,
          held: now - lock.since,
          silent: now - lock.seen,
        },
      };
    this.ctx.storage.kv.put<Lock>("lock", {
      id,
      machine,
      name,
      since: now,
      seen: now,
    });
    return { acquired: true };
  }

  async renew(id: string) {
    const lock = this.#read();
    if (lock?.id !== id) return false;
    this.ctx.storage.kv.put<Lock>("lock", { ...lock, seen: Date.now() });
    return true;
  }

  async release(id: string) {
    if (this.#read()?.id !== id) return false;
    this.ctx.storage.kv.delete("lock");
    return true;
  }
}

export const accountLock = $durableObject({
  id: "account-lock",
  class: AccountLock,
});
