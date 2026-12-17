import { z } from "zod";

// Vectorize baseline, 2026-12-16. USD per million uncached input, cached input and output tokens.
const rates = {
  "gpt-6.3-astra": [8, 0.4, 40],
  "gemini-4-neon": [3, 0.15, 15],
} as const;

export const models = Object.keys(rates) as (keyof typeof rates)[];
const tokens = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.int().nonnegative());
const usage = z.tuple([z.enum(models), tokens, tokens, tokens]);

export function estimateCost(args: string[], blueprints: number) {
  if (!args.length || args.length % 4)
    throw new Error(
      "Expected groups of <model> <uncached-input> <cached-input> <output>",
    );

  const costs = new Map<string, number>();
  for (let i = 0; i < args.length; i += 4) {
    const [model, input, cached, output] = usage.parse(args.slice(i, i + 4));
    const [iRate, cRate, oRate] = rates[model];
    const usd = (input * iRate + cached * cRate + output * oRate) / 1_000_000;
    costs.set(model, (costs.get(model) ?? 0) + usd);
  }
  const total = [...costs.values()].reduce((sum, value) => sum + value, 0);
  return {
    models: Object.fromEntries(costs),
    total,
    perBlueprint: total / blueprints,
  };
}
