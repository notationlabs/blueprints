import { z } from "zod";
import {
  cancels,
  lookupResponse,
  MAX_FILES,
  type Times,
} from "../../../evidence-cache/shared/protocol.ts";
import { confirmedAccount } from "../providers/identity.ts";
import { localAccount, type Provider, targetKey } from "./account.ts";
import { type CacheClient, reason, Refused } from "./cache-client.ts";
import type { Inputs } from "./fingerprints.ts";
import { outbox, toWire, type Unsent } from "./outbox.ts";
import { isReusable, type Run } from "./runs.ts";

/** What the cache knows about the files of a batch, in this machine's time. */
export type Found = {
  passes: Map<
    string,
    { times: Times; tests: { name: string; verifiedAt: string }[] }
  >;
  failures: Map<string, Times>;
};

const chunks = <T>(items: T[], size = MAX_FILES) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, (i + 1) * size),
  );

/**
 * Applies what the cache found to a run. A newer failure cancels the run's
 * pass, and a shared pass stands for a file that the run can't reuse. The run
 * on disk doesn't change.
 */
export function adopt(
  run: Run | undefined,
  inputs: Map<string, Inputs>,
  found: Found,
): Run | undefined {
  if (!run && !found.passes.size) return;
  const next: Run = structuredClone(
    run ?? { status: "passed", pid: process.pid, failed: [], passed: [] },
  );
  next.fingerprints ??= {};
  next.results ??= {};
  for (const [file, { fingerprint, flags, files, clients }] of inputs) {
    const failure = found.failures.get(file);
    const local = next.results[file];
    if (failure && local?.status === "passed" && cancels(failure, local)) {
      delete next.fingerprints[file];
      next.results[file] = { ...failure, status: "failed", shared: true };
    }
    const pass = found.passes.get(file);
    if (!pass || isReusable(next, file, fingerprint)) continue;
    const last = next.results[file];
    if (last?.status === "failed" && cancels(last, pass.times)) continue;
    next.fingerprints[file] = fingerprint;
    next.results[file] = {
      ...pass.times,
      status: "passed",
      account: localAccount(),
      shared: true,
    };
    next.failed = next.failed.filter((f) => f !== file);
    next.passed = [
      ...next.passed.filter((test) => test.path !== file),
      ...pass.tests.map((test) => ({ path: file, ...test })),
    ];
    (next.inputs ??= {})[file] = { flags, files };
    Object.assign((next.clients ??= {}), clients);
    delete next.observations?.[file];
    delete next.calls?.[file];
  }
  return next;
}

/**
 * Reads and saves the evidence in the cache. A cache that can't be reached
 * never fails a batch. `warn` is told, and the batch uses the evidence of its
 * run only.
 */
export function sharedEvidence(
  post: CacheClient,
  warn: (message: string) => void,
  { account = confirmedAccount, unsent = outbox() } = {},
) {
  /**
   * Sends the results that the cache hasn't confirmed. Results that it refuses
   * are dropped, since they would keep the later ones from being sent.
   */
  async function flush() {
    for (const { letter, remove } of unsent.list()) {
      try {
        for (const results of chunks(letter.results))
          await post(
            "/v1/record",
            {
              scope: letter.scope,
              results: results.map((r) => toWire(r)),
            },
            z.object({}),
          );
      } catch (error) {
        if (!(error instanceof Refused || error instanceof z.ZodError))
          throw error;
        warn(
          `The shared evidence cache refused some results: ${reason(error)}`,
        );
      }
      remove();
    }
  }

  /** The providers of each test file that calls any. */
  const providers = new Map<string, Provider[]>();
  /** The scopes that the batch started with, by test file. */
  let before = new Map<string, string>();

  /** Confirms the accounts of files, and returns the scopes of their evidence. */
  async function scopes(files: string[]) {
    const accounts = new Map<Provider, string | undefined>();
    for (const provider of new Set(files.flatMap((f) => providers.get(f)!)))
      accounts.set(provider, await account(provider));
    const found = new Map<string, string>();
    for (const file of files) {
      const own = providers.get(file)!.map((p) => [p, accounts.get(p)]);
      if (own.every(([, account]) => account))
        found.set(file, targetKey(own as [Provider, string][]));
    }
    const missing = [...accounts].filter(([, account]) => !account);
    return { found, missing: missing.map(([provider]) => provider) };
  }

  const byScope = <T>(items: T[], scope: (item: T) => string | undefined) => {
    const groups = Map.groupBy(items, scope);
    groups.delete(undefined);
    return groups as Map<string, T[]>;
  };

  return {
    /** Looks up files. Finds nothing when the cache can't be reached. */
    async find(inputs: Map<string, Inputs>): Promise<Found> {
      const found: Found = { passes: new Map(), failures: new Map() };
      for (const [file, input] of inputs)
        if (input.providers.length) providers.set(file, input.providers);
      const live = [...inputs.keys()].filter((file) => providers.has(file));
      const { found: current, missing } = await scopes(live);
      before = current;
      for (const provider of missing)
        warn(
          `Can't confirm the ${provider} account, so its tests don't use the shared evidence cache.`,
        );
      try {
        // A failure that is still unsent may cancel what the cache has.
        await flush();
        for (const [scope, names] of byScope(live, (f) => before.get(f))) {
          const files = names.map((path) => ({
            path,
            fingerprint: inputs.get(path)!.fingerprint,
          }));
          for (const chunk of chunks(files)) {
            const answer = await post(
              "/v1/lookup",
              { scope, files: chunk },
              lookupResponse,
            );
            const now = Date.now();
            const times = (age: Times) => ({
              judged: now - age.judged,
              observed: now - age.observed,
            });
            for (const [file, { age, tests }] of Object.entries(answer.passes))
              if (inputs.has(file))
                found.passes.set(file, { times: times(age), tests });
            for (const [file, age] of Object.entries(answer.failures))
              found.failures.set(file, times(age));
          }
        }
      } catch (error) {
        warn(
          `Can't read the shared evidence cache, so only this run's evidence is used: ${reason(error)}`,
        );
        // Part of the answers could show a pass without its newer failure.
        return { passes: new Map(), failures: new Map() };
      }
      return found;
    },

    /** Saves the results of a batch, now or once the cache can be reached. */
    async record(results: Unsent[]) {
      try {
        const live = results.filter(({ path }) => providers.has(path));
        const { found: after } = await scopes(live.map(({ path }) => path));
        // A pass counts only when the credentials stayed those of the same
        // account. A failure counts for each account that it may be of.
        for (const scope of new Set([...before.values(), ...after.values()])) {
          const sent = live.filter(({ path, status }) => {
            const matches = [before, after].map((m) => m.get(path) === scope);
            return status === "passed"
              ? matches.every(Boolean)
              : matches.some(Boolean);
          });
          if (sent.length) unsent.add({ scope, results: sent });
        }
        await flush();
      } catch (error) {
        warn(
          `Can't reach the shared evidence cache. A later batch will send the results: ${reason(error)}`,
        );
      }
    },
  };
}
