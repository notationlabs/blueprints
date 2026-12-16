import { defineCommand } from "@pokit/core";
import { z } from "zod";
import { readService, listServiceIds } from "../lib/files/services.ts";
import { discover } from "../lib/reports/discovery.ts";

export const command = defineCommand({
  label: "Group provider operations or inspect one operation",
  context: {
    args: {
      from: "args",
      schema: z.array(z.string()).default([]),
      description: "Service ID and optional operation name",
    },
  },
  run: async (_r, { context }) => {
    if (context.args.length > 2)
      throw new Error("Expected service ID and optional operation name");
    const [id, operation] = context.args;
    if (!id || !listServiceIds().includes(id))
      throw new Error("Unknown service: " + id);
    const service = readService(id)!;
    console.log(
      JSON.stringify(await discover(service.model, operation), null, 2),
    );
  },
});
