import { afterAll, beforeAll, expect, test } from "vitest";
import type { R2 } from "../../../../blueprints/cloudflare/r2.ts";
import { accountId, bucketName, r2, removeBucket } from "./helpers";

type PutBucketLifecycleInput = Parameters<R2["putBucketLifecycle"]>[0];

const name = bucketName("lc-max-age");
const bucket = { account_id: accountId, bucket_name: name };

type Rule = PutBucketLifecycleInput["rules"][number];

beforeAll(async () => {
  await r2.createBucket({ account_id: accountId, name });
});

afterAll(async () => {
  await removeBucket(name);
});

async function rules() {
  return (await r2.getBucketLifecycle(bucket)).result.rules;
}

test.each([0, -1])(
  "abortMultipartUploadsTransition maxAge %d is accepted and stored as sent",
  async (maxAge) => {
    const sent: Rule = {
      id: "c",
      enabled: true,
      conditions: { prefix: "c/" },
      abortMultipartUploadsTransition: { condition: { type: "Age", maxAge } },
    };
    const put = await r2.putBucketLifecycle({ ...bucket, rules: [sent] });
    expect(put).toMatchObject({ success: true });
    expect(await rules()).toEqual([sent]);
  },
);

test.each([0, -1])(
  "storageClassTransitions maxAge %d is accepted and stored as sent",
  async (maxAge) => {
    const sent: Rule = {
      id: "c",
      enabled: true,
      conditions: { prefix: "c/" },
      storageClassTransitions: [
        {
          condition: { type: "Age", maxAge },
          storageClass: "InfrequentAccess",
        },
      ],
    };
    const put = await r2.putBucketLifecycle({ ...bucket, rules: [sent] });
    expect(put).toMatchObject({ success: true });
    expect(await rules()).toEqual([sent]);
  },
);
