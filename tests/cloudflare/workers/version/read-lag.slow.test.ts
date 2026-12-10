import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, expect, test } from "vitest";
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

// Rounds of new Workers, and of versions of existing Workers. The rounds of
// existing Workers are spread over a few minutes, which costs no Worker
// creates, so that a run is more likely to meet an episode of lag.
const NEW_ROUNDS = 4;
const EXISTING_ROUNDS = 12;
const ROUND_GAP_MS = 10_000;
const CONCURRENCY = 10;
// Workers that get no new version, read during each round.
const CONTROLS = 5;
const SETTLE_MS = 30_000;
// A read that still fails this long after the create counts as a failure of
// the test, not as lag.
const GIVE_UP_MS = 60_000;
const INTERVAL_MS = 100;

type Miss = {
  status?: number;
  code?: string;
  message: string;
  /** Milliseconds from the start of the poll to the read. */
  at: number;
};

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
            flaps.push({ status, code, message, at: Date.now() - started });
          }
        }
        return { ms, misses, flaps };
      }
      misses.push({ message: stale, at: Date.now() - started });
    } else {
      const { status, code, message } = attempt.error;
      misses.push({ status, code, message, at: Date.now() - started });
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
  /** Milliseconds from createWorker's answer to the start of the reads. */
  ageMs: number;
  deploy: boolean;
  by: "id" | "name";
  getVersion: Read;
  getWorker: Read;
  listDeployments: Read;
  /**
   * With `deploy`, getVersion read from the moment that listDeployments first
   * showed the version's deployment, so that its `ms` counts from then.
   */
  getVersionAfterListed?: Read;
}

/**
 * Reads the version, the Worker and its deployments at once, right after the
 * version's create answered. With `deploy`, the newest deployment must be of
 * the version.
 */
async function readBack(
  worker: { id: string; name: string },
  versionId: string,
  sample: Pick<
    Sample,
    "worker" | "round" | "deploy" | "by" | "sinceWorkerMs" | "ageMs"
  >,
): Promise<Sample> {
  const workerId = sample.by === "id" ? worker.id : worker.name;
  const readVersion = () =>
    poll(
      () =>
        workers.getVersion({
          account_id: accountId,
          worker_id: workerId,
          version_id: versionId,
        }),
      undefined,
      { recheck: 2 },
    );
  const [getVersion, getWorker, listDeployments] = await Promise.all([
    readVersion(),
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
  // The list has just shown the deployment, so a refusal of the version now
  // comes after the deployment was readable.
  const getVersionAfterListed =
    sample.deploy && sample.worker !== "control"
      ? await readVersion()
      : undefined;
  return {
    ...sample,
    getVersion,
    getWorker,
    listDeployments,
    getVersionAfterListed,
  };
}

function summary(allSamples: Sample[]) {
  return Object.fromEntries(
    ALL_READS.map((read) => {
      const samples = allSamples.filter((s) => s[read] !== undefined);
      const lagged = samples.filter((s) => s[read]!.misses.length > 0);
      const ms = lagged.map((s) => s[read]!.ms).sort((a, b) => a - b);
      const errors: Record<string, number> = {};
      // For each code, the youngest and oldest the Worker was when a read
      // was refused with it.
      const ages: Record<string, { minAgeMs: number; maxAgeMs: number }> = {};
      for (const s of lagged) {
        for (const m of s[read]!.misses) {
          const key = `${m.status ?? ""} ${m.code ?? ""} ${m.message}`.trim();
          errors[key] = (errors[key] ?? 0) + 1;
          if (m.code === undefined) continue;
          const age = s.ageMs + m.at;
          const seen = ages[m.code];
          ages[m.code] = {
            minAgeMs: Math.min(seen?.minAgeMs ?? age, age),
            maxAgeMs: Math.max(seen?.maxAgeMs ?? age, age),
          };
        }
      }
      const all = samples.map((s) => s[read]!.ms).sort((a, b) => a - b);
      // For a new Worker, the lag from createWorker's answer.
      const fromWorker = lagged
        .map((s) => (s.sinceWorkerMs ?? 0) + s[read]!.ms)
        .sort((a, b) => a - b);
      const flaps = samples.flatMap((s) => s[read]!.flaps);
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
          ages,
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
    const counts = ALL_READS.map(
      (read) => `${read} ${lagged(group, read).length}`,
    ).join(", ");
    console.log(
      `${label} round ${round} at ${startedAt.get(`${label} ${round}`)}: ${group.length} samples, lagged ${counts}`,
    );
  }
};

const READS = ["getVersion", "getWorker", "listDeployments"] as const;
const ALL_READS = [...READS, "getVersionAfterListed"] as const;
type ReadName = (typeof ALL_READS)[number];
const lagged = (samples: Sample[], read: ReadName) =>
  samples.filter((s) => (s[read]?.misses.length ?? 0) > 0);
const misses = (samples: Sample[], read: ReadName) =>
  samples.flatMap((s) => s[read]?.misses ?? []);

/** The UTC time at which each round started, by its label and number. */
const startedAt = new Map<string, string>();
const codes = (samples: Sample[], read: ReadName) =>
  new Set(misses(samples, read).map((m) => m.code));

/** Reads right after createWorker and createVersion with deploy=true. */
async function newWorkers(): Promise<Sample[]> {
  const samples: Sample[] = [];
  for (let round = 0; round < NEW_ROUNDS; round++) {
    startedAt.set(`new Worker ${round}`, new Date().toISOString());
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
            ageMs: Date.now() - workerAt,
            deploy: true,
            by: i % 2 ? "name" : "id",
          });
        }),
      )),
    );
    await removeWorkers();
  }
  return samples;
}

/**
 * Reads right after createVersion on Workers that are older than SETTLE_MS,
 * with and without deploy=true, and reads of other Workers that get no new
 * version, made at the same time.
 */
async function existingWorkers(): Promise<{
  samples: Sample[];
  control: Sample[];
}> {
  const make = async () => {
    const worker = await createWorker(workerName("readlag-old"));
    const createdAt = Date.now();
    const version = await createVersion(worker.id, modules(okCode));
    return { worker, createdAt, versionId: version.id! };
  };
  const existing = await Promise.all(Array.from({ length: CONCURRENCY }, make));
  const controls = await Promise.all(Array.from({ length: CONTROLS }, make));
  await sleep(SETTLE_MS);
  const samples: Sample[] = [];
  const control: Sample[] = [];
  for (let round = 0; round < EXISTING_ROUNDS; round++) {
    if (round > 0) await sleep(ROUND_GAP_MS);
    startedAt.set(`existing Worker ${round}`, new Date().toISOString());
    startedAt.set(`control Worker ${round}`, new Date().toISOString());
    const [changed, untouched] = await Promise.all([
      Promise.all(
        existing.map(async ({ worker, createdAt }, i) => {
          const deploy = (round + i) % 2 === 0;
          const version = await createVersion(worker.id, modules(okCode), {
            deploy,
          });
          return readBack(worker, version.id!, {
            worker: "existing",
            round,
            ageMs: Date.now() - createdAt,
            deploy,
            by: i % 4 < 2 ? "id" : "name",
          });
        }),
      ),
      Promise.all(
        controls.map(({ worker, createdAt, versionId }, i) =>
          readBack(worker, versionId, {
            worker: "control",
            round,
            ageMs: Date.now() - createdAt,
            deploy: false,
            by: i % 2 ? "name" : "id",
          }),
        ),
      ),
    ]);
    samples.push(...changed);
    control.push(...untouched);
  }
  await removeWorkers();
  return { samples, control };
}

const flaps = (samples: Sample[]) =>
  samples.flatMap((s) => [
    ...s.getVersion.flaps,
    ...(s.getVersionAfterListed?.flaps ?? []),
  ]);

// One soak feeds every test. The lag comes in episodes: whole rounds lag, and
// then none do for minutes. Each test needs some lag to show its behaviour, so
// a run without an episode fails them, and a short episode can fail some.
let created: Sample[];
let changed: Sample[];
let control: Sample[];
beforeAll(async () => {
  created = await newWorkers();
  ({ samples: changed, control } = await existingWorkers());
  report("new Worker", created);
  report("existing Worker", changed);
  report("control Worker", control);
});

test("getVersion can be refused with 404 10007 or 10071 for seconds after createVersion", () => {
  const all = [...created, ...changed];
  // Each read passed within GIVE_UP_MS, or poll threw.
  expect(lagged(all, "getVersion").length).toBeGreaterThan(0);
  for (const read of ["getVersion", "getVersionAfterListed"] as const) {
    for (const miss of misses(all, read)) expect(miss.status).toBe(404);
    expect(
      [...codes(all, read)].every((c) => c === "10007" || c === "10071"),
    ).toBe(true);
  }
  for (const flap of flaps(all)) {
    expect(flap.status).toBe(404);
    expect(["10007", "10071"]).toContain(flap.code);
  }
});

test("getVersion can refuse a version with 404 after it has found it", () => {
  expect(flaps([...created, ...changed]).length).toBeGreaterThan(0);
});

test("getVersion can refuse a version with 404 after listDeployments has shown its deployment", () => {
  expect(
    lagged([...created, ...changed], "getVersionAfterListed").length,
  ).toBeGreaterThan(0);
});

test("listDeployments can answer without the deployment of a version made with deploy=true, or with 404 10007 on a new Worker", () => {
  const all = [...created, ...changed];
  expect(lagged(all, "listDeployments").length).toBeGreaterThan(0);
  expect(
    misses(all, "listDeployments").every(
      (m) => m.code === "10007" || m.message.startsWith("stale:"),
    ),
  ).toBe(true);
  expect(
    misses(changed, "listDeployments").every((m) =>
      m.message.startsWith("stale:"),
    ),
  ).toBe(true);
});

test("a Worker older than 30 seconds is found while its new versions are refused, and they are refused with 10071, not 10007", () => {
  expect(lagged(changed, "getVersion").length).toBeGreaterThan(0);
  expect(lagged(changed, "getWorker")).toEqual([]);
  expect(codes(changed, "getVersion").has("10007")).toBe(false);
  expect(codes(changed, "getVersionAfterListed").has("10007")).toBe(false);
  expect(flaps(changed)).not.toContainEqual(
    expect.objectContaining({ code: "10007" }),
  );
  expect([...codes(created, "getWorker")].every((c) => c === "10007")).toBe(
    true,
  );
});

test("reads of Workers that no call changes pass at once while others lag", () => {
  // The controls are read in the same rounds as the existing Workers.
  expect(lagged(changed, "getVersion").length).toBeGreaterThan(0);
  for (const read of READS) expect(lagged(control, read)).toEqual([]);
});
