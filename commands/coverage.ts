import { defineCommand } from "@pokit/core";
import { z } from "zod";
import { coverage } from "./_lib/coverage.ts";

const list = (items: string[]) => items.map((item) => `    - ${item}`);

export const command = defineCommand({
  label: "Report provider operations that no blueprint has",
  context: {
    services: {
      from: "args",
      schema: z.array(z.string()).default([]),
      description: "Services to report, such as aws/logs. All by default",
    },
  },
  run: async (r, { context }) => {
    const services = (await coverage()).filter(
      ({ id }) =>
        context.services.length === 0 || context.services.includes(id),
    );
    for (const service of services) {
      const excluded = service.excluded.flatMap((e) => e.operations);
      const lines = [
        `${service.id}: ${service.operations.length} operations, ${service.unaccounted.length} unaccounted for`,
        ...service.blueprints.map(
          (bp) => `  ${bp.operations.length} in ${bp.id}`,
        ),
        `  ${excluded.length} excluded`,
        ...service.excluded.map(
          (e) => `    - ${e.operations.length}: ${e.reason}`,
        ),
      ];
      if (service.unaccounted.length > 0) {
        lines.push(
          `  ${service.unaccounted.length} unaccounted for`,
          ...list(service.unaccounted),
        );
      }
      if (service.problems.length > 0) {
        lines.push("  problems", ...list(service.problems));
      }
      const report =
        service.problems.length > 0
          ? r.reporter.error
          : service.unaccounted.length > 0
            ? r.reporter.warn
            : r.reporter.success;
      report.call(r.reporter, lines.join("\n"));
    }
  },
});
