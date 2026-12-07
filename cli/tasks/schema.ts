import fs from "node:fs";
import { defineTask } from "@pokit/core";
import { SCHEMA, TYPES } from "../lib/files/schema.ts";
import { schemaJson, schemaTypes } from "../lib/writers/schema.ts";

const outputs = () => [
  { file: SCHEMA, text: schemaJson },
  { file: TYPES, text: schemaTypes },
];

export const writeSchemaTask = defineTask({
  label: "Generate the schema's JSON schema and types",
  run: async (_r, { reporter }) => {
    for (const { file, text } of outputs()) {
      fs.writeFileSync(file, await text());
      reporter.success(`Wrote ${file}`);
    }
  },
});

// The package ships its files as they are committed, so they have to match
// the zod schema and the package's version before a release.
export const checkSchemaPackageTask = defineTask({
  label: "Check the schema package",
  run: async (_r, { reporter }) => {
    for (const { file, text } of outputs()) {
      if (fs.readFileSync(file, "utf8") !== (await text())) {
        throw new Error(
          `${file} is out of date with schema/blueprint.ts or schema/package.json. Run \`pok schema\`.`,
        );
      }
    }
    reporter.success("The schema package matches the schema");
  },
});
