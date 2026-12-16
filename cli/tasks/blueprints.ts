import { defineTask } from "@pokit/core";
import { checkBlueprints } from "../lib/checks/index.ts";
import { scopedFiles } from "../lib/files/blueprints.ts";
import { schemaErrors } from "../lib/checks/schema.ts";
import { readJson } from "../utils/json.ts";

/**
 * The schema errors of the blueprint at `filePath`, or the parser's message
 * when it isn't JSON. Throws when the file can't be read.
 */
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

export const validateBlueprintsTask = (scope?: string) =>
  defineTask({
    label: "Validate the blueprints against the schema",
    run: async (_r, { reporter }) => {
      const files = scopedFiles(scope);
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

export const checkBlueprintsTask = (scope?: string) =>
  defineTask({
    label: "Check the blueprints",
    run: async (_r, { reporter }) => {
      const checked = checkBlueprints(scope);
      for (const { filePath, warnings } of checked) {
        if (warnings.length === 0) continue;
        reporter.warn(
          `${filePath}:\n${warnings.map((w) => `  - ${w}`).join("\n")}`,
        );
      }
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
