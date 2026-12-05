import { afterAll, expect, test } from "vitest";
import { matchError } from "@notation/blueprints-core";
import type { R2 } from "../../../../blueprints/cloudflare/r2.ts";
import type { BucketJurisdiction } from "../../../../blueprints/cloudflare/r2/bucket.ts";
import { accountId, bucketName, failure, r2, removeBucket } from "./helpers";

type PutBucketLifecycleInput = Parameters<R2["putBucketLifecycle"]>[0];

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
  await r2.createBucket({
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
  kind: "not found",
  code: "10006",
  status: 404,
  message: "The specified bucket does not exist.",
};

test("with the eu header, lifecycle PUT and GET act on the eu bucket and not on the default bucket of the same name", async () => {
  const name = bucketName("lc-jur");
  await create(name, "default");
  await create(name, "eu");
  const bucket = { account_id: accountId, bucket_name: name };

  const putDefault = await r2.putBucketLifecycle({
    ...bucket,
    rules: [rule("default-only")],
  });
  expect(putDefault).toMatchObject({ success: true });
  const putEu = await r2.putBucketLifecycle({
    ...bucket,
    ...eu,
    rules: [rule("eu-only")],
  });
  expect(putEu).toMatchObject({ success: true });

  const getDefault = await r2.getBucketLifecycle(bucket);
  expect(getDefault.result.rules).toEqual([rule("default-only")]);

  const getEu = await r2.getBucketLifecycle({ ...bucket, ...eu });
  expect(getEu.result.rules).toEqual([rule("eu-only")]);
});

test("without the header, lifecycle GET and PUT on a name that exists only in eu are refused with 404 and leave the eu rules unchanged", async () => {
  const name = bucketName("lc-euonly");
  await create(name, "eu");
  const bucket = { account_id: accountId, bucket_name: name };

  const before = await r2.getBucketLifecycle({ ...bucket, ...eu });

  expect(
    matchError(
      await failure(r2.getBucketLifecycle(bucket)),
      r2.getBucketLifecycle,
    ),
  ).toEqual(noSuchBucket);
  expect(
    matchError(
      await failure(
        r2.putBucketLifecycle({ ...bucket, rules: [rule("no-header")] }),
      ),
      r2.putBucketLifecycle,
    ),
  ).toEqual(noSuchBucket);

  const after = await r2.getBucketLifecycle({ ...bucket, ...eu });
  expect(after.result.rules).toEqual(before.result.rules);
});
