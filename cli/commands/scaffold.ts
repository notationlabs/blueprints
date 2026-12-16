import { defineCommand } from "@pokit/core";
import { z } from "zod";
import { cloudflareModel } from "../lib/providers/cloudflare.ts";
import {
  scaffoldCloudflare,
  scaffold,
  awsServiceId,
  modelUrl,
} from "../lib/writers/service.ts";
import { listOperations } from "../lib/providers/index.ts";

export const command = defineCommand({
  label: "Scaffold an AWS or Cloudflare service",
  context: {
    args: {
      from: "args",
      schema: z.array(z.string()).default([]),
      description:
        "aws/<service> <smithy-url> or cloudflare/<service> [path prefixes...]",
    },
    sdk: {
      from: "flag",
      schema: z.string().optional(),
      description: "SDK version range when absent from the workspace",
    },
  },
  run: async (r, { context }) => {
    const [service, ...prefixes] = context.args;
    if (service?.startsWith("cloudflare/")) {
      if (context.sdk) throw new Error("--sdk is only for AWS");
      const { model, operations } = await cloudflareModel(service, prefixes);
      await scaffoldCloudflare(service, model);
      r.reporter.success(
        `Created ${service} with ${operations.length} operations under ${model.paths.join(", ")}. Run pok discover ${service}.`,
      );
      return;
    }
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
