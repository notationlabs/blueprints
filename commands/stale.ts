import { defineCommand } from "@pokit/core";
import { z } from "zod";
import { checkBlueprints } from "./_lib/blueprints.ts";

export const command = defineCommand({
  label: "List the cited tests that haven't passed recently",
  context: {
    days: {
      from: "flag",
      schema: z.coerce.number().int().min(0).default(90),
      description: "How many days since a test's verifiedAt makes it stale",
    },
  },
  run: async (r, { context }) => {
    let total = 0;
    for (const { filePath, stale } of checkBlueprints(context.days)) {
      if (stale.length === 0) continue;
      total += stale.length;
      r.reporter.warn(
        `${filePath}:\n${stale
          .map(
            (item) =>
              `  - ${item.testPath} (verifiedAt ${item.verifiedAt}, ${item.ageDays}d ago)`,
          )
          .join("\n")}`,
      );
    }
    if (total === 0) {
      r.reporter.success(
        `All blueprint tests verified within ${context.days} days`,
      );
    }
  },
});
