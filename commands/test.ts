import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { defineCommand } from "@pokit/core";
import { z } from "zod";
import { passedFiles, recordVerifiedAt } from "./_lib/record.ts";

export const command = defineCommand({
  label: "Run the tests against the providers' APIs",
  description:
    "Credentials come from .env, which pok loads. Without --record the blueprints are left alone, so that tests can run while another process edits a blueprint.",
  context: {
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
    record: {
      from: "flag",
      schema: z.boolean().optional(),
      description: "Set verifiedAt to today on the citations of passing files",
    },
  },
  run: async (r, { context }) => {
    if (context.slow) process.env.SLOW_TESTS = "1";
    const report = path.join(
      fs.mkdtempSync(path.join(os.tmpdir(), "blueprints-")),
      "report.json",
    );
    let failure: unknown;
    try {
      await r.exec([
        "pnpm",
        "exec",
        "vitest",
        "run",
        "--reporter=default",
        "--reporter=json",
        `--outputFile.json=${report}`,
        ...context.files,
      ]);
    } catch (error) {
      failure = error;
    }
    // A failing run still records the files that passed.
    if (context.record && fs.existsSync(report)) {
      const { today, updated } = await recordVerifiedAt(passedFiles(report));
      for (const { filePath, count } of updated) {
        r.reporter.info(
          `Updated verifiedAt to ${today} in ${filePath} (${count} citation${count === 1 ? "" : "s"})`,
        );
      }
    }
    if (failure) throw failure;
  },
});
