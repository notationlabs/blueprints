import { afterAll, beforeAll, expect, test } from "vitest";
import {
  createBucket,
  getBucketLifecycle,
  putBucketLifecycle,
  type PutBucketLifecycleInput,
} from "../../../../blueprints/cloudflare/r2/bucket.ts";
import { accountId, bucketName, removeBucket } from "./helpers";

const name = bucketName("lc-empty-prefix");
const bucket = { account_id: accountId, bucket_name: name };

beforeAll(async () => {
  await createBucket({ account_id: accountId, name });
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
  const put = await putBucketLifecycle({ ...bucket, rules: [sent] });
  expect(put).toMatchObject({ success: true });

  const got = await getBucketLifecycle(bucket);
  expect(got.result.rules).toEqual([sent]);
});
