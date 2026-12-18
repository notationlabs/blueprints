import {
  findRun,
  partition,
  queueBatch,
  runName,
  startBatch,
  runDirectory,
} from "../lib/files/runs.ts";
import { fingerprinter } from "../lib/files/fingerprints.ts";
import { type LiveTests, withTestLock } from "../lib/files/test-run.ts";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CancelError, defineCommand } from "@pokit/core";
import { z } from "zod";
import { recordVerifiedAt } from "../lib/writers/verified-at.ts";
import { evidence, testResults } from "../lib/files/tests.ts";
import { writeClientsTask } from "../tasks/clients.ts";
import { vitestListTask, vitestTask } from "../tasks/vitest.ts";
import { readJson } from "../utils/json.ts";

const plural = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? "" : "s"}`;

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
  },
  run: async (r, { context }) => {
    if (context.slow) process.env.SLOW_TESTS = "1";
    if (context.cost) process.env.COST_TESTS = "1";
    const replay = !!context.replay;
    if (replay && !context.run) throw new Error("--replay needs --run <name>");
    if (replay && context.force)
      throw new Error("--replay can't observe again, so it excludes --force");
    // Only this command's flags decide what the tests may do.
    delete process.env.BLUEPRINTS_REPLAY;
    delete process.env.BLUEPRINTS_OBSERVATIONS;
    delete process.env.BLUEPRINTS_OBSERVE_AFTER;
    if (replay) process.env.BLUEPRINTS_REPLAY = "1";
    let dequeue: (() => void) | undefined;
    const run = async (tests: LiveTests) => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "blueprints-"));
      const report = path.join(dir, "report.json");
      let finish;
      try {
        const previous = context.run ? findRun(context.run) : undefined;
        if (replay && !previous)
          throw new Error("Unknown test run: " + context.run);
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
        }
        // The tests use the clients, which must match the blueprints.
        await r.run(writeClientsTask());
        // A named run fingerprints its files, from before they run, so that a
        // later batch can reuse those that pass.
        let fingerprints: Map<string, string> | undefined;
        let reused: string[] = [];
        let selected = context.files;
        if (context.run) {
          const list = path.join(dir, "list.json");
          await r.run(vitestListTask, {
            files: context.files,
            reportPath: list,
          });
          const fingerprint = fingerprinter();
          const flags = { slow: !!context.slow, cost: !!context.cost };
          const listed: { file: string }[] = readJson(list);
          fingerprints = new Map(
            listed.map(({ file }) => {
              const relative = path
                .relative(process.cwd(), file)
                .split(path.sep)
                .join("/");
              return [relative, fingerprint(relative, flags)];
            }),
          );
          const split = partition(
            context.force ? undefined : previous,
            fingerprints,
          );
          reused = split.reused;
          // With no files listed, Vitest reports that the filters match none.
          if (fingerprints.size) selected = split.execute;
          if (reused.length)
            r.reporter.info(
              `Reusing ${plural(reused.length, "unchanged passing file")} from ${context.run}:\n` +
                reused.map((f) => "  " + f).join("\n"),
            );
        }
        const executes = !reused.length || selected.length > 0;
        let failure: unknown;
        if (executes) {
          tests.unsettled = !replay;
          try {
            await r.run(vitestTask, { files: selected, reportPath: report });
          } catch (error) {
            failure = error;
          }
          // Vitest writes its report after the tests and their cleanup. When it
          // is interrupted, it can exit without cleanup or outlive this process.
          tests.unsettled = !replay && !fs.existsSync(report);
        }
        // A failing run still records the tests that passed.
        if (finish || context.record || context.evidence) {
          if (executes && !fs.existsSync(report))
            throw failure ?? new Error("Missing Vitest report");
          const { passed, files, observations, unjudged } = executes
            ? testResults(report)
            : {
                passed: new Map(),
                files: new Map<string, string>(),
                observations: undefined,
                unjudged: new Set<string>(),
              };
          // A replay says nothing about these files, so the run keeps what it
          // had on them.
          const left = replay ? [...unjudged] : [];
          for (const file of left) {
            files.delete(file);
            passed.delete(file);
            observations?.delete(file);
          }
          for (const [file, observed] of observations ?? [])
            for (const { module, reused, finishedAt } of observed)
              r.reporter.info(
                `${file} judged ${reused ? "a saved" : "a live"} observation of ${module} from ${finishedAt}`,
              );
          const citations = evidence(passed);
          // Reused evidence keeps the date of the batch that ran it.
          const kept = new Set(reused);
          const reusedCitations = (previous?.passed ?? []).filter((test) =>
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
            for (const { filePath, count } of await recordVerifiedAt(passed)) {
              r.reporter.info(
                `Updated verifiedAt in ${filePath} (${count} citation${count === 1 ? "" : "s"})`,
              );
            }
          }
          if (finish) {
            finish({
              files,
              passed: citations,
              success: !failure,
              fingerprints,
              observations,
              reused: reused.length > 0,
              replay,
            });
            finish = undefined;
          }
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
        fs.rmSync(dir, { recursive: true, force: true });
      }
    };
    if (!context.queue) {
      await withTestLock(run);
      return;
    }
    // pok stops the processes that a command started when it is interrupted,
    // but not a command that waits.
    const controller = new AbortController();
    const abort = () => controller.abort();
    process.on("SIGINT", abort);
    process.on("SIGTERM", abort);
    try {
      if (context.run) dequeue = queueBatch(context.run);
      await withTestLock(run, {
        queue: {
          signal: controller.signal,
          onWait: ({ pid, cwd }) =>
            r.reporter.info(
              `Waiting for the test run of process ${pid} in ${cwd}`,
            ),
        },
      });
    } catch (error) {
      if (controller.signal.aborted) throw new CancelError();
      throw error;
    } finally {
      dequeue?.();
      process.off("SIGINT", abort);
      process.off("SIGTERM", abort);
    }
  },
});
