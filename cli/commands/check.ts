import { defineCommand } from "@pokit/core";
import {
  checkBlueprintsTask,
  validateBlueprintsTask,
} from "../tasks/blueprints.ts";
import { checkClientsTask } from "../tasks/clients.ts";
import { checkFormatTask } from "../tasks/prettier.ts";
import { checkSchemaPackageTask } from "../tasks/schema.ts";
import {
  bundlePackageTask,
  typecheckPackageTask,
  typecheckTask,
} from "../tasks/typescript.ts";

export const command = defineCommand({
  label: "Check blueprints, schema, clients and formatting",
  run: async (r) => {
    await r.run(validateBlueprintsTask);
    await r.run(checkBlueprintsTask);
    await r.run(checkSchemaPackageTask);
    await r.run(checkClientsTask);
    await r.run(typecheckTask);
    await r.run(typecheckPackageTask);
    await r.run(bundlePackageTask);
    await r.run(checkFormatTask);
  },
});
