import { afterAll, expect, test } from "vitest";
import {
  createBucket,
  getBucketLifecycle,
  putBucketLifecycle,
  type PutBucketLifecycleInput,
} from "../../../../blueprints/cloudflare/r2/bucket.ts";
import {
  accountId,
  bucketName,
  failure,
  removeBucket,
  type BucketJurisdiction,
} from "./helpers";

const created: [string, BucketJurisdiction][] = [];

// Every delete runs even when an earlier one fails.
afterAll(async () => {
  const results = await Promise.allSettled(
    created.map(([name, jurisdiction]) => removeBucket(name, jurisdiction)),
  );
  const failed = results.filter((r) => r.status === "rejected");
  if (failed.length > 0) {
    throw new Error(failed.map((r) => String(r.reason)).join("\n"));
  }
});

const eu = { "cf-r2-jurisdiction": "eu" } as const;

async function create(name: string, jurisdiction: "default" | "eu") {
  await createBucket({
    account_id: accountId,
    name,
    ...(jurisdiction === "eu" ? eu : {}),
  });
  created.push([name, jurisdiction]);
}

function rule(id: string): PutBucketLifecycleInput["rules"][number] {
  return {
    id,
    enabled: true,
    conditions: { prefix: `${id}/` },
    deleteObjectsTransition: { condition: { type: "Age", maxAge: 86400 } },
  };
}

const noSuchBucket = {
  status: 404,
  body: expect.objectContaining({
    success: false,
    errors: [{ code: 10006, message: "The specified bucket does not exist." }],
  }),
};

test("with the eu header, lifecycle PUT and GET act on the eu bucket and not on the default bucket of the same name", async () => {
  const name = bucketName("lc-jur");
  await create(name, "default");
  await create(name, "eu");
  const bucket = { account_id: accountId, bucket_name: name };

  const putDefault = await putBucketLifecycle({
    ...bucket,
    rules: [rule("default-only")],
  });
  expect(putDefault).toMatchObject({ success: true });
  const putEu = await putBucketLifecycle({
    ...bucket,
    ...eu,
    rules: [rule("eu-only")],
  });
  expect(putEu).toMatchObject({ success: true });

  const getDefault = await getBucketLifecycle(bucket);
  expect(getDefault.result.rules).toEqual([rule("default-only")]);

  const getEu = await getBucketLifecycle({ ...bucket, ...eu });
  expect(getEu.result.rules).toEqual([rule("eu-only")]);
});

test("without the header, lifecycle GET and PUT on a name that exists only in eu are refused with 404 and leave the eu rules unchanged", async () => {
  const name = bucketName("lc-euonly");
  await create(name, "eu");
  const bucket = { account_id: accountId, bucket_name: name };

  const before = await getBucketLifecycle({ ...bucket, ...eu });

  expect(await failure(getBucketLifecycle(bucket))).toMatchObject(noSuchBucket);
  expect(
    await failure(
      putBucketLifecycle({ ...bucket, rules: [rule("no-header")] }),
    ),
  ).toMatchObject(noSuchBucket);

  const after = await getBucketLifecycle({ ...bucket, ...eu });
  expect(after.result.rules).toEqual(before.result.rules);
});
