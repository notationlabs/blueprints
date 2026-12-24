import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { bucketCall, makeBucket, removeBuckets } from "../helpers.ts";
import { refused } from "../rules-helpers.ts";

const rule = (top: object = {}, allowed: object = {}) => ({
  allowed: { methods: ["GET"], origins: ["*"], ...allowed },
  ...top,
});
const base = { rules: [rule({ id: "base" })] };
const many = (count: number) => ({
  rules: Array.from({ length: count }, (_, i) => rule({ id: `r${i}` })),
});

describe("CORS validation", () => {
  let name: string;
  const put = (body: unknown) => bucketCall("PUT", name, "/cors", { body });
  const read = async () =>
    (await bucketCall<{ rules: unknown[] }>("GET", name, "/cors")).result;

  beforeAll(async () => {
    name = await makeBucket("cors-valid");
  });
  afterAll(removeBuckets);

  // Sends a body that must be refused and checks that the policy stays.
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

  test("a rule needs allowed, methods and origins", async () => {
    const malformed = "The JSON you provided was not well formed.";
    await rejects({ rules: [{}] }, 400, 10040, malformed);
    await rejects({ rules: [{ allowed: { methods: ["GET"] } }] }, 400, 10040);
    await rejects({ rules: [{ allowed: { origins: ["*"] } }] }, 400, 10040);
    const schema =
      "The XML you provided was not well formed or did not validate against our published schema.";
    await rejects({ rules: [rule({}, { methods: [] })] }, 400, 10001, schema);
    await rejects({ rules: [rule({}, { origins: [] })] }, 400, 10001, schema);
  });

  test("other methods and some origins are refused", async () => {
    await rejects({ rules: [rule({}, { methods: ["PATCH"] })] }, 400, 10040);
    await rejects({ rules: [rule({}, { methods: ["get"] })] }, 400, 10040);
    await rejects(
      { rules: [rule({}, { origins: ["https://*.*.com"] })] },
      400,
      10034,
      'AllowedOrigin "https://*.*.com" can not have more than one wildcard.',
    );
    await rejects(
      { rules: [rule({}, { origins: ["http://localhost:*"] })] },
      400,
      10040,
    );
    await rejects({ rules: [rule({}, { origins: ["nonsense"] })] }, 400, 10040);
  });

  test("origins with a path are stored", async () => {
    const origins = ["https://a.example.com/path", "https://a.example.com/"];
    await put({ rules: [rule({}, { origins })] });
    expect(await read()).toEqual({ rules: [rule({}, { origins })] });
  });

  test("unknown properties are refused in a rule and dropped outside it", async () => {
    const message =
      "CORS rules contain an unrecognized field. Each rule accepts id, allowed.origins, allowed.methods, allowed.headers, exposeHeaders and maxAgeSeconds.";
    await rejects({ rules: [rule({ bogus: 1 })] }, 400, 10029, message);
    await rejects({ rules: [rule({}, { bogus: 1 })] }, 400, 10029, message);
    await put({ rules: [rule()], bogus: 1 });
    expect(await read()).toEqual({ rules: [rule()] });
  });

  test("maxAgeSeconds keeps any integer, and a fraction fails with 500", async () => {
    for (const maxAgeSeconds of [-1, 0, 86_400, 86_401]) {
      await put({ rules: [rule({ maxAgeSeconds })] });
      expect(await read()).toEqual({ rules: [rule({ maxAgeSeconds })] });
    }
    await rejects(
      { rules: [rule({ maxAgeSeconds: 1.5 })] },
      500,
      10001,
      "We encountered an internal error. Please try again.",
    );
  });

  test("empty lists, empty IDs and repeated IDs are stored", async () => {
    const rules = [
      rule({ id: "d", exposeHeaders: [] }, { headers: [] }),
      rule({ id: "d" }),
      rule({ id: "" }),
    ];
    await put({ rules });
    expect(await read()).toEqual({ rules });
  });

  test("a policy holds 100 rules, and 101 are refused", async () => {
    await put(many(100));
    expect((await read()).rules).toEqual(many(100).rules);
    await refused(
      put(many(101)),
      400,
      10034,
      "The number of CORS rules should not exceed allowed limit of 100 rules (received 101).",
    );
    expect((await read()).rules).toEqual(many(100).rules);
  });
});
