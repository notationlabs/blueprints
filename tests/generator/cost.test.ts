import { expect, test } from "vitest";
import { estimateCost } from "../../cli/lib/reports/cost.ts";

test("the recorded Vectorize usage reproduces the cost table", () => {
  const cost = estimateCost(
    [
      "gpt-6.3-astra",
      "990294",
      "82422784",
      "198311",
      "gemini-4-neon",
      "795739",
      "13016252",
      "106767",
    ],
    3,
  );
  expect(cost.models["gpt-6.3-astra"]!.toFixed(2)).toBe("48.82");
  expect(cost.models["gemini-4-neon"]!.toFixed(2)).toBe("5.94");
  expect(cost.total.toFixed(2)).toBe("54.77");
  expect(cost.perBlueprint.toFixed(2)).toBe("18.26");
});

test("aggregate sessions before rounding", () => {
  const session = ["gpt-6.3-astra", "0", "10000", "0"];
  const cost = estimateCost([...session, ...session], 1);
  expect(cost.models["gpt-6.3-astra"]).toBeCloseTo(0.008);
  expect(cost.total.toFixed(2)).toBe("0.01");
});

test("reject incomplete, invalid or unpriced usage", () => {
  for (const args of [
    [],
    ["gpt-6.3-astra", "1", "2"],
    ["unknown", "1", "2", "3"],
    ["gemini-4-neon", "-1", "2", "3"],
  ])
    expect(() => estimateCost(args, 1)).toThrow();
});
