import { test, expect, beforeAll, afterAll } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  createBucket,
  deleteBucketCors,
  getBucketCors,
  putBucketCors,
  type PutBucketCorsInput,
} from "../../../../blueprints/cloudflare/r2/bucket.ts";
import {
  accountId,
  bucketName,
  failure,
  removeBucket,
  type Failure,
} from "./helpers.js";

const name = bucketName("cors");
const bucket = { account_id: accountId, bucket_name: name };

type Rule = PutBucketCorsInput["rules"][number];

// Sends rules that the types refuse.
function putRaw(body: unknown) {
  return call("PUT /accounts/{account_id}/r2/buckets/{bucket_name}/cors", {
    path: bucket,
    body,
  });
}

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

async function outcome(promise: Promise<unknown>) {
  const { status, body } = await failure(promise);
  return { status, errors: (body as Exclude<Failure["body"], string>).errors };
}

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
  await createBucket({ account_id: accountId, name });
});
afterAll(() => removeBucket(name));

test("GET on a new bucket returns 10059", async () => {
  expect(await outcome(getBucketCors(bucket))).toEqual(noPolicy);
});

test("PUT stores rules as sent, in order, and omits unset properties", async () => {
  const put = await putBucketCors({ ...bucket, rules: [full, minimal] });
  expect(put.result).toEqual({});

  // The first GET after the PUT already returns the new rules.
  const get = await getBucketCors(bucket);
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
  await putBucketCors({ ...bucket, rules: [full, minimal] });
  await putBucketCors({ ...bucket, rules: [single] });
  expect((await getBucketCors(bucket)).result).toEqual({ rules: [single] });
});

test("PUT with an empty or missing rules list is refused and changes nothing", async () => {
  expect(await outcome(putBucketCors({ ...bucket, rules: [] }))).toEqual(
    notValidated,
  );
  expect(await outcome(putRaw({}))).toEqual(malformed);
  expect((await getBucketCors(bucket)).result).toEqual({ rules: [single] });
});

test("DELETE removes the policy and succeeds again when there is none", async () => {
  const first = await deleteBucketCors(bucket);
  expect(first.success).toBe(true);
  expect(first.result).toEqual({});
  expect(await outcome(getBucketCors(bucket))).toEqual(noPolicy);

  const again = await deleteBucketCors(bucket);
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
  expect(await outcome(putRaw({ rules: [rule] }))).toEqual(expected);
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
    await putBucketCors({ ...bucket, rules: [rule] });
    expect((await getBucketCors(bucket)).result).toEqual({ rules: [rule] });
  },
);

test("GET, PUT and DELETE on a missing bucket return 10006", async () => {
  const missing = {
    account_id: accountId,
    bucket_name: bucketName("cors-missing"),
  };
  const expected = {
    status: 404,
    errors: [{ code: 10006, message: "The specified bucket does not exist." }],
  };
  expect(await outcome(getBucketCors(missing))).toEqual(expected);
  expect(await outcome(putBucketCors({ ...missing, rules: [valid] }))).toEqual(
    expected,
  );
  expect(await outcome(deleteBucketCors(missing))).toEqual(expected);
});
