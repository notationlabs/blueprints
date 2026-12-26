import { afterAll, describe, expect, test } from "vitest";
import {
  bucketCall,
  bucketName,
  inJurisdiction,
  makeBucket,
  removeBuckets,
} from "../helpers.ts";
import { refused } from "../rules-helpers.ts";

const defaults = {
  rules: [
    {
      id: "Default Multipart Abort Rule",
      enabled: true,
      conditions: {},
      abortMultipartUploadsTransition: {
        condition: { type: "Age", maxAge: 604_800 },
      },
    },
  ],
};
const rule = (id: string) => ({
  id,
  enabled: true,
  conditions: { prefix: `${id}/` },
  deleteObjectsTransition: { condition: { type: "Age", maxAge: 86_400 } },
});
const read = async (name: string, header = {}) =>
  (await bucketCall("GET", name, "/lifecycle", { header })).result;
const put = (name: string, body: unknown, header = {}) =>
  bucketCall("PUT", name, "/lifecycle", { body, header });

describe("lifecycle rules", () => {
  afterAll(removeBuckets);

  test("a new bucket has one rule that aborts uploads after seven days", async () => {
    const name = await makeBucket("lc-default");
    expect(await read(name)).toEqual(defaults);
  });

  test("PUT replaces every rule, the default included", async () => {
    const name = await makeBucket("lc-replace");
    expect((await put(name, { rules: [rule("a"), rule("b")] })).result).toEqual(
      {},
    );
    expect(await read(name)).toEqual({ rules: [rule("a"), rule("b")] });
    await put(name, { rules: [rule("c")] });
    expect(await read(name)).toEqual({ rules: [rule("c")] });
    // A transition that a later PUT leaves out of a rule is removed.
    const both = {
      ...rule("c"),
      storageClassTransitions: [
        {
          condition: { type: "Age", maxAge: 3600 },
          storageClass: "InfrequentAccess",
        },
      ],
    };
    await put(name, { rules: [both] });
    expect(await read(name)).toEqual({ rules: [both] });
    await put(name, { rules: [rule("c")] });
    expect(await read(name)).toEqual({ rules: [rule("c")] });
  });

  test("the default rule stays when the request includes it", async () => {
    const name = await makeBucket("lc-keep");
    const rules = [...defaults.rules, rule("a")];
    await put(name, { rules });
    expect(await read(name)).toEqual({ rules });
  });

  test("an empty rule list removes every rule, and an empty body is refused", async () => {
    const name = await makeBucket("lc-clear");
    await put(name, { rules: [] });
    expect(await read(name)).toEqual({ rules: [] });
    await put(name, { rules: [rule("a")] });
    await refused(
      put(name, {}),
      400,
      10040,
      "The JSON you provided was not well formed.",
    );
    expect(await read(name)).toEqual({ rules: [rule("a")] });
    await put(name, { rules: [] });
    expect(await read(name)).toEqual({ rules: [] });
  });

  test("the calls refuse a bucket that doesn't exist", async () => {
    const name = bucketName("lc-none");
    await refused(
      read(name),
      404,
      10006,
      "The specified bucket does not exist.",
    );
    await refused(put(name, { rules: [] }), 404, 10006);
  });

  test("the jurisdiction header addresses the bucket", async () => {
    const eu = inJurisdiction("eu");
    const name = await makeBucket("lc-eu", "eu");
    expect(await read(name, eu)).toEqual(defaults);
    await put(name, { rules: [rule("a")] }, eu);
    expect(await read(name, eu)).toEqual({ rules: [rule("a")] });
    await refused(read(name), 404, 10006);
    await refused(put(name, { rules: [] }), 404, 10006);
  });
});
