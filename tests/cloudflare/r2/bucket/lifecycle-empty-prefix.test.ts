import { afterAll, beforeAll, expect, test } from "vitest";
import type { R2 } from "../../../../blueprints/cloudflare/r2.ts";
import { accountId, bucketName, r2, removeBucket } from "./helpers";

type PutBucketLifecycleInput = Parameters<R2["putBucketLifecycle"]>[0];

const name = bucketName("lc-empty-prefix");
const bucket = { account_id: accountId, bucket_name: name };

beforeAll(async () => {
  await r2.createBucket({ account_id: accountId, name });
});

afterAll(async () => {
  await removeBucket(name);
});

test("a rule whose prefix is an empty string is accepted and stored with the empty prefix", async () => {
  const sent: PutBucketLifecycleInput["rules"][number] = {
    id: "c",
    enabled: true,
    conditions: { prefix: "" },
    deleteObjectsTransition: { condition: { type: "Age", maxAge: 86400 } },
  };
  const put = await r2.putBucketLifecycle({ ...bucket, rules: [sent] });
  expect(put).toMatchObject({ success: true });

  const got = await r2.getBucketLifecycle(bucket);
  expect(got.result.rules).toEqual([sent]);
});
