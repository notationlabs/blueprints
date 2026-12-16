import { expect, test } from "vitest";
import { estimateCost } from "../../cli/lib/reports/cost.ts";

test("the recorded Vectorize usage reproduces the cost table", () => {
  const cost = estimateCost(
    [
      "gpt-6.3-astra",
      "736515",
      "57918273",
      "149522",
      "gemini-4-neon",
      "474893",
      "9802958",
      "70785",
    ],
    3,
  );
  expect(cost.models["gpt-6.3-astra"]!.toFixed(2)).toBe("35.04");
  expect(cost.models["gemini-4-neon"]!.toFixed(2)).toBe("3.96");
  expect(cost.total.toFixed(2)).toBe("39.00");
  expect(cost.perBlueprint.toFixed(2)).toBe("13.00");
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
