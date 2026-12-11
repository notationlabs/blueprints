import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import type { CustomDomainMinTLS } from "../../../../blueprints/cloudflare/r2/custom-domain.ts";
import {
  accountId,
  deleteBucketAndDomains,
  domainName,
  makeBucket,
  r2,
  zoneId,
} from "./helpers";

const buckets: string[] = [];

afterAll(async () => {
  for (const name of buckets) {
    await deleteBucketAndDomains(name);
  }
});

// The lag is rare: it was seen once in six PUTs. The test stops after two
// PUTs that show it, so that a run makes few PUTs.
const MAX_PUTS = 27;
const STOP_AFTER = 2;
const INTERVAL_MS = 250;
const WINDOW_MS = 8_000;
// Before the first PUT, the GET must read the created state this many times
// in a row.
const SETTLED_READS = 20;

type State = { enabled: boolean; minTLS: CustomDomainMinTLS };

const STATES: [State, State] = [
  { enabled: true, minTLS: "1.2" },
  { enabled: false, minTLS: "1.0" },
];

interface Read {
  /** Milliseconds from the PUT's answer to the GET's request. */
  ms: number;
  /** Milliseconds from the PUT's answer to the GET's answer. */
  answeredMs: number;
  enabledNew: boolean;
  minTLSNew: boolean;
}

interface Put {
  /** UTC time of the PUT's answer. */
  at: string;
  sent: State;
  reads: Read[];
}

/**
 * Returns the reads that gave the previous `enabled` and the new `minTLS`, and
 * that were sent after an earlier read had answered with the new `enabled`.
 */
function flaps(put: Put): Read[] {
  const firstNew = Math.min(
    ...put.reads.filter((r) => r.enabledNew).map((r) => r.answeredMs),
  );
  return put.reads.filter(
    (r) => r.ms > firstNew && !r.enabledNew && r.minTLSNew,
  );
}

test(
  "after a PUT that changes enabled and minTLS, the GET can give the previous enabled for seconds, also after a read that gave the new one, while minTLS reads new",
  async () => {
    const bucket = await makeBucket("cd-lag");
    buckets.push(bucket);
    const domain = domainName("cd-lag");
    const item = { account_id: accountId, bucket_name: bucket, domain };
    await r2.createCustomDomain({ ...item, zoneId, ...STATES[0] });

    const matches = (body: { enabled: boolean; minTLS?: string }, s: State) =>
      body.enabled === s.enabled && body.minTLS === s.minTLS;

    let run = 0;
    const settleStart = Date.now();
    while (run < SETTLED_READS) {
      expect(Date.now() - settleStart).toBeLessThan(60_000);
      run = matches(await r2.getCustomDomain(item), STATES[0]) ? run + 1 : 0;
      await sleep(INTERVAL_MS);
    }

    const puts: Put[] = [];
    for (let i = 0; i < MAX_PUTS; i++) {
      const sent = STATES[(i + 1) % 2];
      await r2.updateCustomDomain({ ...item, ...sent });
      const start = Date.now();
      const put: Put = { at: new Date(start).toISOString(), sent, reads: [] };
      puts.push(put);
      // A GET takes about 800 ms, so the reads overlap: one starts every
      // 250 ms, whether or not the earlier ones have answered. The window
      // ends before the next PUT.
      const pending: Promise<Read>[] = [];
      for (let k = 0; k * INTERVAL_MS < WINDOW_MS; k++) {
        const wait = start + k * INTERVAL_MS - Date.now();
        if (wait > 0) await sleep(wait);
        const ms = Date.now() - start;
        pending.push(
          r2.getCustomDomain(item).then((body) => ({
            ms,
            answeredMs: Date.now() - start,
            enabledNew: body.enabled === sent.enabled,
            minTLSNew: body.minTLS === sent.minTLS,
          })),
        );
      }
      put.reads = await Promise.all(pending);
      if (puts.filter((p) => flaps(p).length > 0).length >= STOP_AFTER) break;
    }

    for (const [i, put] of puts.entries()) {
      const marks = put.reads
        .map(
          (r) =>
            `${(r.ms / 1000).toFixed(2)}:${r.enabledNew ? "E" : "e"}${r.minTLSNew ? "T" : "t"}`,
        )
        .join(" ");
      console.log(`PUT ${i + 1} at ${put.at} sent ${JSON.stringify(put.sent)}`);
      console.log(`  ${marks}`);
    }

    const lagged = puts.filter((p) => flaps(p).length > 0);
    const lastStale = Math.max(
      ...lagged.map((p) => Math.max(...flaps(p).map((r) => r.ms))),
    );
    console.log(
      `PUTs: ${puts.length}; with stale enabled after a new read: ${lagged.length}; ` +
        `stale enabled reads: ${puts.map((p) => p.reads.filter((r) => !r.enabledNew).length).join(",")}; ` +
        `stale minTLS reads: ${puts.map((p) => p.reads.filter((r) => !r.minTLSNew).length).join(",")}; ` +
        `latest stale enabled read sent at: ${lastStale} ms`,
    );

    expect(lagged.length).toBeGreaterThan(0);
    // minTLS doesn't go back: once a read has answered with the new minTLS,
    // no later read gives the previous one.
    for (const put of puts) {
      const firstNew = Math.min(
        ...put.reads.filter((r) => r.minTLSNew).map((r) => r.answeredMs),
      );
      expect(put.reads.filter((r) => r.ms > firstNew && !r.minTLSNew)).toEqual(
        [],
      );
    }
  },
  15 * 60_000,
);
