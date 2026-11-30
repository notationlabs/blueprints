import { defineCommand } from "@pokit/core";
import { writeSchemaTypesTask } from "../tasks/schema.ts";

export const command = defineCommand({
  label: "Generate the schema types",
  run: async (r) => {
    await r.run(writeSchemaTypesTask);
  },
});
