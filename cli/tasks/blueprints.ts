import { defineTask } from "@pokit/core";
import { checkBlueprints } from "../lib/checks/index.ts";
import { listBlueprintFiles } from "../lib/files/blueprints.ts";
import { SCHEMA } from "../lib/files/schema.ts";

export const validateBlueprintsTask = defineTask({
  label: "Validate the blueprints against the schema",
  // An AWS service's package has its package files beside its blueprints, so
  // the task names each blueprint in place of a glob.
  exec: () =>
    `pnpm exec ajv validate --spec=draft2020 --strict=false -s ${SCHEMA} ${listBlueprintFiles()
      .map((file) => `-d ${file}`)
      .join(" ")}`,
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
