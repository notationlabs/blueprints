import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import {
  accountId,
  createVersion,
  createWorker,
  modules,
  okCode,
  removeWorkers,
  settle,
  workerName,
  workers,
} from "../helpers.ts";

afterAll(removeWorkers);

const ROUNDS = 6;
const CONCURRENCY = 10;
// Workers that get no new version, read during each round.
const CONTROLS = 5;
const SETTLE_MS = 30_000;
// A read that still fails this long after the create counts as a failure of
// the test, not as lag.
const GIVE_UP_MS = 60_000;
const INTERVAL_MS = 100;

type Miss = { status?: number; code?: string; message: string };

interface Read {
  /** Milliseconds from the create's answer to the first read that passed. */
  ms: number;
  /** The reads that failed or were stale before it. */
  misses: Miss[];
  /** Reads, 100 ms apart, after the first that passed, that failed again. */
  flaps: Miss[];
}

/**
 * Reads until `check` passes on an answer, every 100 ms, and records each
 * refusal, and each answer that `check` rejects, before then.
 */
async function poll<T>(
  read: () => Promise<T>,
  check: (body: T) => string | undefined = () => undefined,
  { recheck = 0 } = {},
): Promise<Read> {
  const started = Date.now();
  const misses: Miss[] = [];
  for (;;) {
    const attempt = await settle(read());
    if (attempt.ok) {
      const stale = check(attempt.body);
      if (stale === undefined) {
        const ms = Date.now() - started;
        const flaps: Miss[] = [];
        for (let i = 0; i < recheck; i++) {
          await sleep(INTERVAL_MS);
          const again = await settle(read());
          if (!again.ok) {
            const { status, code, message } = again.error;
            flaps.push({ status, code, message });
          }
        }
        return { ms, misses, flaps };
      }
      misses.push({ message: stale });
    } else {
      const { status, code, message } = attempt.error;
      misses.push({ status, code, message });
    }
    if (Date.now() - started > GIVE_UP_MS) {
      throw new Error(
        `still failing after ${GIVE_UP_MS} ms: ${JSON.stringify(misses.slice(-3))}`,
      );
    }
    await sleep(INTERVAL_MS);
  }
}

interface Sample {
  worker: "new" | "existing" | "control";
  round: number;
  /** Milliseconds from createWorker's answer to createVersion's, for a new Worker. */
  sinceWorkerMs?: number;
  deploy: boolean;
  by: "id" | "name";
  getVersion: Read;
  getWorker: Read;
  listDeployments: Read;
}

/**
 * Reads the version, the Worker and its deployments at once, right after the
 * version's create answered. With `deploy`, the newest deployment must be of
 * the version.
 */
async function readBack(
  worker: { id: string; name: string },
  versionId: string,
  sample: Pick<Sample, "worker" | "round" | "deploy" | "by" | "sinceWorkerMs">,
): Promise<Sample> {
  const workerId = sample.by === "id" ? worker.id : worker.name;
  const [getVersion, getWorker, listDeployments] = await Promise.all([
    poll(
      () =>
        workers.getVersion({
          account_id: accountId,
          worker_id: workerId,
          version_id: versionId,
        }),
      undefined,
      { recheck: 2 },
    ),
    poll(() =>
      workers.getWorker({ account_id: accountId, worker_id: workerId }),
    ),
    poll(
      () =>
        workers.listDeployments({
          account_id: accountId,
          script_name: worker.name,
        }),
      ({ result }) => {
        if (!sample.deploy || sample.worker === "control") return undefined;
        const newest = result.deployments[0];
        return newest?.versions.some((v) => v.version_id === versionId)
          ? undefined
          : `stale: newest deployment ${newest?.id ?? "none"} is not of the version`;
      },
    ),
  ]);
  return { ...sample, getVersion, getWorker, listDeployments };
}

function summary(samples: Sample[]) {
  const reads = ["getVersion", "getWorker", "listDeployments"] as const;
  return Object.fromEntries(
    reads.map((read) => {
      const lagged = samples.filter((s) => s[read].misses.length > 0);
      const ms = lagged.map((s) => s[read].ms).sort((a, b) => a - b);
      const errors: Record<string, number> = {};
      for (const s of lagged) {
        for (const m of s[read].misses) {
          const key = `${m.status ?? ""} ${m.code ?? ""} ${m.message}`.trim();
          errors[key] = (errors[key] ?? 0) + 1;
        }
      }
      const all = samples.map((s) => s[read].ms).sort((a, b) => a - b);
      // For a new Worker, the lag from createWorker's answer.
      const fromWorker = lagged
        .map((s) => (s.sinceWorkerMs ?? 0) + s[read].ms)
        .sort((a, b) => a - b);
      const flaps = samples.flatMap((s) => s[read].flaps);
      return [
        read,
        {
          tries: samples.length,
          lagged: lagged.length,
          maxLagMs: ms.at(-1) ?? 0,
          p95LagMs: ms[Math.ceil(ms.length * 0.95) - 1] ?? 0,
          p95AllMs: all[Math.ceil(all.length * 0.95) - 1] ?? 0,
          ...(samples[0]?.sinceWorkerMs !== undefined && {
            maxLagFromCreateWorkerMs: fromWorker.at(-1) ?? 0,
            p95LagFromCreateWorkerMs:
              fromWorker[Math.ceil(fromWorker.length * 0.95) - 1] ?? 0,
          }),
          flaps,
          errors,
        },
      ];
    }),
  );
}

const report = (label: string, samples: Sample[]) => {
  const groups = new Map<string, Sample[]>();
  for (const s of samples) {
    const key = `${label} deploy=${s.deploy} by=${s.by}`;
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }
  for (const [key, group] of groups) {
    console.log(key, JSON.stringify(summary(group), null, 1));
  }
  console.log(`${label} all`, JSON.stringify(summary(samples), null, 1));
  // How many samples of each round lagged, per read.
  const rounds = new Map<number, Sample[]>();
  for (const s of samples)
    rounds.set(s.round, [...(rounds.get(s.round) ?? []), s]);
  for (const [round, group] of rounds) {
    const lagged = (read: "getVersion" | "getWorker" | "listDeployments") =>
      group.filter((s) => s[read].misses.length > 0).length;
    console.log(
      `${label} round ${round}: ${group.length} samples, lagged getVersion ${lagged("getVersion")}, getWorker ${lagged("getWorker")}, listDeployments ${lagged("listDeployments")}`,
    );
  }
};

const lagged = (samples: Sample[], read: keyof typeof READS) =>
  samples.filter((s) => s[read].misses.length > 0);
const READS = { getVersion: 0, getWorker: 0, listDeployments: 0 };
const codes = (samples: Sample[], read: keyof typeof READS) =>
  new Set(samples.flatMap((s) => s[read].misses.map((m) => m.code)));

test("getVersion, getWorker and listDeployments can fail with 404 10007 for seconds after createWorker and createVersion with deploy=true", async () => {
  const samples: Sample[] = [];
  for (let round = 0; round < ROUNDS; round++) {
    samples.push(
      ...(await Promise.all(
        Array.from({ length: CONCURRENCY }, async (_, i) => {
          const worker = await createWorker(workerName("readlag-new"));
          const workerAt = Date.now();
          const version = await createVersion(worker.id, modules(okCode));
          return readBack(worker, version.id!, {
            worker: "new",
            round,
            sinceWorkerMs: Date.now() - workerAt,
            deploy: true,
            by: i % 2 ? "name" : "id",
          });
        }),
      )),
    );
    await removeWorkers();
  }
  report("new Worker", samples);
  // Each read passed within GIVE_UP_MS, or poll threw.
  expect(lagged(samples, "getVersion").length).toBeGreaterThan(0);
  expect(codes(samples, "getVersion")).toEqual(new Set(["10007"]));
  expect(lagged(samples, "getWorker").length).toBeGreaterThan(0);
  expect(codes(samples, "getWorker")).toEqual(new Set(["10007"]));
  expect(lagged(samples, "listDeployments").length).toBeGreaterThan(0);
});

test("on an existing Worker, getVersion can fail with 404 10071 for seconds after createVersion, and listDeployments can show the previous deployment after one with deploy=true, while reads of Workers that no call changes pass", async () => {
  const make = async () => {
    const worker = await createWorker(workerName("readlag-old"));
    const version = await createVersion(worker.id, modules(okCode));
    return { worker, versionId: version.id! };
  };
  const existing = await Promise.all(Array.from({ length: CONCURRENCY }, make));
  const controls = await Promise.all(Array.from({ length: CONTROLS }, make));
  // Let the Workers settle, so that the reads measure the new versions only.
  await sleep(SETTLE_MS);
  const samples: Sample[] = [];
  const control: Sample[] = [];
  for (let round = 0; round < ROUNDS; round++) {
    // The controls are read while the other Workers get new versions, at
    // the same concurrency.
    const [changed, untouched] = await Promise.all([
      Promise.all(
        existing.map(async ({ worker }, i) => {
          const deploy = (round + i) % 2 === 0;
          const version = await createVersion(worker.id, modules(okCode), {
            deploy,
          });
          return readBack(worker, version.id!, {
            worker: "existing",
            round,
            deploy,
            by: i % 4 < 2 ? "id" : "name",
          });
        }),
      ),
      Promise.all(
        controls.map(({ worker, versionId }, i) =>
          readBack(worker, versionId, {
            worker: "control",
            round,
            deploy: false,
            by: i % 2 ? "name" : "id",
          }),
        ),
      ),
    ]);
    samples.push(...changed);
    control.push(...untouched);
  }
  report("existing Worker", samples);
  report("control Worker", control);
  const deployed = samples.filter((s) => s.deploy);
  const undeployed = samples.filter((s) => !s.deploy);
  expect(lagged(deployed, "getVersion").length).toBeGreaterThan(0);
  expect(lagged(undeployed, "getVersion").length).toBeGreaterThan(0);
  expect(codes(samples, "getVersion")).toEqual(new Set(["10071"]));
  expect(lagged(deployed, "listDeployments").length).toBeGreaterThan(0);
  expect(lagged(samples, "getWorker")).toEqual([]);
  for (const read of ["getVersion", "getWorker", "listDeployments"] as const) {
    expect(lagged(control, read)).toEqual([]);
  }
});
