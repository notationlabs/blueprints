import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { bucketCall, makeBucket, removeBuckets } from "../helpers.ts";
import { refused } from "../rules-helpers.ts";

const age = (maxAge: number) => ({ type: "Age", maxAge });
const date = (value: string) => ({ type: "Date", date: value });
const remove = (maxAge = 86_400) => ({
  deleteObjectsTransition: { condition: age(maxAge) },
});
const rule = (parts: object = remove()) => ({
  id: "r",
  enabled: true,
  conditions: { prefix: "p/" },
  ...parts,
});
const base = { rules: [rule({ id: "base", ...remove() })] };
const malformed = "The JSON you provided was not well formed.";
const many = (count: number) => ({
  rules: Array.from({ length: count }, (_, i) => ({
    ...rule(),
    id: `r${i}`,
    conditions: { prefix: `${i}/` },
  })),
});

describe("lifecycle validation", () => {
  let name: string;
  const put = (body: unknown) =>
    bucketCall("PUT", name, "/lifecycle", { body });
  const read = async () =>
    (await bucketCall<{ rules: unknown[] }>("GET", name, "/lifecycle")).result;
  // Sends a rule and returns the rules that the next read gives.
  const stored = async (sent: object) => {
    await put({ rules: [sent] });
    return (await read()).rules;
  };
  // Sends a body that must be refused and checks that the rules stay.
  async function rejects(
    body: unknown,
    status: number,
    code: number,
    message?: string,
  ) {
    await put(base);
    await refused(put(body), status, code, message);
    expect(await read()).toEqual(base);
  }

  beforeAll(async () => {
    name = await makeBucket("lc-valid");
  });
  afterAll(removeBuckets);

  test("a rule needs an ID, enabled and conditions, but no prefix", async () => {
    for (const key of ["id", "enabled", "conditions"]) {
      const without = { ...rule(), [key]: undefined };
      await rejects({ rules: [without] }, 400, 10040, malformed);
    }
    const unprefixed = rule({ conditions: {}, ...remove() });
    expect(await stored(unprefixed)).toEqual([unprefixed]);
  });

  test("a rule needs a transition, and a transition needs its parts", async () => {
    await rejects(
      { rules: [rule({})] },
      400,
      10061,
      "Invalid Lifecycle Configuration: Each rule must have a transition specified.",
    );
    const storageClass = "InfrequentAccess";
    for (const parts of [
      { deleteObjectsTransition: {} },
      { deleteObjectsTransition: { condition: { type: "Age" } } },
      { abortMultipartUploadsTransition: {} },
      { storageClassTransitions: [{ storageClass }] },
      { storageClassTransitions: [{ condition: age(5) }] },
    ]) {
      await rejects({ rules: [rule(parts)] }, 400, 10040, malformed);
    }
    const empty = rule({ storageClassTransitions: [] });
    expect(await stored(empty)).toEqual([empty]);
  });

  test("ages of zero, fractions and negative numbers are accepted", async () => {
    for (const maxAge of [-1, 0, 1, 1.5]) {
      for (const parts of [
        remove(maxAge),
        { abortMultipartUploadsTransition: { condition: age(maxAge) } },
        {
          storageClassTransitions: [
            { condition: age(maxAge), storageClass: "InfrequentAccess" },
          ],
        },
      ]) {
        expect(await stored(rule(parts))).toEqual([rule(parts)]);
      }
    }
  });

  test("an age condition needs maxAge, and a date condition needs date", async () => {
    const storageClass = "InfrequentAccess";
    for (const condition of [{ type: "Age" }, { type: "Date" }]) {
      for (const parts of [
        { deleteObjectsTransition: { condition } },
        { storageClassTransitions: [{ condition, storageClass }] },
      ]) {
        await rejects({ rules: [rule(parts)] }, 400, 10040, malformed);
      }
    }
    const abort = { condition: { type: "Age" } };
    await rejects(
      { rules: [rule({ abortMultipartUploadsTransition: abort })] },
      400,
      10040,
      malformed,
    );
  });

  test("delete and transition dates are stored as UTC timestamps", async () => {
    for (const [sent, returned] of [
      ["2020-01-01T00:00:00Z", "2020-01-01T00:00:00.000Z"],
      ["2030-01-02T13:14:15Z", "2030-01-02T13:14:15.000Z"],
      ["2030-01-02", "2030-01-02T00:00:00.000Z"],
    ] as const) {
      const parts = (value: string) =>
        rule({
          deleteObjectsTransition: { condition: date(value) },
          storageClassTransitions: [
            { condition: date(value), storageClass: "InfrequentAccess" },
          ],
        });
      expect(await stored(parts(sent))).toEqual([parts(returned)]);
    }
    const abort = {
      abortMultipartUploadsTransition: {
        condition: date("2030-01-01T00:00:00Z"),
      },
    };
    await rejects({ rules: [rule(abort)] }, 400, 10040, malformed);
  });

  test("only one transition to InfrequentAccess is accepted", async () => {
    const to = (storageClass: string, maxAge = 86_400) => ({
      condition: age(maxAge),
      storageClass,
    });
    await rejects(
      { rules: [rule({ storageClassTransitions: [to("Standard")] })] },
      400,
      10040,
    );
    const two = [to("InfrequentAccess"), to("InfrequentAccess", 172_800)];
    await rejects(
      { rules: [rule({ storageClassTransitions: two })] },
      400,
      10040,
    );
    const late = rule({
      ...remove(86_400),
      storageClassTransitions: [to("InfrequentAccess", 172_800)],
    });
    expect(await stored(late)).toEqual([late]);
  });

  test("unknown rule properties are dropped", async () => {
    expect(await stored(rule({ ...remove(), bogus: 1 }))).toEqual([rule()]);
  });

  test("IDs are unique and not empty, and prefixes can overlap", async () => {
    await rejects(
      { rules: [rule(), rule()] },
      400,
      10061,
      "Invalid Lifecycle Configuration: Rule IDs must be unique.",
    );
    await rejects(
      { rules: [{ ...rule(), id: "" }] },
      500,
      10001,
      "We encountered an internal error. Please try again.",
    );
    const rules = [
      { ...rule(), id: "1", conditions: { prefix: "a" } },
      { ...rule(), id: "2", conditions: { prefix: "a/b" } },
      { ...rule(), id: "3", conditions: { prefix: "a/b" } },
    ];
    await put({ rules });
    expect(await read()).toEqual({ rules });
  });

  test("a bucket holds 1000 rules, and 1001 are refused", async () => {
    await put(many(1000));
    expect(await read()).toEqual(many(1000));
    await refused(
      put(many(1001)),
      400,
      10061,
      "Invalid Lifecycle Configuration: Cannot have more than 1000 rules.",
    );
    expect(await read()).toEqual(many(1000));
  });
});
