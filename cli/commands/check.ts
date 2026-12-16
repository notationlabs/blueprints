import { z } from "zod";
import { defineCommand } from "@pokit/core";
import {
  checkBlueprintsTask,
  validateBlueprintsTask,
} from "../tasks/blueprints.ts";
import { checkClientsTask } from "../tasks/clients.ts";
import { checkFormatTask } from "../tasks/prettier.ts";
import { checkSchemaPackageTask } from "../tasks/schema.ts";
import { typecheckPackageTask, typecheckTask } from "../tasks/typescript.ts";

export const command = defineCommand({
  label: "Check blueprints, schema, clients and formatting",
  context: {
    scope: {
      from: "flag",
      schema: z.string().optional(),
      description:
        "Limit to one service or resource ID. Omit for the whole repository.",
    },
  },
  run: async (r, { context: { scope } }) => {
    await r.run(validateBlueprintsTask(scope));
    await r.run(checkBlueprintsTask(scope));
    if (scope) {
      r.reporter.info(
        "Scoped blueprint checks only. Run pok check for repository-wide validation.",
      );
      return;
    }
    await r.run(checkSchemaPackageTask);
    await r.run(checkClientsTask);
    await r.run(typecheckTask);
    await r.run(typecheckPackageTask);
    await r.run(checkFormatTask);
  },
});
