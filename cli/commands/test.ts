import {
  findRun,
  partition,
  runName,
  startBatch,
  runDirectory,
} from "../lib/files/runs.ts";
import { fingerprinter } from "../lib/files/fingerprints.ts";
import { withTestLock } from "../lib/files/test-run.ts";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { defineCommand } from "@pokit/core";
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
        "Set verifiedAt to today on the citations of tests that passed in this batch",
    },
    force: {
      from: "flag",
      schema: z.boolean().optional(),
      description:
        "With --run, run every selected file instead of reusing unchanged passes",
    },
  },
  run: async (r, { context }) => {
    if (context.slow) process.env.SLOW_TESTS = "1";
    if (context.cost) process.env.COST_TESTS = "1";
    const run = async () => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "blueprints-"));
      const report = path.join(dir, "report.json");
      let finish;
      try {
        const previous = context.run ? findRun(context.run) : undefined;
        if (context.run) {
          finish = startBatch(context.run);
          r.reporter.info(
            "Test evidence: " + runDirectory + "/" + context.run + ".json",
          );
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
          try {
            await r.run(vitestTask, { files: selected, reportPath: report });
          } catch (error) {
            failure = error;
          }
        }
        // A failing run still records the tests that passed.
        if (finish || context.record || context.evidence) {
          if (executes && !fs.existsSync(report))
            throw failure ?? new Error("Missing Vitest report");
          const { passed, files } = executes
            ? testResults(report)
            : { passed: new Map<string, Set<string>>(), files: new Map() };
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
            const { today, updated } = await recordVerifiedAt(passed);
            for (const { filePath, count } of updated) {
              r.reporter.info(
                `Updated verifiedAt to ${today} in ${filePath} (${count} citation${count === 1 ? "" : "s"})`,
              );
            }
          }
          if (finish) {
            finish({
              files,
              passed: citations,
              success: !failure,
              fingerprints,
              reused: reused.length > 0,
            });
            finish = undefined;
          }
        }
        if (failure) throw failure;
      } finally {
        finish?.();
        fs.rmSync(dir, { recursive: true, force: true });
      }
    };
    await withTestLock(run);
  },
});
