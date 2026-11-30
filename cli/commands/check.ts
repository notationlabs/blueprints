import { defineCommand } from "@pokit/core";
import {
  checkBlueprintsTask,
  validateBlueprintsTask,
} from "../tasks/blueprints.ts";
import { checkFormatTask } from "../tasks/prettier.ts";
import { checkSchemaPackageTask } from "../tasks/schema.ts";
import { typecheckTask } from "../tasks/typescript.ts";

export const command = defineCommand({
  label: "Check blueprints, schema and formatting",
  run: async (r) => {
    await r.run(validateBlueprintsTask);
    await r.run(checkBlueprintsTask);
    await r.run(checkSchemaPackageTask);
    await r.run(typecheckTask);
    await r.run(checkFormatTask);
  },
});
