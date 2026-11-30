import fs from "node:fs";
import { defineTask } from "@pokit/core";
import { SCHEMA, schemaTypes, TYPES, versionMismatch } from "../lib/schema.ts";

export const writeSchemaTypesTask = defineTask({
  label: "Generate the schema types",
  run: async (_r, { reporter }) => {
    fs.writeFileSync(TYPES, await schemaTypes());
    reporter.success(`Wrote ${TYPES}`);
  },
});

// The package ships its files as they are committed, so its version and its
// types have to match the schema before a release.
export const checkSchemaPackageTask = defineTask({
  label: "Check the schema package",
  run: async (_r, { reporter }) => {
    const mismatch = versionMismatch();
    if (mismatch) throw new Error(mismatch);
    if (fs.readFileSync(TYPES, "utf8") !== (await schemaTypes())) {
      throw new Error(
        `${TYPES} is out of date with ${SCHEMA}. Run \`pok types\`.`,
      );
    }
    reporter.success("The schema package matches the schema");
  },
});
