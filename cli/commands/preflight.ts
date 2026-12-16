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
  label: "Read AWS model, SDK, identity and applied quotas",
  context: {
    args: {
      from: "args",
      schema: z.array(z.string()).default([]),
      description: "AWS service ID",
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
    if (context.args.length !== 1) throw new Error("Expected aws/<service>");
    const id = awsServiceId.parse(context.args[0]);
    const service = readService(id);
    if (!service) throw new Error("Missing service definition for " + id);
    const sdk = awsSdk("blueprints/" + id);
    const operations = await listOperations(service.model);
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
