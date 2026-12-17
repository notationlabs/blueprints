import { defineCommand } from "@pokit/core";
import { z } from "zod";
import { estimateCost, models as pricedModels } from "../lib/reports/cost.ts";

export const command = defineCommand({
  label: "Estimate API cost in USD at the Vectorize baseline rates",
  context: {
    usage: {
      from: "args",
      schema: z.array(z.string()),
      description: `Repeat <${pricedModels.join(" or ")}> <uncached-input> <cached-input> <output> per session`,
    },
    blueprints: {
      from: "flag",
      schema: z.coerce.number().int().positive(),
      description: "Number of blueprints created",
    },
  },
  run: async (_r, { context }) => {
    const { models, total, perBlueprint } = estimateCost(
      context.usage,
      context.blueprints,
    );
    for (const [model, cost] of Object.entries(models))
      console.log(model, cost.toFixed(2));
    console.log("Total USD", total.toFixed(2));
    console.log("USD per blueprint", perBlueprint.toFixed(2));
  },
});
