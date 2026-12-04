import { defineCommand } from "@pokit/core";
import { checkSchemaPublishedTask } from "../tasks/schema.ts";

export const command = defineCommand({
  label: "Check that the schema version is published",
  run: async (r) => {
    await r.run(checkSchemaPublishedTask);
  },
});
