import { z } from "zod";
import {
  cancels,
  lookupResponse,
  MAX_FILES,
  TIMEOUT_MS,
  type Times,
} from "../../../evidence-cache/shared/protocol.ts";
import { sharedAccount } from "../providers/identity.ts";
import { localAccount, type Provider, providerOf } from "./account.ts";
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

/** The cache refused a request, so sending it again can't succeed. */
class Refused extends Error {}

const chunks = <T>(items: T[], size = MAX_FILES) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, (i + 1) * size),
  );

function origin(text: string) {
  const url = new URL(text);
  // The token must not travel in plain text.
  if (
    url.protocol !== "https:" &&
    !["127.0.0.1", "localhost"].includes(url.hostname)
  )
    throw new Error("BLUEPRINTS_EVIDENCE_URL must start with https://");
  return url.origin;
}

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
      account: localAccount(file),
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
 * Connects to the cache that BLUEPRINTS_EVIDENCE_URL names, or returns undefined
 * when it isn't set. A cache that can't be reached never fails a batch. `warn`
 * is told, and the batch uses the evidence of its run only.
 */
export function sharedEvidence(
  warn: (message: string) => void,
  {
    url = process.env.BLUEPRINTS_EVIDENCE_URL,
    token = process.env.BLUEPRINTS_EVIDENCE_TOKEN,
    account = sharedAccount,
    unsent = outbox(),
  } = {},
) {
  if (!url) return;
  if (!token)
    throw new Error("Set BLUEPRINTS_EVIDENCE_TOKEN, or unset the cache's URL.");
  const base = origin(url);

  async function post<T>(path: string, body: unknown, schema?: z.ZodType<T>) {
    const response = await fetch(base + path, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
      // Following a redirect could send the token to another host.
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const why = `the cache answered ${response.status}`;
    if (response.status === 400) throw new Refused(why);
    if (!response.ok) throw new Error(why);
    const answer = await response.json();
    return schema?.parse(answer);
  }

  /**
   * Sends the results that the cache hasn't confirmed. Results that it refuses
   * are dropped, since they would keep the later ones from being sent.
   */
  async function flush() {
    for (const { letter, remove } of unsent.list()) {
      try {
        for (const results of chunks(letter.results))
          await post("/v1/record", {
            scope: letter.scope,
            results: results.map((r) => toWire(r)),
          });
      } catch (error) {
        if (!(error instanceof Refused || error instanceof z.ZodError))
          throw error;
        warn(`The shared evidence cache refused some results: ${why(error)}`);
      }
      remove();
    }
  }

  const why = (error: unknown) =>
    error instanceof Error ? error.message : String(error);

  /** The accounts that the batch started with. */
  const before = new Map<Provider, string | undefined>();
  const providers = (files: Iterable<string>) =>
    new Set([...files].flatMap((file) => providerOf(file) ?? []));

  return {
    /** Looks up files. Finds nothing when the cache can't be reached. */
    async find(inputs: Map<string, Inputs>): Promise<Found> {
      const found: Found = { passes: new Map(), failures: new Map() };
      for (const provider of providers(inputs.keys())) {
        before.set(provider, await account(provider));
        if (!before.get(provider))
          warn(
            `Can't confirm the ${provider} account, so its tests don't use the shared evidence cache.`,
          );
      }
      try {
        // A failure that is still unsent may cancel what the cache has.
        await flush();
        for (const [provider, scope] of before) {
          if (!scope) continue;
          const files = [...inputs]
            .filter(([file]) => providerOf(file) === provider)
            .map(([path, { fingerprint }]) => ({ path, fingerprint }));
          for (const chunk of chunks(files)) {
            const answer = (await post(
              "/v1/lookup",
              { scope, files: chunk },
              lookupResponse,
            ))!;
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
          `Can't read the shared evidence cache, so only this run's evidence is used: ${why(error)}`,
        );
        // Part of the answers could show a pass without its newer failure.
        return { passes: new Map(), failures: new Map() };
      }
      return found;
    },

    /** Saves the results of a batch, now or once the cache can be reached. */
    async record(results: Unsent[]) {
      try {
        for (const provider of providers(results.map(({ path }) => path))) {
          const scopes = [before.get(provider), await account(provider)];
          const own = results.filter(
            ({ path }) => providerOf(path) === provider,
          );
          // A pass counts only when the credentials stayed those of the same
          // account. A failure counts for each account that it may be of.
          const [scope] = scopes;
          const same = scope && scopes[1] === scope;
          for (const scope of new Set(scopes)) {
            const sent = own.filter(
              ({ status }) => same || status === "failed",
            );
            if (scope && sent.length) unsent.add({ scope, results: sent });
          }
        }
        await flush();
      } catch (error) {
        warn(
          `Can't reach the shared evidence cache. A later batch will send the results: ${why(error)}`,
        );
      }
    },
  };
}
