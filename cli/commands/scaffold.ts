import { defineCommand } from "@pokit/core";
import { z } from "zod";
import { scaffold, awsServiceId, modelUrl } from "../lib/writers/service.ts";
import { listOperations } from "../lib/providers/index.ts";

export const command = defineCommand({
  label: "Scaffold a new AWS service package from its Smithy model",
  context: {
    args: {
      from: "args",
      schema: z.array(z.string()).default([]),
      description: "aws/<SDK package suffix> and Smithy HTTPS URL",
    },
    sdk: {
      from: "flag",
      schema: z.string().optional(),
      description: "SDK version range when absent from the workspace",
    },
  },
  run: async (r, { context }) => {
    if (context.args.length !== 2)
      throw new Error("Expected aws/<service> and a Smithy model URL");
    const id = awsServiceId.parse(context.args[0]);
    const smithy = modelUrl.parse(context.args[1]);
    const operations = await listOperations({ smithy });
    if (!operations.length)
      throw new Error("No service operations in " + smithy);
    await scaffold(id, smithy, context.sdk);
    r.reporter.success(
      `Created ${id} with ${operations.length} provider operations. Run pnpm install and pok discover ${id}.`,
    );
  },
});
