import fs from "node:fs";
import { defineCommand } from "@pokit/core";
import { schemaTypes, TYPES } from "./_lib/schema.ts";

export const command = defineCommand({
  label: "Write the schema package's types from the schema",
  run: async (r) => {
    fs.writeFileSync(TYPES, await schemaTypes());
    r.reporter.success(`Wrote ${TYPES}`);
  },
});
