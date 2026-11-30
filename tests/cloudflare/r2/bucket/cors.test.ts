import { test, expect, beforeAll, afterAll } from "vitest";
import { accountId, api, bucketName, client, deleteBucket } from "./helpers.js";

const name = bucketName("cors");
const cors = `/${name}/cors`;

const noPolicy = {
  status: 404,
  errors: [{ code: 10059, message: "The CORS configuration does not exist." }],
};
const malformed = {
  status: 400,
  errors: [
    { code: 10040, message: "The JSON you provided was not well formed." },
  ],
};

const notValidated = {
  status: 400,
  errors: [
    {
      code: 10001,
      message:
        "The XML you provided was not well formed or did not validate against our published schema.",
    },
  ],
};

function outcome(r: Awaited<ReturnType<typeof api>>) {
  return { status: r.status, errors: r.body.errors };
}

const full = {
  id: "z-full",
  allowed: {
    origins: ["https://b.example.com", "https://a.example.com"],
    methods: ["PUT", "GET"],
    headers: ["x-two", "x-one"],
  },
  exposeHeaders: ["x-three", "etag"],
  maxAgeSeconds: 600,
};
const minimal = {
  allowed: { origins: ["https://a.example.com"], methods: ["POST"] },
};
const single = {
  id: "single",
  allowed: { origins: ["*"], methods: ["HEAD"] },
};
const valid = { allowed: { origins: ["https://x.com"], methods: ["GET"] } };

beforeAll(async () => {
  await client.r2.buckets.create({ account_id: accountId, name });
});
afterAll(() => deleteBucket(name));

test("GET on a new bucket returns 10059", async () => {
  expect(outcome(await api("GET", cors))).toEqual(noPolicy);
});

test("PUT stores rules as sent, in order, and omits unset properties", async () => {
  const put = await api("PUT", cors, { body: { rules: [full, minimal] } });
  expect(put.status).toBe(200);
  expect(put.body.result).toEqual({});

  // The first GET after the PUT already returns the new rules.
  const get = await api("GET", cors);
  expect(get.status).toBe(200);
  expect(JSON.stringify(get.body.result)).toBe(
    JSON.stringify({ rules: [full, minimal] }),
  );
  expect(Object.keys(get.body.result.rules[1])).toEqual(["allowed"]);
  expect(Object.keys(get.body.result.rules[1].allowed)).toEqual([
    "origins",
    "methods",
  ]);
});

test("PUT replaces the whole set of rules", async () => {
  expect(
    (await api("PUT", cors, { body: { rules: [full, minimal] } })).status,
  ).toBe(200);
  expect((await api("PUT", cors, { body: { rules: [single] } })).status).toBe(
    200,
  );
  expect((await api("GET", cors)).body.result).toEqual({ rules: [single] });
});

test("PUT with an empty or missing rules list is refused and changes nothing", async () => {
  expect(outcome(await api("PUT", cors, { body: { rules: [] } }))).toEqual(
    notValidated,
  );
  expect(outcome(await api("PUT", cors, { body: {} }))).toEqual(malformed);
  expect((await api("GET", cors)).body.result).toEqual({ rules: [single] });
});

test("DELETE removes the policy and succeeds again when there is none", async () => {
  const first = await api("DELETE", cors);
  expect(first.status).toBe(200);
  expect(first.body.success).toBe(true);
  expect(first.body.result).toEqual({});
  expect(outcome(await api("GET", cors))).toEqual(noPolicy);

  const again = await api("DELETE", cors);
  expect(again.status).toBe(200);
  expect(again.body.success).toBe(true);
  expect(again.body.result).toEqual({});
});

test.each([
  [
    "method PATCH",
    { allowed: { origins: ["https://x.com"], methods: ["PATCH"] } },
    malformed,
  ],
  [
    "lowercase method",
    { allowed: { origins: ["https://x.com"], methods: ["get"] } },
    malformed,
  ],
  [
    "missing allowed.methods",
    { allowed: { origins: ["https://x.com"] } },
    malformed,
  ],
  ["missing allowed.origins", { allowed: { methods: ["GET"] } }, malformed],
  ["missing allowed", { id: "no-allowed" }, malformed],
  [
    "an empty allowed.origins",
    { allowed: { origins: [], methods: ["GET"] } },
    notValidated,
  ],
  [
    "an empty allowed.methods",
    { allowed: { origins: ["*"], methods: [] } },
    notValidated,
  ],
  [
    "origin with two wildcards",
    { allowed: { origins: ["https://*.*.example.com"], methods: ["GET"] } },
    {
      status: 400,
      errors: [
        {
          code: 10034,
          message:
            'AllowedOrigin "https://*.*.example.com" can not have more than one wildcard.',
        },
      ],
    },
  ],
  [
    "unknown property",
    { ...valid, foo: 1 },
    {
      status: 400,
      errors: [
        {
          code: 10029,
          message:
            "CORS rules contain an unrecognized field. Each rule accepts id, allowed.origins, allowed.methods, allowed.headers, exposeHeaders and maxAgeSeconds.",
        },
      ],
    },
  ],
])("PUT refuses a rule with %s", async (_, rule, expected) => {
  expect(outcome(await api("PUT", cors, { body: { rules: [rule] } }))).toEqual(
    expected,
  );
});

test.each([
  [
    "origin with a path",
    { allowed: { origins: ["https://example.com/x"], methods: ["GET"] } },
  ],
  ["maxAgeSeconds 86401", { ...valid, maxAgeSeconds: 86401 }],
  ["maxAgeSeconds -1", { ...valid, maxAgeSeconds: -1 }],
])(
  "PUT accepts a rule with %s and GET returns it unchanged",
  async (_, rule) => {
    expect((await api("PUT", cors, { body: { rules: [rule] } })).status).toBe(
      200,
    );
    expect((await api("GET", cors)).body.result).toEqual({ rules: [rule] });
  },
);

test("GET, PUT and DELETE on a missing bucket return 10006", async () => {
  const missing = `/${bucketName("cors-missing")}/cors`;
  const expected = {
    status: 404,
    errors: [{ code: 10006, message: "The specified bucket does not exist." }],
  };
  expect(outcome(await api("GET", missing))).toEqual(expected);
  expect(
    outcome(await api("PUT", missing, { body: { rules: [valid] } })),
  ).toEqual(expected);
  expect(outcome(await api("DELETE", missing))).toEqual(expected);
});
