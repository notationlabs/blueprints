import { afterAll, describe, expect, test } from "vitest";
import {
  bucketCall,
  bucketName,
  inJurisdiction,
  makeBucket,
  removeBuckets,
} from "../helpers.ts";
import { refused } from "../rules-helpers.ts";

const read = async (name: string, header = {}) =>
  (await bucketCall("GET", name, "/local-uploads", { header })).result;
const put = (name: string, body: unknown, header = {}) =>
  bucketCall("PUT", name, "/local-uploads", { body, header });

describe("local uploads", () => {
  afterAll(removeBuckets);

  test("PUT turns local uploads on and off, from off", async () => {
    const name = await makeBucket("lu-toggle");
    expect(await read(name)).toEqual({ enabled: false });
    for (const enabled of [true, true, false]) {
      expect((await put(name, { enabled })).result).toEqual({});
      expect(await read(name)).toEqual({ enabled });
    }
  });

  test("PUT without a boolean enabled is refused and changes nothing", async () => {
    const name = await makeBucket("lu-invalid");
    await put(name, { enabled: true });
    const message = "The JSON you provided was not well formed.";
    await refused(put(name, {}), 400, 10040, message);
    await refused(put(name, { enabled: "false" }), 400, 10040, message);
    expect(await read(name)).toEqual({ enabled: true });
  });

  test("the calls refuse a bucket that doesn't exist", async () => {
    const name = bucketName("lu-none");
    await refused(
      read(name),
      404,
      10006,
      "The specified bucket does not exist.",
    );
    await refused(put(name, { enabled: false }), 404, 10006);
  });

  test("an EU bucket refuses to turn local uploads on", async () => {
    const eu = inJurisdiction("eu");
    const name = await makeBucket("lu-eu", "eu");
    // Without the header the calls look in the default jurisdiction.
    await refused(read(name), 404, 10006);
    await refused(put(name, { enabled: true }), 404, 10006);
    expect(await read(name, eu)).toEqual({ enabled: false });
    await refused(
      put(name, { enabled: true }, eu),
      403,
      10080,
      "Local uploads is not available for this jurisdiction.",
    );
    expect(await read(name, eu)).toEqual({ enabled: false });
    await refused(
      put(name, { enabled: false }, eu),
      403,
      10080,
      "Local uploads is not available for this jurisdiction.",
    );
  });
});
