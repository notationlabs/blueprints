import { defineCommand } from "@pokit/core";
import { writeSchemaTask } from "../tasks/schema.ts";

export const command = defineCommand({
  label: "Generate the schema's JSON schema and types",
  run: async (r) => {
    await r.run(writeSchemaTask);
  },
});
