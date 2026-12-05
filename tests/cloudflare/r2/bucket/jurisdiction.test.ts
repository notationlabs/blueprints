import { test, expect, afterAll } from "vitest";
import { matchError } from "@notation/blueprints-core";
import type { R2 } from "../../../../blueprints/cloudflare/r2.ts";
import type { BucketJurisdiction } from "../../../../blueprints/cloudflare/r2/bucket.ts";
import {
  accountId,
  bucketName,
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

type Extra = Pick<Parameters<R2["createBucket"]>[0], "locationHint">;

async function record(name: string, send: Promise<any>) {
  const res = await settle(send);
  if (res.ok) {
    created.push({ name, jurisdiction: res.body.result.jurisdiction });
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
    expect(bodyOf(res).result).toMatchObject({
      name,
      jurisdiction: "eu",
      location: expect.toBeOneOf(["EEUR", "WEUR"]),
    });

    const onName = { account_id: accountId, bucket_name: name };
    const eu = { ...onName, "cf-r2-jurisdiction": "eu" } as const;
    const got = await r2.getBucket(eu);
    expect(got.result).toMatchObject({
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
      expect(
        matchError(miss, [
          r2.getBucket,
          r2.updateBucket,
          r2.deleteBucket,
          r2.getBucketCors,
        ]),
      ).toEqual(notFound);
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
    expect(after.result.storage_class).toBe("Standard");
  },
);

test("create accepts us and refuses fedramp on a non-Enterprise account", async () => {
  const us = await create("jur-us", "us");
  expect(us.res.ok).toBe(true);
  // The location of a us bucket was ENAM on some runs and WNAM on others.
  expect(bodyOf(us.res).result).toMatchObject({
    jurisdiction: "us",
    location: expect.toBeOneOf(["ENAM", "WNAM"]),
  });

  const fedramp = await create("jur-fr", "fedramp");
  expect(fedramp.res.ok).toBe(false);
  expect(
    matchError(!fedramp.res.ok && fedramp.res.error, r2.createBucket),
  ).toEqual({
    kind: "permission",
    code: "10003",
    status: 403,
    message: "Access Denied",
  });

  // fedramp-high is in the OpenAPI enum but is refused as an unknown value,
  // with a plain-text body rather than the JSON error envelope.
  const high = await createWithHeader("jur-frh", "fedramp-high");
  expect(high.res.ok).toBe(false);
  const highError = !high.res.ok && high.res.error;
  expect(matchError(highError, r2.createBucket)).toEqual(invalidJurisdiction);
  expect(highError && highError.body).toBe("BadRequest: invalid jurisdiction");
});

test("create refuses unknown jurisdictions and treats an empty one as default", async () => {
  for (const value of ["EU", "xx"]) {
    const { res } = await createWithHeader("jur-bad", value);
    expect(res.ok).toBe(false);
    const error = !res.ok && res.error;
    expect(matchError(error, r2.createBucket)).toEqual(invalidJurisdiction);
    expect(error && error.body).toBe("BadRequest: invalid jurisdiction");
  }

  const empty = await createWithHeader("jur-empty", "");
  expect(empty.res.ok).toBe(true);
  expect(bodyOf(empty.res).result.jurisdiction).toBe("default");
});

test("an eu bucket ignores a location hint outside the eu", async () => {
  const { name, res } = await create("jur-euw", "eu", { locationHint: "WNAM" });
  expect(res.ok).toBe(true);
  expect(bodyOf(res).result).toMatchObject({
    jurisdiction: "eu",
    location: expect.toBeOneOf(["EEUR", "WEUR"]),
  });
  const got = await r2.getBucket({
    account_id: accountId,
    bucket_name: name,
    "cf-r2-jurisdiction": "eu",
  });
  expect(got.result).toMatchObject({
    jurisdiction: "eu",
    location: expect.toBeOneOf(["EEUR", "WEUR"]),
  });
});
