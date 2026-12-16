import { cloudflareAccess } from "../lib/reports/cloudflare.ts";
import { cloudflareId } from "../lib/providers/cloudflare.ts";
import { quotaInventory } from "../lib/reports/quotas.ts";
import { defineCommand } from "@pokit/core";
import { z } from "zod";
import { STS } from "@aws-sdk/client-sts";
import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { awsServiceId } from "../lib/writers/service.ts";
import { awsSdk } from "../lib/files/packages.ts";
import { readService } from "../lib/files/services.ts";
import { listOperations } from "../lib/providers/index.ts";

export const command = defineCommand({
  label: "Check AWS quotas or Cloudflare token and read access",
  context: {
    args: {
      from: "args",
      schema: z.array(z.string()).default([]),
      description: "AWS or Cloudflare service ID",
    },
    "user-token": {
      from: "flag",
      schema: z.boolean().optional(),
      description: "Verify a Cloudflare user token instead of an account token",
    },
    region: {
      from: "flag",
      schema: z.string().optional(),
      description: "Region for identity and quota reads",
    },
    quotas: {
      from: "flag",
      schema: z.string().optional(),
      description:
        "Service Quotas service code if different from the SDK suffix",
    },
  },
  run: async (r, { context }) => {
    if (context.args.length !== 1)
      throw new Error("Expected aws/<service> or cloudflare/<service>");
    const id = z.union([awsServiceId, cloudflareId]).parse(context.args[0]);
    const service = readService(id);
    if (!service) throw new Error("Missing service definition for " + id);
    const operations = await listOperations(service.model);
    if (id.startsWith("cloudflare/")) {
      if (context.region || context.quotas)
        throw new Error("--region and --quotas are only for AWS");
      const user = !!context["user-token"];
      const results = await cloudflareAccess(operations, user);
      r.reporter.info(
        `${id}: active ${user ? "user" : "account"} token. ${operations.length} operations. Write permissions untested.`,
      );
      for (const { operation, status } of results)
        r.reporter[status === "accessible" ? "info" : "warn"](
          operation + ": " + status,
        );
      if (!results.length)
        r.reporter.warn(
          "No supported read probe for this service. Service access untested.",
        );
      return;
    }
    if (context["user-token"])
      throw new Error("--user-token is only for Cloudflare");
    const sdk = awsSdk("blueprints/" + id);
    r.reporter.info(`${id}: ${sdk.client}, ${operations.length} operations`);
    const region =
      context.region ??
      process.env.AWS_REGION ??
      process.env.AWS_DEFAULT_REGION;
    if (!region) throw new Error("Set --region or AWS_REGION");
    const { Account } = await new STS({ region }).getCallerIdentity({});
    r.reporter.info(
      `AWS account ${Account}, region ${region}. Write permissions untested.`,
    );
    const quotas = new ServiceQuotas({ region });
    const entries = await quotaInventory(
      quotas,
      context.quotas ?? id.slice(4),
    ).catch((error: unknown) => {
      if (!(error instanceof Error) || error.name !== "NoSuchResourceException")
        throw error;
      return [];
    });
    for (const { quota: q, source } of entries) {
      const value = q.ErrorReason ? "unknown" : (q.Value ?? "unknown");
      const unit = q.Unit && q.Unit !== "None" ? " " + q.Unit : "";
      r.reporter[value === 0 || value === "unknown" ? "warn" : "info"](
        `${q.QuotaCode} ${q.QuotaName}: ${value}${unit} (${source})`,
      );
    }
    if (!entries.length)
      r.reporter.warn(
        "No quotas returned. Check --quotas <service-code> and --region. Try us-east-1 for global services.",
      );
  },
});
