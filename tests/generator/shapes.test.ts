import { expect, test } from "vitest";
import {
  fields,
  flag,
  isShape,
  label,
  list,
  number,
  oneOf,
  time,
  UNRECORDED,
} from "../shapes.ts";

const SECRET = "cfut_secret";

test("no shape keeps a text that the provider wrote", () => {
  const shapes = [
    flag(),
    number(),
    time(),
    oneOf("a", "b"),
    label({ any: /[^]*/ }),
    list(label({ any: /[^]*/ })),
    fields({ a: oneOf("a"), b: list(time()) }),
  ];
  const values = [
    SECRET,
    [SECRET],
    { [SECRET]: 1, a: SECRET, b: [SECRET] },
    { a: { [SECRET]: SECRET }, b: SECRET },
    `2026-12-18T00:00:00Z ${SECRET}`,
    null,
    undefined,
    NaN,
  ];
  for (const shape of shapes) {
    expect(isShape(shape)).toBe(true);
    for (const value of values) {
      const recorded = JSON.parse(JSON.stringify(shape.record(value)));
      expect(JSON.stringify(recorded)).not.toContain(SECRET);
      expect(shape.accepts(recorded)).toBe(true);
    }
  }
  expect(isShape({ ...number() })).toBe(false);
});

test("shapes keep what fits, and refuse saved values that they didn't make", () => {
  const shape = fields({
    at: time(),
    n: number(),
    ok: flag(),
    kinds: list(label({ tick: /^tick \d+$/ })),
  });
  const recorded = shape.record({
    at: "2026-12-18T01:00:00.123456+01:00",
    n: 0,
    ok: false,
    kinds: ["tick 1", "other"],
    extra: SECRET,
  });
  expect(recorded).toEqual({
    at: "2026-12-18T00:00:00.123Z",
    n: 0,
    ok: false,
    kinds: ["tick", UNRECORDED],
  });
  expect(shape.accepts(recorded)).toBe(true);
  expect(shape.accepts({ ...recorded, extra: 1 })).toBe(false);
  expect(shape.accepts({ ...recorded, kinds: ["tick 1"] })).toBe(false);
  expect(shape.accepts({ ...recorded, at: SECRET })).toBe(false);
});
