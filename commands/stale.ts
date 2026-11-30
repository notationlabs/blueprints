import { defineCommand } from "@pokit/core";
import { z } from "zod";
import { staleCitations } from "./_lib/blueprints/citations.ts";
import { readBlueprints } from "./_lib/blueprints/files.ts";

export const command = defineCommand({
  label: "List tests that haven't passed recently",
  context: {
    days: {
      from: "flag",
      schema: z.coerce.number().int().min(0).default(90),
      description: "How many days since a test's verifiedAt makes it stale",
    },
  },
  run: async (r, { context }) => {
    let total = 0;
    for (const { filePath, blueprint } of readBlueprints()) {
      const stale = staleCitations(blueprint, context.days);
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
