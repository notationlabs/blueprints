import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import { accountId, bucketName, r2, removeBucket } from "../client.ts";

const created: string[] = [];

afterAll(async () => {
  for (const name of created) {
    await removeBucket(name);
  }
});

// The lag was seen in some PUTs, not all. The test stops after two PUTs that
// show it, so that a run makes few PUTs.
const MAX_PUTS = 20;
const STOP_AFTER = 2;
const INTERVAL_MS = 250;
// Stale reads were seen 11 and 12 s after a PUT.
const WINDOW_MS = 15_000;
// The pause after a window's reads have answered, before the next PUT. It
// keeps the GETs under Cloudflare's limit of 1200 calls in 5 minutes.
const GAP_MS = 4_000;
// Before the first PUT, the GET must read the created state this many times
// in a row.
const SETTLED_READS = 20;

interface Read {
  /** Milliseconds from the PUT's answer to the GET's request. */
  ms: number;
  /** Milliseconds from the PUT's answer to the GET's answer. */
  answeredMs: number;
  isNew: boolean;
}

interface Put {
  /** UTC time of the PUT's answer. */
  at: string;
  enabled: boolean;
  reads: Read[];
}

/**
 * Returns the reads that gave the previous `enabled` and that were sent after
 * an earlier read had answered with the new one.
 */
function flaps(put: Put): Read[] {
  const firstNew = Math.min(
    ...put.reads.filter((r) => r.isNew).map((r) => r.answeredMs),
  );
  return put.reads.filter((r) => r.ms > firstNew && !r.isNew);
}

test(
  "after a PUT that changes the r2.dev domain's enabled, the GET can give the previous enabled for seconds, also after a read that gave the new one",
  async () => {
    const name = bucketName("mdom-lag");
    await r2.createBucket({ account_id: accountId, name });
    created.push(name);
    const bucket = { account_id: accountId, bucket_name: name };

    let run = 0;
    const settleStart = Date.now();
    while (run < SETTLED_READS) {
      expect(Date.now() - settleStart).toBeLessThan(60_000);
      run = (await r2.getManagedDomain(bucket)).enabled === false ? run + 1 : 0;
      await sleep(INTERVAL_MS);
    }

    const puts: Put[] = [];
    for (let i = 0; i < MAX_PUTS; i++) {
      if (i > 0) await sleep(GAP_MS);
      const enabled = i % 2 === 0;
      await r2.putManagedDomain({ ...bucket, enabled });
      const start = Date.now();
      const put: Put = {
        at: new Date(start).toISOString(),
        enabled,
        reads: [],
      };
      puts.push(put);
      // The reads overlap: one starts every 250 ms, whether or not the
      // earlier ones have answered, so that a slow GET doesn't stretch the
      // window. The window ends before the next PUT.
      const pending: Promise<Read>[] = [];
      for (let k = 0; k * INTERVAL_MS < WINDOW_MS; k++) {
        const wait = start + k * INTERVAL_MS - Date.now();
        if (wait > 0) await sleep(wait);
        const ms = Date.now() - start;
        pending.push(
          r2.getManagedDomain(bucket).then((body) => ({
            ms,
            answeredMs: Date.now() - start,
            isNew: body.enabled === enabled,
          })),
        );
      }
      put.reads = await Promise.all(pending);
      if (puts.filter((p) => flaps(p).length > 0).length >= STOP_AFTER) break;
    }

    for (const [i, put] of puts.entries()) {
      const marks = put.reads
        .map((r) => `${(r.ms / 1000).toFixed(2)}:${r.isNew ? "N" : "o"}`)
        .join(" ");
      console.log(`PUT ${i + 1} at ${put.at} sent enabled ${put.enabled}`);
      console.log(`  ${marks}`);
    }

    const lagged = puts.filter((p) => flaps(p).length > 0);
    const stale = (p: Put) => p.reads.filter((r) => !r.isNew);
    const lastStale = Math.max(
      ...lagged.map((p) => Math.max(...stale(p).map((r) => r.ms))),
    );
    console.log(
      `PUTs: ${puts.length}; with a stale read after a new read: ${lagged.length}; ` +
        `stale reads: ${puts.map((p) => stale(p).length).join(",")} of ${puts.map((p) => p.reads.length).join(",")}; ` +
        `stale reads after a new read: ${puts.map((p) => flaps(p).length).join(",")}; ` +
        `latest stale read in a lagged PUT sent at: ${lastStale} ms`,
    );

    expect(lagged.length).toBeGreaterThan(0);
  },
  15 * 60_000,
);
