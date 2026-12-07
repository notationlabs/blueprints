import { test, expect, beforeAll, afterAll } from "vitest";
import {
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
  CloudflarePreconditionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import type { PutBucketCorsInput } from "../../../../blueprints/cloudflare/r2.ts";
import {
  accountId,
  bucketName,
  expectError,
  failure,
  r2,
  removeBucket,
} from "./helpers.js";

const name = bucketName("cors");
const bucket = { account_id: accountId, bucket_name: name };

type Rule = PutBucketCorsInput["rules"][number];

// Sends rules that the types refuse. The client sends `rules` as it is given.
function putRaw(body: object) {
  return r2.putBucketCors({ ...bucket, ...body } as never);
}

const noPolicy = {
  kind: "refused",
  code: "10059",
  status: 404,
  message: "The CORS configuration does not exist.",
};
const notValidated = {
  kind: "invalid input",
  code: "10001",
  status: 400,
  message:
    "The XML you provided was not well formed or did not validate against our published schema.",
};
const missingBucket = {
  kind: "not found",
  code: "10006",
  status: 404,
  message: "The specified bucket does not exist.",
};

const malformed = {
  kind: "invalid input",
  code: "10040",
  status: 400,
  message: "The JSON you provided was not well formed.",
};

const full: Rule = {
  id: "z-full",
  allowed: {
    origins: ["https://b.example.com", "https://a.example.com"],
    methods: ["PUT", "GET"],
    headers: ["x-two", "x-one"],
  },
  exposeHeaders: ["x-three", "etag"],
  maxAgeSeconds: 600,
};
const minimal: Rule = {
  allowed: { origins: ["https://a.example.com"], methods: ["POST"] },
};
const single: Rule = {
  id: "single",
  allowed: { origins: ["*"], methods: ["HEAD"] },
};
const valid: Rule = {
  allowed: { origins: ["https://x.com"], methods: ["GET"] },
};

beforeAll(async () => {
  await r2.createBucket({ account_id: accountId, name });
});
afterAll(() => removeBucket(name));

test("GET on a new bucket returns 10059", async () => {
  expectError(
    await failure(r2.getBucketCors(bucket)),
    CloudflarePreconditionError,
    noPolicy,
  );
});

test("PUT stores rules as sent, in order, and omits unset properties", async () => {
  const put = await r2.putBucketCors({ ...bucket, rules: [full, minimal] });
  expect(put.result).toEqual({});

  // The first GET after the PUT already returns the new rules.
  const get = await r2.getBucketCors(bucket);
  expect(JSON.stringify(get.result)).toBe(
    JSON.stringify({ rules: [full, minimal] }),
  );
  expect(Object.keys(get.result!.rules![1]!)).toEqual(["allowed"]);
  expect(Object.keys(get.result!.rules![1]!.allowed)).toEqual([
    "origins",
    "methods",
  ]);
});

test("PUT replaces the whole set of rules", async () => {
  await r2.putBucketCors({ ...bucket, rules: [full, minimal] });
  await r2.putBucketCors({ ...bucket, rules: [single] });
  expect((await r2.getBucketCors(bucket)).result).toEqual({ rules: [single] });
});

test("PUT with an empty or missing rules list is refused and changes nothing", async () => {
  expectError(
    await failure(r2.putBucketCors({ ...bucket, rules: [] })),
    CloudflareInvalidInputError,
    notValidated,
  );
  expectError(
    await failure(putRaw({})),
    CloudflareInvalidInputError,
    malformed,
  );
  expect((await r2.getBucketCors(bucket)).result).toEqual({ rules: [single] });
});

test("DELETE removes the policy and succeeds again when there is none", async () => {
  const first = await r2.deleteBucketCors(bucket);
  expect(first.success).toBe(true);
  expect(first.result).toEqual({});
  expectError(
    await failure(r2.getBucketCors(bucket)),
    CloudflarePreconditionError,
    noPolicy,
  );

  const again = await r2.deleteBucketCors(bucket);
  expect(again.success).toBe(true);
  expect(again.result).toEqual({});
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
      kind: "invalid input",
      code: "10034",
      status: 400,
      message: 'AllowedOrigin "{origin}" can not have more than one wildcard.',
    },
  ],
  [
    "unknown property",
    { ...valid, foo: 1 },
    {
      kind: "invalid input",
      code: "10029",
      status: 400,
      message:
        "CORS rules contain an unrecognized field. Each rule accepts id, allowed.origins, allowed.methods, allowed.headers, exposeHeaders and maxAgeSeconds.",
    },
  ],
])("PUT refuses a rule with %s", async (_, rule, expected) => {
  expectError(
    await failure(putRaw({ rules: [rule] })),
    CloudflareInvalidInputError,
    expected,
  );
});

test.each<[string, Rule]>([
  [
    "origin with a path",
    { allowed: { origins: ["https://example.com/x"], methods: ["GET"] } },
  ],
  ["maxAgeSeconds 86401", { ...valid, maxAgeSeconds: 86401 }],
  ["maxAgeSeconds -1", { ...valid, maxAgeSeconds: -1 }],
])(
  "PUT accepts a rule with %s and GET returns it unchanged",
  async (_, rule) => {
    await r2.putBucketCors({ ...bucket, rules: [rule] });
    expect((await r2.getBucketCors(bucket)).result).toEqual({ rules: [rule] });
  },
);

test("GET, PUT and DELETE on a missing bucket return 10006", async () => {
  const missing = {
    account_id: accountId,
    bucket_name: bucketName("cors-missing"),
  };
  expectError(
    await failure(r2.getBucketCors(missing)),
    CloudflareNotFoundError,
    missingBucket,
  );
  expectError(
    await failure(r2.putBucketCors({ ...missing, rules: [valid] })),
    CloudflareNotFoundError,
    missingBucket,
  );
  expectError(
    await failure(r2.deleteBucketCors(missing)),
    CloudflareNotFoundError,
    missingBucket,
  );
});
