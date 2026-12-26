import { afterAll, describe, expect, test } from "vitest";
import {
  bucketCall,
  bucketName,
  inJurisdiction,
  makeBucket,
  removeBuckets,
} from "../helpers.ts";
import { refused } from "../rules-helpers.ts";

const full = {
  id: "full",
  allowed: {
    methods: ["GET", "PUT", "POST", "DELETE", "HEAD"],
    origins: ["https://a.example.com", "https://*.example.org"],
    headers: ["x-a", "content-type"],
  },
  exposeHeaders: ["ETag"],
  maxAgeSeconds: 100,
};
const bare = { allowed: { methods: ["HEAD"], origins: ["*"] } };
const missingPolicy = "The CORS configuration does not exist.";

const read = async (name: string, header = {}) =>
  (await bucketCall<{ rules: unknown[] }>("GET", name, "/cors", { header }))
    .result;
const put = (name: string, body: unknown, header = {}) =>
  bucketCall("PUT", name, "/cors", { body, header });
const remove = (name: string, header = {}) =>
  bucketCall("DELETE", name, "/cors", { header });

describe("CORS policy", () => {
  afterAll(removeBuckets);

  test("a new bucket has no policy to read, and DELETE succeeds", async () => {
    const name = await makeBucket("cors-new");
    await refused(read(name), 404, 10059, missingPolicy);
    expect((await remove(name)).result).toEqual({});
  });

  test("PUT replaces every rule and adds no defaults", async () => {
    const name = await makeBucket("cors-replace");
    expect((await put(name, { rules: [full, bare] })).result).toEqual({});
    expect(await read(name)).toEqual({ rules: [full, bare] });
    await put(name, { rules: [bare] });
    expect(await read(name)).toEqual({ rules: [bare] });
  });

  test("DELETE removes the policy, and repeats", async () => {
    const name = await makeBucket("cors-delete");
    await put(name, { rules: [full] });
    await remove(name);
    await refused(read(name), 404, 10059, missingPolicy);
    expect((await remove(name)).result).toEqual({});
  });

  test("an empty rule list or an empty body is refused and keeps the policy", async () => {
    const name = await makeBucket("cors-empty");
    await put(name, { rules: [full] });
    await refused(
      put(name, { rules: [] }),
      400,
      10001,
      "The XML you provided was not well formed or did not validate against our published schema.",
    );
    await refused(
      put(name, {}),
      400,
      10040,
      "The JSON you provided was not well formed.",
    );
    expect(await read(name)).toEqual({ rules: [full] });
  });

  test("the calls refuse a bucket that doesn't exist", async () => {
    const name = bucketName("cors-none");
    await refused(
      read(name),
      404,
      10006,
      "The specified bucket does not exist.",
    );
    await refused(put(name, { rules: [bare] }), 404, 10006);
    await refused(remove(name), 404, 10006);
  });

  test("the jurisdiction header addresses the bucket", async () => {
    const eu = inJurisdiction("eu");
    const name = await makeBucket("cors-eu", "eu");
    await put(name, { rules: [full] }, eu);
    expect(await read(name, eu)).toEqual({ rules: [full] });
    await refused(read(name), 404, 10006);
    await refused(put(name, { rules: [bare] }), 404, 10006);
    await refused(remove(name), 404, 10006);
    await makeBucket("cors-unused");
    await remove(name, eu);
    await refused(read(name, eu), 404, 10059);
  });
});
