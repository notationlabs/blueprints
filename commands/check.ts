import fs from "node:fs";
import { defineCommand } from "@pokit/core";
import { checkBlueprints } from "./_lib/blueprints/checks/index.ts";
import { FORMATTED_PATHS } from "./_lib/formatting.ts";
import { SCHEMA, schemaTypes, TYPES, versionMismatch } from "./_lib/schema.ts";

export const command = defineCommand({
  label: "Check blueprints, schema and formatting",
  run: async (r) => {
    await r.exec(
      `pnpm exec ajv validate --spec=draft2020 --strict=false -s ${SCHEMA} -d 'blueprints/*/*/*.json'`,
    );

    const checked = checkBlueprints();
    const failed = checked.filter(({ errors }) => errors.length > 0);
    for (const { filePath, errors } of failed) {
      r.reporter.error(
        `${filePath}:\n${errors.map((e) => `  - ${e}`).join("\n")}`,
      );
    }
    if (failed.length > 0) throw new Error("The blueprints have errors");
    r.reporter.success(`Checked ${checked.length} blueprints`);

    const mismatch = versionMismatch();
    if (mismatch) throw new Error(mismatch);
    if (fs.readFileSync(TYPES, "utf8") !== (await schemaTypes())) {
      throw new Error(
        `${TYPES} is out of date with ${SCHEMA}. Run \`pok types\`.`,
      );
    }
    r.reporter.success("The schema package matches the schema");

    await r.exec("pnpm exec tsc -p .");
    await r.exec(["pnpm", "exec", "prettier", "--check", ...FORMATTED_PATHS]);
  },
});
