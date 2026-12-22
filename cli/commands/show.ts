import { defineCommand } from "@pokit/core";
import { z } from "zod";
import { idFromPath, readBlueprints } from "../lib/files/blueprints.ts";
import { showBlueprint } from "../lib/reports/show.ts";

export const command = defineCommand({
  label: "Print a blueprint in compact form",
  context: {
    args: {
      from: "args",
      schema: z.array(z.string()).default([]),
      description:
        "Blueprint ID and optional section or claim group, such as aws/cloudfront/key-value-store @1",
    },
    details: {
      from: "flag",
      schema: z.boolean().optional(),
      description: "Include all statements and citations in the selection",
    },
    field: {
      from: "flag",
      schema: z.string().optional(),
      description:
        "Show only the field at this path, such as cors.rules[].allowed.origins",
    },
  },
  run: async (_r, { context }) => {
    const [id, section] = context.args;
    if (!id || context.args.length > 2)
      throw new Error("Expected a blueprint ID and an optional section or @ID");
    const files = readBlueprints(id);
    const file = files.find(({ filePath }) => idFromPath(filePath) === id);
    if (!file)
      throw new Error(
        `${id} is a service. Give one of its blueprints: ${files.map((f) => idFromPath(f.filePath)).join(", ")}`,
      );
    console.log(
      showBlueprint(file.blueprint, {
        section,
        field: context.field,
        details: context.details,
      }),
    );
  },
});
