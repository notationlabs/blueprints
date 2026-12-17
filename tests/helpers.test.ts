import { expect, test } from "vitest";
import { expectLeftOut } from "./helpers.ts";

test("an omission check catches a converted duration even under a different key", () => {
  const input = { retention: "3 hours" };
  const check = (value: number) =>
    expectLeftOut(
      { list: { entries: [{ lifetime: value }] } },
      input,
      [10800000],
    );
  expect(() => check(10800000)).toThrow("list.entries.0.lifetime");
  check(1000);
});
