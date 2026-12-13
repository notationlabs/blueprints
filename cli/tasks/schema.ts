import fs from "node:fs";
import { defineTask } from "@pokit/core";
import { schemaFiles } from "../lib/writers/schema.ts";

export const writeSchemaTask = defineTask({
  label: "Generate the schema's JSON schema and types",
  run: async (_r, { reporter }) => {
    for (const { file, text } of await schemaFiles()) {
      fs.writeFileSync(file, text);
      reporter.success(`Wrote ${file}`);
    }
  },
});

// The package ships these files as they are committed, so they have to match
// the zod schema and the package's version before a release.
export const checkSchemaPackageTask = defineTask({
  label: "Check the schema package",
  run: async (_r, { reporter }) => {
    for (const { file, text } of await schemaFiles()) {
      if (fs.readFileSync(file, "utf8") !== text) {
        throw new Error(
          `${file} is out of date with schema/blueprint.schema.ts or schema/package.json. Run \`pok schema\`.`,
        );
      }
    }
    reporter.success("The schema package matches the schema");
  },
});
