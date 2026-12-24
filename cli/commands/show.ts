import { defineCommand } from "@pokit/core";
import { z } from "zod";
import { idFromPath, readBlueprints } from "../lib/files/blueprints.ts";
import { outlineBlueprint } from "../lib/reports/outline.ts";
import { showBlueprint } from "../lib/reports/show.ts";

export const command = defineCommand({
  label: "Print an outline of a blueprint, or a part of it",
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
    full: {
      from: "flag",
      schema: z.boolean().optional(),
      description: "Show the whole blueprint",
    },
    field: {
      from: "flag",
      schema: z.string().optional(),
      description:
        "Show only the field at this path, such as cors.rules[].allowed.origins",
    },
    call: {
      from: "flag",
      schema: z.string().optional(),
      description: "Show only the call with this name",
    },
    error: {
      from: "flag",
      schema: z.string().optional(),
      description: "Show only the errors with this code",
    },
    operation: {
      from: "flag",
      schema: z.string().optional(),
      description: "Show only this operation, such as delete",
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
    const { full, details, field, call, error, operation } = context;
    const selection = { section, field, call, error, operation };
    const selected = Object.values(selection).some(
      (name) => name !== undefined,
    );
    if (full && selected)
      throw new Error("Give --full or a part of the blueprint, not both");
    console.log(
      full || details || selected
        ? showBlueprint(file.blueprint, { ...selection, details })
        : outlineBlueprint(file.blueprint),
    );
  },
});
