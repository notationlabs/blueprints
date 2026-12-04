import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { defineTask } from "@pokit/core";
import {
  SCHEMA,
  schemaPackage,
  TYPES,
  versionMismatch,
} from "../lib/files/schema.ts";
import { schemaTypes } from "../lib/writers/schema-types.ts";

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

// The blueprints package depends on the schema package's version in the
// workspace, so that version has to be on the registry before the blueprints
// package is published. pok's release runs the groups one at a time and
// doesn't order them.
export const checkSchemaPublishedTask = defineTask({
  label: "Check that the schema package is published",
  run: async (_r, { reporter }) => {
    const { name, version } = schemaPackage();
    try {
      execFileSync("npm", ["view", `${name}@${version}`, "version"], {
        stdio: ["ignore", "pipe", "ignore"],
      });
    } catch {
      throw new Error(
        `${name}@${version} isn't published, and @notation/blueprints depends on it. Release it first with \`pok version --packages schema\` and \`pok publish --packages schema\`.`,
      );
    }
    reporter.success(`${name}@${version} is published`);
  },
});
