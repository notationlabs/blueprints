import { defineCommand } from "@pokit/core";
import { z } from "zod";
import { runName, waitForBatch } from "../lib/files/runs.ts";

export const command = defineCommand({
  label: "Wait for a named provider test batch to finish",
  context: {
    name: {
      from: "args",
      schema: z.array(runName).default([]),
      description: "Run name supplied to pok test --run",
    },
    timeout: {
      from: "flag",
      schema: z.coerce.number().int().positive().default(3600),
      description: "Maximum wait in seconds",
    },
  },
  run: async (r, { context }) => {
    if (context.name.length !== 1)
      throw new Error("Expected a single run name");
    const name = context.name[0]!;
    const result = await waitForBatch(name, context.timeout * 1000);
    if (result.status !== "passed" || result.failed.length)
      throw new Error(
        [name + ": " + result.status, ...result.failed].join("\n"),
      );
    r.reporter.success(
      name + ": " + result.passed.length + " passing citations across batches",
    );
  },
});
