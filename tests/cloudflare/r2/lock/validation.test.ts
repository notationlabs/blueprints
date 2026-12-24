import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { bucketCall, makeBucket, removeBuckets } from "../helpers.ts";
import { refused } from "../rules-helpers.ts";

const age = (maxAgeSeconds: number) => ({ type: "Age", maxAgeSeconds });
const rule = (parts: object = {}) => ({
  id: "r",
  enabled: true,
  prefix: "p/",
  condition: age(100),
  ...parts,
});
const base = { rules: [rule({ id: "base" })] };
const malformed = "The JSON you provided was not well formed.";
const notAdded =
  "Invalid Bucket Lock Rule Configuration: Unable to add bucket lock rule configuration";
const many = (count: number) => ({
  rules: Array.from({ length: count }, (_, i) =>
    rule({ id: `r${i}`, prefix: `${i}/` }),
  ),
});

describe("lock validation", () => {
  let name: string;
  const put = (body: unknown) => bucketCall("PUT", name, "/lock", { body });
  const read = async () =>
    (await bucketCall<{ rules: unknown[] }>("GET", name, "/lock")).result;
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
    name = await makeBucket("lock-valid");
  });
  afterAll(removeBuckets);

  test("a rule needs an ID, enabled and a condition, but no prefix", async () => {
    for (const key of ["id", "enabled", "condition"]) {
      const without = { ...rule(), [key]: undefined };
      await rejects({ rules: [without] }, 400, 10040, malformed);
    }
    const unprefixed = { id: "r", enabled: true, condition: age(100) };
    expect(await stored(unprefixed)).toEqual([unprefixed]);
    expect(await stored(rule({ prefix: "" }))).toEqual([rule({ prefix: "" })]);
  });

  test("a condition needs a known type and its value", async () => {
    for (const condition of [
      { type: "Bogus" },
      { type: "Age" },
      { type: "Date" },
      age(0),
      age(-1),
      age(1.5),
    ]) {
      await rejects({ rules: [rule({ condition })] }, 400, 10040, malformed);
    }
  });

  test("dates are stored as UTC timestamps, past ones included", async () => {
    for (const [sent, returned] of [
      ["2020-01-01T00:00:00Z", "2020-01-01T00:00:00.000Z"],
      ["2030-01-02T13:14:15Z", "2030-01-02T13:14:15.000Z"],
      ["2030-01-02", "2030-01-02T00:00:00.000Z"],
    ]) {
      const dated = (date: string) =>
        rule({ condition: { type: "Date", date } });
      expect(await stored(dated(sent!))).toEqual([dated(returned!)]);
    }
  });

  test("properties that don't belong are dropped", async () => {
    const extra = { type: "Indefinite", maxAgeSeconds: 5 };
    expect(await stored(rule({ condition: extra, bogus: 1 }))).toEqual([
      rule({ condition: { type: "Indefinite" } }),
    ]);
  });

  test("an empty ID and two rules with one prefix are refused", async () => {
    await rejects(
      { rules: [rule({ id: "" })] },
      400,
      10072,
      "Invalid Bucket Lock Rule Configuration: Rule IDs must not be empty.",
    );
    for (const second of [
      {},
      { id: "s" },
      { id: "s", condition: { type: "Indefinite" } },
      { id: "s", enabled: false },
    ]) {
      await rejects({ rules: [rule(), rule(second)] }, 400, 10072, notAdded);
    }
  });

  test("rules with different prefixes can share an ID or overlap", async () => {
    const rules = [
      rule(),
      rule({ prefix: "p/q/" }),
      rule({ prefix: "" }),
      { id: "r", enabled: true, condition: age(100) },
    ];
    await put({ rules });
    expect(await read()).toEqual({ rules });
  });

  test("a bucket holds 1000 rules, and 1001 are refused", async () => {
    // Reads order rules by ID, so send them in that order.
    const sent = {
      rules: many(1000).rules.sort((a, b) => (a.id < b.id ? -1 : 1)),
    };
    await put(sent);
    expect(await read()).toEqual(sent);
    await refused(
      put(many(1001)),
      400,
      10068,
      "The maximum number of bucket lock rules has been exceeded for this bucket.",
    );
    expect(await read()).toEqual(sent);
  });
});
