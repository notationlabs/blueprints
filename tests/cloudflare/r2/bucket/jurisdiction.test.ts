import { test, expect, afterAll } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  createBucket,
  deleteBucket,
  getBucket,
  getBucketCors,
  listBuckets,
  updateBucket,
  type CreateBucketInput,
} from "../../../../blueprints/cloudflare/r2/bucket.ts";
import {
  accountId,
  bucketName,
  failure,
  removeBucket,
  settle,
  type BucketJurisdiction,
} from "./helpers.js";

const created: { name: string; jurisdiction: BucketJurisdiction }[] = [];

afterAll(async () => {
  for (const b of created) await removeBucket(b.name, b.jurisdiction);
});

const notFound = {
  code: 10006,
  message: "The specified bucket does not exist.",
};

type Extra = Pick<CreateBucketInput, "locationHint">;

async function record(name: string, send: Promise<any>) {
  const res = await settle(send);
  if (res.ok) {
    created.push({ name, jurisdiction: res.body.result.jurisdiction });
  }
  return { name, res };
}

async function create(
  label: string,
  jurisdiction: BucketJurisdiction | undefined,
  extra: Extra = {},
) {
  const name = bucketName(label);
  return record(
    name,
    createBucket({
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
    call("POST /accounts/{account_id}/r2/buckets", {
      path: { account_id: accountId },
      header: { "cf-r2-jurisdiction": jurisdiction },
      body: { name },
    }),
  );
}

const errorsOf = (body: unknown) => (body as { errors: unknown[] }).errors;

test(
  "an eu bucket is only reachable with the eu jurisdiction header",
  { timeout: 120_000 },
  async () => {
    const { name, res } = await create("jur-eu", "eu");
    expect(res.ok).toBe(true);
    expect(res.body.result).toMatchObject({
      name,
      jurisdiction: "eu",
      location: expect.toBeOneOf(["EEUR", "WEUR"]),
    });

    const onName = { account_id: accountId, bucket_name: name };
    const eu = { ...onName, "cf-r2-jurisdiction": "eu" } as const;
    const got = await getBucket(eu);
    expect(got.result).toMatchObject({
      jurisdiction: "eu",
      location: expect.toBeOneOf(["EEUR", "WEUR"]),
    });

    const misses = [
      await failure(getBucket(onName)),
      await failure(getBucket({ ...onName, "cf-r2-jurisdiction": "default" })),
      await failure(
        updateBucket({
          ...onName,
          "cf-r2-storage-class": "InfrequentAccess",
        }),
      ),
      await failure(deleteBucket(onName)),
      await failure(getBucketCors(onName)),
    ];
    for (const miss of misses) {
      expect(miss.status).toBe(404);
      expect(errorsOf(miss.body)).toEqual([notFound]);
    }

    const listDefault = await listBuckets({
      account_id: accountId,
      name_contains: name,
    });
    expect(listDefault.result.buckets).toEqual([]);

    const listEu = await listBuckets({
      account_id: accountId,
      name_contains: name,
      "cf-r2-jurisdiction": "eu",
    });
    expect(listEu.result.buckets.map((b) => b.name)).toEqual([name]);

    // The refused PATCH and DELETE left the bucket as it was.
    const after = await getBucket(eu);
    expect(after.result.storage_class).toBe("Standard");
  },
);

test("create accepts us and refuses fedramp on a non-Enterprise account", async () => {
  const us = await create("jur-us", "us");
  expect(us.res.ok).toBe(true);
  // The location of a us bucket was ENAM on some runs and WNAM on others.
  expect(us.res.body.result).toMatchObject({
    jurisdiction: "us",
    location: expect.toBeOneOf(["ENAM", "WNAM"]),
  });

  const fedramp = await create("jur-fr", "fedramp");
  expect(fedramp.res).toMatchObject({ ok: false, status: 403 });
  expect(errorsOf(fedramp.res.body)).toEqual([
    { code: 10003, message: "Access Denied" },
  ]);

  // fedramp-high is in the OpenAPI enum but is refused as an unknown value,
  // with a plain-text body rather than the JSON error envelope.
  const high = await createWithHeader("jur-frh", "fedramp-high");
  expect(high.res).toEqual({
    ok: false,
    status: 400,
    body: "BadRequest: invalid jurisdiction",
  });
});

test("create refuses unknown jurisdictions and treats an empty one as default", async () => {
  for (const value of ["EU", "xx"]) {
    const { res } = await createWithHeader("jur-bad", value);
    expect(res).toEqual({
      ok: false,
      status: 400,
      body: "BadRequest: invalid jurisdiction",
    });
  }

  const empty = await createWithHeader("jur-empty", "");
  expect(empty.res.ok).toBe(true);
  expect(empty.res.body.result.jurisdiction).toBe("default");
});

test("an eu bucket ignores a location hint outside the eu", async () => {
  const { name, res } = await create("jur-euw", "eu", { locationHint: "WNAM" });
  expect(res.ok).toBe(true);
  expect(res.body.result).toMatchObject({
    jurisdiction: "eu",
    location: expect.toBeOneOf(["EEUR", "WEUR"]),
  });
  const got = await getBucket({
    account_id: accountId,
    bucket_name: name,
    "cf-r2-jurisdiction": "eu",
  });
  expect(got.result).toMatchObject({
    jurisdiction: "eu",
    location: expect.toBeOneOf(["EEUR", "WEUR"]),
  });
});
