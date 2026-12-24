import { afterAll, describe, expect, test } from "vitest";
import {
  bucketCall,
  bucketName,
  inJurisdiction,
  makeBucket,
  removeBuckets,
} from "../helpers.ts";
import { refused } from "../rules-helpers.ts";

const one = {
  id: "one",
  enabled: true,
  condition: { type: "Indefinite" },
};
const two = {
  id: "two",
  enabled: false,
  prefix: "p/",
  condition: { type: "Age", maxAgeSeconds: 100 },
};
const none = { rules: [] };
const read = async (name: string, header = {}) =>
  (await bucketCall("GET", name, "/lock", { header })).result;
const put = (name: string, body: unknown, header = {}) =>
  bucketCall("PUT", name, "/lock", { body, header });
const remove = (name: string, header = {}) =>
  bucketCall("DELETE", name, "/lock", { header });

describe("lock rules", () => {
  afterAll(removeBuckets);

  test("a new bucket reads an empty list, and DELETE succeeds", async () => {
    const name = await makeBucket("lock-new");
    expect(await read(name)).toEqual(none);
    expect((await remove(name)).result).toEqual({});
  });

  test("PUT replaces every rule and answers with their IDs", async () => {
    const name = await makeBucket("lock-replace");
    expect((await put(name, { rules: [one, two] })).result).toEqual({
      rules: [
        { id: "one", enabled: true },
        { id: "two", enabled: false },
      ],
    });
    expect(await read(name)).toEqual({ rules: [one, two] });
    await put(name, { rules: [two] });
    expect(await read(name)).toEqual({ rules: [two] });
    // A prefix that a later PUT leaves out of a rule is removed.
    const unprefixed = { ...two, prefix: undefined };
    await put(name, { rules: [unprefixed] });
    expect(await read(name)).toStrictEqual({
      rules: [{ id: "two", enabled: false, condition: two.condition }],
    });
  });

  test("reads order rules by ID, and keep the sent order for one ID", async () => {
    const name = await makeBucket("lock-order");
    const rule = (id: string, prefix: string) => ({ ...two, id, prefix });
    const rules = [
      rule("b", "1/"),
      rule("a2", "2/"),
      rule("a10", "3/"),
      rule("B", "4/"),
      rule("a10", "0/"),
    ];
    await put(name, { rules });
    expect(await read(name)).toEqual({
      rules: [rules[3], rules[2], rules[4], rules[1], rules[0]],
    });
  });

  test("an empty list and DELETE remove every rule, and an empty body is refused", async () => {
    const name = await makeBucket("lock-clear");
    await put(name, { rules: [one] });
    await refused(
      put(name, {}),
      400,
      10040,
      "The JSON you provided was not well formed.",
    );
    expect(await read(name)).toEqual({ rules: [one] });
    expect((await put(name, none)).result).toEqual(none);
    expect(await read(name)).toEqual(none);
    await put(name, { rules: [one] });
    await remove(name);
    expect(await read(name)).toEqual(none);
    expect((await remove(name)).result).toEqual({});
  });

  test("the calls refuse a bucket that doesn't exist", async () => {
    const name = bucketName("lock-none");
    await refused(
      read(name),
      404,
      10006,
      "The specified bucket does not exist.",
    );
    await refused(put(name, none), 404, 10006);
    await refused(remove(name), 404, 10006);
  });

  test("the jurisdiction header addresses the bucket", async () => {
    const eu = inJurisdiction("eu");
    const name = await makeBucket("lock-eu", "eu");
    await put(name, { rules: [two] }, eu);
    expect(await read(name, eu)).toEqual({ rules: [two] });
    await refused(read(name), 404, 10006);
    await refused(put(name, none), 404, 10006);
    await refused(remove(name), 404, 10006);
    await remove(name, eu);
    expect(await read(name, eu)).toEqual(none);
  });
});
