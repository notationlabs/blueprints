import { readRun, runName } from "../lib/files/runs.ts";
import { groupByCause, outdated } from "../lib/reports/plan.ts";
import { readService } from "../lib/files/services.ts";
import { fetchJsonCached } from "../utils/http.ts";
import type { Document } from "../lib/providers/openapi.ts";
import { openApiProblems } from "../lib/reports/openapi.ts";
import { evidenceSummary, reconcile } from "../lib/reports/evidence.ts";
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
    run: {
      from: "flag",
      schema: runName.optional(),
      description: "Check citations against the named test run",
    },
    openapi: {
      from: "flag",
      schema: z.boolean().optional(),
      description:
        "Check model references and API token groups for OpenAPI services",
    },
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
    const issues: string[] = [];
    const selected = [];
    for (const service of reports) {
      r.reporter[level(service)](render(service));
      if (!context.evidence && !context.run && !context.openapi) continue;
      const blueprints = service.blueprints.length
        ? readBlueprints(service.id).map((f) => f.blueprint)
        : [];
      selected.push(...blueprints);
      if (context.evidence) {
        for (const blueprint of blueprints) {
          const summary = evidenceSummary(blueprint);
          const level =
            summary.tests === 0 || summary.uncited.length ? "warn" : "info";
          r.reporter[level](blueprint.id + ": " + JSON.stringify(summary));
        }
      }
      if (context.openapi) {
        const model = readService(service.id)?.model;
        if (model && "openapi" in model) {
          const doc = await fetchJsonCached<Document>(model.openapi);
          issues.push(...openApiProblems(blueprints, model.openapi, doc));
        } else if (context.services.length)
          issues.push(service.id + " has no OpenAPI model");
      }
      if (context.openapi || context.run) issues.push(...service.problems);
    }
    if (context.run) {
      const result = readRun(context.run);
      if (result.status !== "passed")
        issues.push(
          "Test run " + context.run + " is " + result.status,
          ...result.failed,
        );
      const { matched, missing, uncited, relevant } = reconcile(
        selected,
        result.passed,
        reports.map((r) => r.id),
      );
      r.reporter.info(
        `${matched} distinct citations matched, ${missing.length} missing, ${uncited.length} uncited`,
      );
      issues.push(
        ...missing.map((k) => "No matching pass: " + k),
        ...uncited.map((k) => "Uncited pass: " + k),
        ...groupByCause(outdated(result, relevant)).map(
          ({ why, files }) =>
            `Outdated pass, ${why}:\n${files.map((f) => "  " + f).join("\n")}`,
        ),
      );
    }
    if (issues.length) throw new Error(issues.join("\n"));
  },
});
