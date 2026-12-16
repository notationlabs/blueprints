import { evidenceSummary } from "../lib/reports/evidence.ts";
import { readBlueprints } from "../lib/files/blueprints.ts";
import { defineCommand } from "@pokit/core";
import { z } from "zod";
import { type Coverage, coverage } from "../lib/reports/coverage.ts";

const list = (items: string[]) => items.map((item) => `    - ${item}`);

function render(service: Coverage) {
  const excluded = service.excluded.flatMap((e) => e.operations);
  return [
    `${service.id}: ${service.operations.length} operations, ${service.unaccounted.length} unaccounted for`,
    ...service.blueprints.map((bp) => `  ${bp.operations.length} in ${bp.id}`),
    `  ${excluded.length} excluded`,
    ...service.excluded.map((e) => `    - ${e.operations.length}: ${e.reason}`),
    ...(service.unaccounted.length > 0
      ? [
          `  ${service.unaccounted.length} unaccounted for`,
          ...list(service.unaccounted),
        ]
      : []),
    ...(service.problems.length > 0
      ? ["  problems", ...list(service.problems)]
      : []),
  ].join("\n");
}

function level(service: Coverage) {
  if (service.problems.length > 0) return "error";
  if (service.unaccounted.length > 0) return "warn";
  return "success";
}

export const command = defineCommand({
  label: "Report provider operations that no blueprint has",
  context: {
    evidence: {
      from: "flag",
      schema: z.boolean().optional(),
      description:
        "Include test, source and outstanding evidence counts per blueprint",
    },
    services: {
      from: "args",
      schema: z.array(z.string()).default([]),
      description:
        "Services to report, such as aws/cloudwatch-logs. All by default",
    },
  },
  run: async (r, { context }) => {
    const reports = await coverage(context.services);
    for (const id of context.services)
      if (!reports.some((r) => r.id === id))
        throw new Error("Unknown service: " + id);
    for (const service of reports) {
      r.reporter[level(service)](render(service));
      if (context.evidence && service.blueprints.length) {
        for (const { blueprint } of readBlueprints(service.id)) {
          const summary = evidenceSummary(blueprint);
          const level =
            summary.tests === 0 || summary.uncited.length ? "warn" : "info";
          r.reporter[level](blueprint.id + ": " + JSON.stringify(summary));
        }
      }
    }
  },
});
