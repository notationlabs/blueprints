import { defineTask } from "@pokit/core";
import { checkBlueprints } from "../lib/checks/index.ts";
import { listBlueprintFiles } from "../lib/files/blueprints.ts";
import { schemaErrors } from "../lib/checks/schema.ts";
import { readJson } from "../utils/json.ts";

// A file that isn't JSON fails with the parser's message, as its one error. A
// file that can't be read fails the task.
function fileErrors(filePath: string): string[] {
  let value: unknown;
  try {
    value = readJson(filePath);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return [`not valid JSON: ${error.message}`];
  }
  return schemaErrors(value);
}

export const validateBlueprintsTask = defineTask({
  label: "Validate the blueprints against the schema",
  run: async (_r, { reporter }) => {
    const files = listBlueprintFiles();
    const failed = files
      .map((filePath) => ({ filePath, errors: fileErrors(filePath) }))
      .filter(({ errors }) => errors.length > 0);
    for (const { filePath, errors } of failed) {
      reporter.error(
        `${filePath}:\n${errors.map((e) => `  - ${e}`).join("\n")}`,
      );
    }
    if (failed.length > 0)
      throw new Error("The blueprints don't match the schema");
    reporter.success(`Validated ${files.length} blueprints`);
  },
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
