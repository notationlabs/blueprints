import { defineTask } from "@pokit/core";
import { checkBlueprints } from "../lib/blueprints/checks/index.ts";
import { SCHEMA } from "../lib/schema.ts";

export const validateBlueprintsTask = defineTask({
  label: "Validate the blueprints against the schema",
  exec: `pnpm exec ajv validate --spec=draft2020 --strict=false -s ${SCHEMA} -d 'blueprints/*/*/*.json'`,
});

export const checkBlueprintsTask = defineTask({
  label: "Check the blueprints",
  run: async (_r, { reporter }) => {
    const checked = checkBlueprints();
    const failed = checked.filter(({ errors }) => errors.length > 0);
    for (const { filePath, errors } of failed) {
      reporter.error(
        `${filePath}:\n${errors.map((e) => `  - ${e}`).join("\n")}`,
      );
    }
    if (failed.length > 0) throw new Error("The blueprints have errors");
    reporter.success(`Checked ${checked.length} blueprints`);
  },
});
