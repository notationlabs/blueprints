import {
  assertComplete,
  type FileResult,
  findRun,
  type Provenance,
  queueBatch,
  type Run,
  runName,
  startBatch,
  runDirectory,
} from "../lib/files/runs.ts";
import { localAccount, providerOf } from "../lib/files/account.ts";
import { cacheClient } from "../lib/files/cache-client.ts";
import { readCalls } from "../lib/files/calls.ts";
import { type Inputs, inputReader } from "../lib/files/fingerprints.ts";
import type { Unsent } from "../lib/files/outbox.ts";
import {
  adopt,
  type Found,
  sharedEvidence,
} from "../lib/files/shared-evidence.ts";
import { type SharedQueue, sharedLock } from "../lib/files/shared-lock.ts";
import { type LiveTests, withTestLock } from "../lib/files/test-run.ts";
import { lockedAccount } from "../lib/providers/identity.ts";
import { removeRecord, startRecord } from "../lib/teardown/records.ts";
import {
  crashedBatches,
  isRecoverable,
  leftMessage,
  recover,
} from "../lib/teardown/recover.ts";
import { tearDown } from "../lib/teardown/teardown.ts";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CancelError, defineCommand } from "@pokit/core";
import { z } from "zod";
import { recordVerifiedAt } from "../lib/writers/verified-at.ts";
import { evidence, type Passed, testResults } from "../lib/files/tests.ts";
import {
  planBatch,
  planDetails,
  planSummary,
  resolveFiles,
} from "../lib/reports/plan.ts";
import { clients } from "../lib/writers/clients.ts";
import { writeClientsTask } from "../tasks/clients.ts";
import { vitestListTask, vitestTask } from "../tasks/vitest.ts";
import { readJson } from "../utils/json.ts";

const plural = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? "" : "s"}`;

// The files whose inputs on disk are no longer those of `inputs`.
function changedSince(inputs: Map<string, Inputs>) {
  const read = inputReader();
  return [...inputs]
    .filter(([file, { flags, fingerprint }]) => {
      try {
        return read(file, flags).fingerprint !== fingerprint;
      } catch {
        // Such as a file that was deleted, or is half edited.
        return true;
      }
    })
    .map(([file]) => file);
}

/** Says when the files of a batch that started at `started` were judged. */
function judge(
  files: Map<string, string>,
  observations: Map<string, Provenance[]> | undefined,
  failedObservations: ReadonlySet<string>,
  started: number,
) {
  const now = Date.now();
  return new Map(
    [...files].map(([file, status]): [string, FileResult] => {
      const passed = status === "passed";
      const observed = (observations?.get(file) ?? []).map((o) =>
        Date.parse(o.startedAt),
      );
      return [
        file,
        {
          status: passed ? "passed" : "failed",
          account: localAccount(),
          judged: passed ? started : now,
          observed: passed
            ? Math.min(started, ...observed)
            : failedObservations.has(file)
              ? Math.min(...observed)
              : now,
        },
      ];
    }),
  );
}

export const command = defineCommand({
  label: "Run tests against the providers' APIs",
  context: {
    run: {
      from: "flag",
      schema: runName.optional(),
      description: "Save test evidence across batches under this run name",
    },
    files: {
      from: "args",
      schema: z.array(z.string()).default([]),
      description: "Test files to run, or parts of their paths",
    },
    slow: {
      from: "flag",
      schema: z.boolean().optional(),
      description: "Run only the slow tests, named *.slow.test.ts",
    },
    cost: {
      from: "flag",
      schema: z.boolean().optional(),
      description:
        "Also run the tests tagged cost, which use resources that the provider bills for",
    },
    evidence: {
      from: "flag",
      schema: z.boolean().optional(),
      description: "Print JSON citations for passing tests",
    },
    record: {
      from: "flag",
      schema: z.boolean().optional(),
      description:
        "Set verifiedAt on the citations of tests that passed in this batch to today, or to the date of a reused observation",
    },
    force: {
      from: "flag",
      schema: z.boolean().optional(),
      description:
        "With --run, run every selected file and observe the provider again instead of reusing evidence",
    },
    forceFile: {
      from: "flag",
      schema: z.array(z.string()).default([]),
      description:
        "With --run, also run this file if it could be reused. Give its path or a unique part of it. Can be repeated",
    },
    plan: {
      from: "flag",
      schema: z.boolean().optional(),
      description:
        "With --run, show which files would run and why, without running or changing anything",
    },
    details: {
      from: "flag",
      schema: z.boolean().optional(),
      description: "With --run, explain the choice for each file",
    },
    replay: {
      from: "flag",
      schema: z.boolean().optional(),
      description:
        "With --run, only judge saved observations, and fail instead of calling a provider",
    },
    queue: {
      from: "flag",
      schema: z.boolean().optional(),
      description: "Wait for another test run to finish instead of failing",
    },
    withoutSharedLock: {
      from: "flag",
      schema: z.boolean().optional(),
      description:
        "Run although the lock that machines share can't be taken. Use it only when no other machine is testing the account",
    },
  },
  run: async (r, { context }) => {
    if (context.slow) process.env.SLOW_TESTS = "1";
    if (context.cost) process.env.COST_TESTS = "1";
    const replay = !!context.replay;
    if (replay && !context.run) throw new Error("--replay needs --run <name>");
    if (replay && context.force)
      throw new Error("--replay can't observe again, so it excludes --force");
    for (const flag of ["plan", "details"] as const)
      if (context[flag] && !context.run)
        throw new Error(`--${flag} needs --run <name>`);
    if (context.forceFile.length && !context.run)
      throw new Error("--force-file needs --run <name>");
    if (replay && context.forceFile.length)
      throw new Error(
        "--replay can't run a file again, so it excludes --force-file",
      );

    const flags = { slow: !!context.slow, cost: !!context.cost };
    // Without other files, only the forced files are selected.
    const onlyForced = !context.files.length && context.forceFile.length > 0;
    /** Lists the selected files, and those that --force-file names. */
    const select = async (dir: string) => {
      const list = path.join(dir, "list.json");
      await r.run(vitestListTask, {
        files: onlyForced ? context.forceFile : context.files,
        reportPath: list,
      });
      const found: { file: string }[] = readJson(list);
      const listed = found.map(({ file }) =>
        path.relative(process.cwd(), file).split(path.sep).join("/"),
      );
      const named = resolveFiles(context.forceFile, listed);
      const files = onlyForced ? named : listed;
      return { files, forced: new Set(context.force ? files : named) };
    };
    const warn = (message: string) => r.reporter.warn(message);
    // A replay makes no network calls.
    const client = replay ? undefined : cacheClient();
    const cache =
      client && context.run ? sharedEvidence(client, warn) : undefined;
    /** Reads the files' inputs and chooses which to run. */
    const choose = async (
      { files, forced }: Awaited<ReturnType<typeof select>>,
      previous: Run | undefined,
      generated?: Map<string, string>,
    ) => {
      const read = inputReader(process.cwd(), generated);
      const inputs = new Map(files.map((file) => [file, read(file, flags)]));
      const found: Found = (await cache?.find(inputs)) ?? {
        passes: new Map(),
        failures: new Map(),
      };
      const adopted = adopt(previous, inputs, found);
      return {
        inputs,
        adopted,
        failures: found.failures,
        plan: planBatch(adopted, inputs, forced),
      };
    };
    const explain = (
      previous: Run | undefined,
      plan: ReturnType<typeof planBatch>,
    ) => {
      r.reporter.info(planSummary(context.run!, plan));
      r.reporter.info(
        context.details
          ? planDetails(previous, plan)
          : "Use --details to explain each file.",
      );
    };

    if (context.plan) {
      const previous = findRun(context.run!);
      if (replay && !previous)
        throw new Error("Unknown test run: " + context.run);
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "blueprints-"));
      try {
        // Another batch may be using the clients on disk, so they stay as
        // they are.
        const { generated, failed } = await clients();
        if (failed.size)
          throw new Error(
            `Can't generate these modules:\n${[...failed].map(([file, why]) => `  - ${file}: ${why}`).join("\n")}`,
          );
        const { plan, adopted } = await choose(
          await select(dir),
          previous,
          generated,
        );
        explain(adopted, plan);
        if (previous?.status === "running")
          r.reporter.warn(
            `A batch of ${context.run} is running, or stopped without a result. The plan can change when it finishes.`,
          );
        if (previous?.status === "incomplete")
          r.reporter.warn(
            `${context.run} is incomplete, so no batch can start. Check fixture cleanup and start a fresh run.`,
          );
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
      return;
    }

    // Only this command's flags decide what the tests may do.
    delete process.env.BLUEPRINTS_REPLAY;
    delete process.env.BLUEPRINTS_OBSERVATIONS;
    delete process.env.BLUEPRINTS_OBSERVE_AFTER;
    delete process.env.BLUEPRINTS_OBSERVE_AFTER_FILES;
    delete process.env.BLUEPRINTS_CALLS;
    if (replay) process.env.BLUEPRINTS_REPLAY = "1";
    let dequeue: (() => void) | undefined;
    const run = async (tests: LiveTests, queue?: SharedQueue) => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "blueprints-"));
      const report = path.join(dir, "report.json");
      const callsDir = path.join(dir, "calls");
      const lock =
        client && !context.withoutSharedLock
          ? sharedLock(client, warn, { queue })
          : undefined;
      // A replay calls no provider, so it leaves nothing to clean up.
      const record = replay ? undefined : startRecord(tests.id);
      const info = (message: string) => r.reporter.info(message);
      let finish;
      let recovering = false;
      try {
        const previous = context.run ? findRun(context.run) : undefined;
        if (replay && !previous)
          throw new Error("Unknown test run: " + context.run);
        assertComplete(previous);
        // All of this comes before the batch starts, so that a wrong
        // --force-file or a lock that is taken doesn't leave the run
        // incomplete.
        const selection = await select(dir);
        // The tests use the clients, which must match the blueprints.
        await r.run(writeClientsTask());
        // Read before the tests run, so that a named run can reuse the files
        // that pass, and so that a file that changes meanwhile isn't evidence.
        let choice = await choose(selection, previous);
        const providers = () => [
          ...new Set(
            choice.plan
              .filter(({ reused }) => !reused)
              .flatMap(({ file }) => choice.inputs.get(file)!.providers),
          ),
        ];
        // Another machine can have shared results, and the files can have
        // changed, while this one waited for the lock.
        const acquire = () => {
          record?.locking(providers());
          return lock?.acquire(providers());
        };
        while (await acquire()) {
          await r.run(writeClientsTask());
          choice = await choose(selection, previous);
        }
        if (record) {
          // This run may have taken over the shared lock of a crashed one, so
          // it keeps the lock until the resources of that run are gone.
          for (const batch of crashedBatches(providers())) {
            const { id } = tests;
            tests.id = batch.lock;
            recovering = tests.unsettled = true;
            await recover(batch, info);
            recovering = tests.unsettled = false;
            tests.id = id;
          }
        }
        if (context.run) {
          finish = startBatch(context.run);
          dequeue?.();
          r.reporter.info(
            "Test evidence: " + runDirectory + "/" + context.run + ".json",
          );
        }
        if (context.run) {
          process.env.BLUEPRINTS_OBSERVATIONS = path.resolve(
            runDirectory,
            context.run + ".observations",
          );
          // Tests of the same batch can still share an observation.
          if (context.force)
            process.env.BLUEPRINTS_OBSERVE_AFTER = new Date().toISOString();
          process.env.BLUEPRINTS_CALLS = callsDir;
          fs.mkdirSync(callsDir);
        }
        const { inputs, adopted, plan } = choice;
        const iso = (time: number) => new Date(time).toISOString();
        process.env.BLUEPRINTS_OBSERVE_AFTER_FILES = JSON.stringify({
          ...Object.fromEntries(
            [...choice.failures].map(([f, { observed }]) => [f, iso(observed)]),
          ),
          ...Object.fromEntries(
            [...selection.forced].map((f) => [f, iso(Date.now())]),
          ),
        });
        const execute = plan.filter(({ reused }) => !reused);
        const reused = plan
          .filter(({ reused }) => reused)
          .map(({ file }) => file);
        const skippable = execute
          .filter(({ skippable }) => skippable)
          .map(({ file }) => file);
        let selected = context.files;
        // With no files listed, Vitest reports that the filters match none.
        if (context.run && inputs.size) {
          selected = execute.map(({ file }) => file);
          explain(adopted, plan);
        }
        const executes = !reused.length || selected.length > 0;
        let failure: unknown;
        const started = Date.now();
        if (executes) {
          record?.record(
            Object.fromEntries(
              await Promise.all(
                providers().map(async (provider) => [
                  provider,
                  (await lockedAccount(provider).catch(() => {})) ?? null,
                ]),
              ),
            ),
          );
          tests.unsettled = !replay;
          try {
            await r.run(vitestTask, { files: selected, reportPath: report });
          } catch (error) {
            failure = error;
          }
          // Vitest writes its report after the tests and their cleanup. When it
          // is interrupted, it can exit without cleanup or outlive this process.
          tests.unsettled = !replay && !fs.existsSync(report);
          record?.stop(!tests.unsettled);
        }
        // Vitest loads each file when its turn comes, so a file that changed
        // since its inputs were read may have run with either version. Its
        // pass is then evidence of neither.
        const changed = new Set(changedSince(inputs));
        for (const file of changed) inputs.delete(file);
        if (changed.size)
          r.reporter.warn(
            `The inputs of these files changed during the batch, so it gives no evidence of them. Run them again:\n${[...changed].map((f) => "  " + f).join("\n")}`,
          );
        // A failing run still records the tests that passed.
        if (finish || context.record || context.evidence) {
          if (executes && !fs.existsSync(report))
            throw failure ?? new Error("Missing Vitest report");
          const { passed, files, observations, unjudged, failedObservations } =
            executes
              ? testResults(report)
              : {
                  passed: new Map(),
                  files: new Map<string, string>(),
                  observations: undefined,
                  unjudged: new Set<string>(),
                  failedObservations: new Set<string>(),
                };
          // A replay says nothing about these files, so the run keeps what it
          // had on them.
          const left = replay ? [...unjudged] : [];
          for (const file of left) {
            files.delete(file);
            passed.delete(file);
            observations?.delete(file);
          }
          for (const file of changed) passed.delete(file);
          for (const [file, observed] of observations ?? [])
            for (const { module, reused, finishedAt } of observed)
              r.reporter.info(
                `${file} judged ${reused ? "a saved" : "a live"} observation of ${module} from ${finishedAt}`,
              );
          const citations = evidence(passed);
          // Reused evidence keeps the date of the batch that ran it.
          const kept = new Set(reused.filter((file) => !changed.has(file)));
          const reusedCitations = (adopted?.passed ?? []).filter((test) =>
            kept.has(test.path),
          );
          if (context.run) {
            const failed = [...files.values()].filter(
              (status) => status === "failed",
            ).length;
            r.reporter.info(
              `${plural(reused.length, "file")} reused (${plural(reusedCitations.length, "citation")}), ` +
                `${plural(files.size, "file")} executed (${files.size - failed} passed, ${failed} failed)`,
            );
          }
          if (context.evidence)
            console.log(
              JSON.stringify([...reusedCitations, ...citations], null, 2),
            );
          if (context.record) {
            // The batch that ran a file of another run may have recorded its
            // date in another worktree only.
            const shared = reusedCitations.filter(
              ({ path }) => adopted?.results?.[path]?.shared,
            );
            const dated: Passed = new Map(passed);
            for (const { path, name, verifiedAt } of shared)
              dated.set(path, new Map(dated.get(path)).set(name, verifiedAt));
            for (const { filePath, count } of await recordVerifiedAt(dated)) {
              r.reporter.info(
                `Updated verifiedAt in ${filePath} (${count} citation${count === 1 ? "" : "s"})`,
              );
            }
          }
          if (finish) {
            const results = judge(
              files,
              observations,
              failedObservations,
              started,
            );
            finish({
              adopted,
              results,
              files,
              passed: citations,
              success: !failure,
              fingerprints: new Map(
                [...inputs].map(([f, { fingerprint }]) => [f, fingerprint]),
              ),
              inputs,
              calls: readCalls(callsDir),
              skippable,
              observations,
              reused: reused.length > 0,
              replay,
            });
            finish = undefined;
            await cache?.record(
              [...results].flatMap(([path, result]): Unsent[] => {
                const { status, judged, observed } = result;
                const times = { judged, observed };
                if (status === "failed") return [{ status, path, times }];
                const fingerprint = inputs.get(path)?.fingerprint;
                const tests = Array.from(
                  passed.get(path) ?? [],
                  ([name, verifiedAt]) => ({ name, verifiedAt }),
                );
                // A pass without citations, such as of skipped tests, shows
                // nothing.
                return fingerprint && tests.length
                  ? [{ status, path, fingerprint, times, tests }]
                  : [];
              }),
            );
          }
          const missed = skippable.filter((f) => files.get(f) === "failed");
          if (missed.length)
            r.reporter.warn(
              `Method-level reuse would have skipped these files, which failed. Check whether the code change caused it:\n${missed.map((f) => "  " + f).join("\n")}`,
            );
          if (left.length)
            throw new Error(
              `The replay could not judge these files, and left their evidence as it was:\n${left.map((f) => "  " + f).join("\n")}\nRun them without --replay to observe the provider.`,
            );
        }
        if (failure) throw failure;
      } finally {
        finish?.(
          replay
            ? { files: new Map(), passed: [], success: false, replay }
            : undefined,
        );
        if (record) {
          // The cleanup of a test can fail, and interrupted tests have none.
          const left = await tearDown(record.batch, { info }).catch(
            (error: Error) => [error.message],
          );
          if (left.length) warn(leftMessage(record.batch, left));
          else {
            removeRecord(record.batch);
            if (!recovering) tests.unsettled = false;
          }
        }
        await lock?.release(tests.unsettled);
        fs.rmSync(dir, { recursive: true, force: true });
      }
    };
    // pok stops the processes that a command started when it is interrupted,
    // but not a command that waits.
    const controller = new AbortController();
    const abort = () => controller.abort();
    if (context.queue) {
      process.on("SIGINT", abort);
      process.on("SIGTERM", abort);
    }
    const { signal } = controller;
    try {
      // A batch takes a while to start, also when it doesn't have to wait.
      if (context.run) dequeue = queueBatch(context.run);
      if (!context.queue)
        await withTestLock((tests) => run(tests), { isRecoverable });
      else
        await withTestLock(
          (tests) =>
            run(tests, {
              signal,
              onWait: (message) => r.reporter.info(message),
            }),
          {
            isRecoverable,
            queue: {
              signal,
              onWait: ({ pid, cwd }) =>
                r.reporter.info(
                  `Waiting for the test run of process ${pid} in ${cwd}`,
                ),
            },
          },
        );
    } catch (error) {
      if (signal.aborted) throw new CancelError();
      throw error;
    } finally {
      dequeue?.();
      process.off("SIGINT", abort);
      process.off("SIGTERM", abort);
    }
  },
});
