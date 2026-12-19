import { DurableObject } from "cloudflare:workers";
import { $durableObject } from "@notation/cloudflare/workers";
import {
  cancels,
  isExpired,
  LIFETIME_MS,
  type LookupRequest,
  type LookupResponse,
  type Result,
  type Times,
} from "../shared/protocol.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

type PassRow = Times & { tests: string };

/** The evidence of one provider account and region. */
export class EvidenceStore extends DurableObject {
  constructor(ctx: DurableObjectState, env: unknown) {
    super(ctx, env as never);
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS passes (
        path TEXT NOT NULL,
        fingerprint TEXT NOT NULL,
        judged INTEGER NOT NULL,
        observed INTEGER NOT NULL,
        tests TEXT NOT NULL,
        PRIMARY KEY (path, fingerprint)
      );
      CREATE TABLE IF NOT EXISTS failures (
        path TEXT PRIMARY KEY,
        judged INTEGER NOT NULL,
        observed INTEGER NOT NULL
      );
    `);
  }

  // A machine that was offline can deliver results late and more than once, so
  // the outcome doesn't depend on the order in which they arrive.
  async record(results: Result[]) {
    const now = Date.now();
    this.ctx.storage.transactionSync(() => {
      for (const result of results) {
        const times = {
          judged: now - result.age.judged,
          observed: now - result.age.observed,
        };
        if (result.status === "failed") this.#fail(result.path, times);
        else if (!isExpired(times, now)) this.#pass(result, times);
      }
    });
    if ((await this.ctx.storage.getAlarm()) === null)
      await this.ctx.storage.setAlarm(now + DAY_MS);
  }

  #failure(path: string) {
    return this.ctx.storage.sql
      .exec<Times>("SELECT judged, observed FROM failures WHERE path = ?", path)
      .toArray()[0];
  }

  #fail(path: string, { judged, observed }: Times) {
    const { sql } = this.ctx.storage;
    sql.exec(
      `INSERT INTO failures (path, judged, observed) VALUES (?, ?, ?)
       ON CONFLICT (path) DO UPDATE SET
         judged = max(judged, excluded.judged),
         observed = max(observed, excluded.observed)`,
      path,
      judged,
      observed,
    );
    const failure = this.#failure(path)!;
    const passes = sql
      .exec<Times & { fingerprint: string }>(
        "SELECT fingerprint, judged, observed FROM passes WHERE path = ?",
        path,
      )
      .toArray();
    for (const pass of passes)
      if (cancels(failure, pass))
        sql.exec(
          "DELETE FROM passes WHERE path = ? AND fingerprint = ?",
          path,
          pass.fingerprint,
        );
  }

  #pass(
    { path, fingerprint, tests }: Extract<Result, { status: "passed" }>,
    times: Times,
  ) {
    const failure = this.#failure(path);
    if (failure && cancels(failure, times)) return;
    this.ctx.storage.sql.exec(
      `INSERT INTO passes (path, fingerprint, judged, observed, tests)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (path, fingerprint) DO UPDATE SET
         judged = excluded.judged,
         observed = excluded.observed,
         tests = excluded.tests
       WHERE excluded.observed > observed
         OR (excluded.observed = observed AND excluded.judged > judged)`,
      path,
      fingerprint,
      times.judged,
      times.observed,
      JSON.stringify(tests),
    );
  }

  async lookup(files: LookupRequest["files"]): Promise<LookupResponse> {
    const now = Date.now();
    const ages = ({ judged, observed }: Times) => ({
      judged: Math.max(0, now - judged),
      observed: Math.max(0, now - observed),
    });
    const found: LookupResponse = { passes: {}, failures: {} };
    for (const { path, fingerprint } of files) {
      const failure = this.#failure(path);
      if (failure) found.failures[path] = ages(failure);
      const pass = this.ctx.storage.sql
        .exec<PassRow>(
          "SELECT judged, observed, tests FROM passes WHERE path = ? AND fingerprint = ?",
          path,
          fingerprint,
        )
        .toArray()[0];
      if (pass && !isExpired(pass, now))
        found.passes[path] = { age: ages(pass), tests: JSON.parse(pass.tests) };
    }
    return found;
  }

  async alarm() {
    const { sql } = this.ctx.storage;
    const before = Date.now() - LIFETIME_MS;
    sql.exec("DELETE FROM passes WHERE observed <= ?", before);
    // A pass that a failure cancels was observed before the failure was judged,
    // so it has expired by the time that the failure is deleted.
    sql.exec("DELETE FROM failures WHERE judged <= ?", before);
    const { left } = sql
      .exec<{
        left: number;
      }>(
        "SELECT (SELECT count(*) FROM passes) + (SELECT count(*) FROM failures) AS left",
      )
      .one();
    if (left) await this.ctx.storage.setAlarm(Date.now() + DAY_MS);
  }
}

export const evidenceStore = $durableObject({
  id: "evidence-store",
  class: EvidenceStore,
});
