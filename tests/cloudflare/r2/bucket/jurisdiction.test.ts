import { test, expect, afterAll } from "vitest";
import {
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
  CloudflarePermissionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import type { CreateBucketInput } from "../../../../blueprints/cloudflare/r2.ts";
import type { BucketJurisdiction } from "../../../../blueprints/cloudflare/r2/bucket.ts";
import {
  accountId,
  bucketName,
  expectError,
  failure,
  r2,
  removeBucket,
  settle,
} from "./helpers.js";

const created: { name: string; jurisdiction: BucketJurisdiction }[] = [];

afterAll(async () => {
  for (const b of created) await removeBucket(b.name, b.jurisdiction);
});

const notFound = {
  kind: "not found",
  code: "10006",
  status: 404,
  message: "The specified bucket does not exist.",
};

const invalidJurisdiction = {
  kind: "invalid input",
  status: 400,
  message: "BadRequest: invalid jurisdiction",
};

type Extra = Pick<CreateBucketInput, "locationHint">;

async function record(name: string, send: Promise<any>) {
  const res = await settle(send);
  if (res.ok) {
    created.push({ name, jurisdiction: res.body.jurisdiction });
  }
  return { name, res };
}

// The body of a call that succeeded. Throws the error of one that failed.
function bodyOf(res: Awaited<ReturnType<typeof settle<any>>>) {
  if (!res.ok) throw res.error;
  return res.body;
}

async function create(
  label: string,
  jurisdiction: BucketJurisdiction | undefined,
  extra: Extra = {},
) {
  const name = bucketName(label);
  return record(
    name,
    r2.createBucket({
      account_id: accountId,
      name,
      "cf-r2-jurisdiction": jurisdiction,
      ...extra,
    }),
  );
}

// Sends a jurisdiction header that the types refuse.
async function createWithHeader(label: string, jurisdiction: string) {
  const name = bucketName(label);
  return record(
    name,
    r2.createBucket({
      account_id: accountId,
      name,
      "cf-r2-jurisdiction": jurisdiction as BucketJurisdiction,
    }),
  );
}

test(
  "an eu bucket is only reachable with the eu jurisdiction header",
  { timeout: 120_000 },
  async () => {
    const { name, res } = await create("jur-eu", "eu");
    expect(res.ok).toBe(true);
    expect(bodyOf(res)).toMatchObject({
      name,
      jurisdiction: "eu",
      location: expect.toBeOneOf(["EEUR", "WEUR"]),
    });

    const onName = { account_id: accountId, bucket_name: name };
    const eu = { ...onName, "cf-r2-jurisdiction": "eu" } as const;
    const got = await r2.getBucket(eu);
    expect(got).toMatchObject({
      jurisdiction: "eu",
      location: expect.toBeOneOf(["EEUR", "WEUR"]),
    });

    const misses = [
      await failure(r2.getBucket(onName)),
      await failure(
        r2.getBucket({ ...onName, "cf-r2-jurisdiction": "default" }),
      ),
      await failure(
        r2.updateBucket({
          ...onName,
          "cf-r2-storage-class": "InfrequentAccess",
        }),
      ),
      await failure(r2.deleteBucket(onName)),
      await failure(r2.getBucketCors(onName)),
    ];
    for (const miss of misses) {
      expectError(miss, CloudflareNotFoundError, notFound);
    }

    const listDefault = await r2.listBuckets({
      account_id: accountId,
      name_contains: name,
    });
    expect(listDefault.result.buckets).toEqual([]);

    const listEu = await r2.listBuckets({
      account_id: accountId,
      name_contains: name,
      "cf-r2-jurisdiction": "eu",
    });
    expect(listEu.result.buckets.map((b) => b.name)).toEqual([name]);

    // The refused PATCH and DELETE left the bucket as it was.
    const after = await r2.getBucket(eu);
    expect(after.storage_class).toBe("Standard");
  },
);

test("create accepts us, and refuses fedramp and fedramp-high, on an account without FedRAMP access", async () => {
  const us = await create("jur-us", "us");
  expect(us.res.ok).toBe(true);
  // The location of a us bucket was ENAM on some runs and WNAM on others.
  expect(bodyOf(us.res)).toMatchObject({
    jurisdiction: "us",
    location: expect.toBeOneOf(["ENAM", "WNAM"]),
  });

  const fedramp = await create("jur-fr", "fedramp");
  expect(fedramp.res.ok).toBe(false);
  expectError(!fedramp.res.ok && fedramp.res.error, CloudflarePermissionError, {
    kind: "permission",
    code: "10003",
    status: 403,
    message: "Access Denied",
  });

  // Uncited test – requires an account with fedramp access.
  // Although the test account, which has no FedRAMP access, gets the same error for
  // fedramp-high as for an unknown value (a plain-text body rather than
  // the JSON error envelope), we can not assume that fedramp-high
  // is generally unavailable.
  const high = await create("jur-frh", "fedramp-high");
  expect(high.res.ok).toBe(false);
  const highError = !high.res.ok && high.res.error;
  expectError(highError, CloudflareInvalidInputError, invalidJurisdiction);
  expect(highError && highError.body).toBe("BadRequest: invalid jurisdiction");
});

test("create refuses unknown jurisdictions and treats an empty one as default", async () => {
  for (const value of ["EU", "xx"]) {
    const { res } = await createWithHeader("jur-bad", value);
    expect(res.ok).toBe(false);
    const error = !res.ok && res.error;
    expectError(error, CloudflareInvalidInputError, invalidJurisdiction);
    expect(error && error.body).toBe("BadRequest: invalid jurisdiction");
  }

  const empty = await createWithHeader("jur-empty", "");
  expect(empty.res.ok).toBe(true);
  expect(bodyOf(empty.res).jurisdiction).toBe("default");
});

test("an eu bucket ignores a location hint outside the eu", async () => {
  const { name, res } = await create("jur-euw", "eu", { locationHint: "WNAM" });
  expect(res.ok).toBe(true);
  expect(bodyOf(res)).toMatchObject({
    jurisdiction: "eu",
    location: expect.toBeOneOf(["EEUR", "WEUR"]),
  });
  const got = await r2.getBucket({
    account_id: accountId,
    bucket_name: name,
    "cf-r2-jurisdiction": "eu",
  });
  expect(got).toMatchObject({
    jurisdiction: "eu",
    location: expect.toBeOneOf(["EEUR", "WEUR"]),
  });
});
