import { afterAll, beforeAll, expect, test } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  bucketName,
  failure,
  putObject,
  r2,
  removeBucket,
} from "../client.ts";

const name = bucketName("lc-neg-age");
const bucket = { account_id: accountId, bucket_name: name };

beforeAll(async () => {
  await r2.createBucket({ account_id: accountId, name });
});

afterAll(async () => {
  await r2.putBucketLifecycle({ ...bucket, rules: [] });
  await removeBucket(name);
});

const list = () =>
  call("GET /accounts/{account_id}/r2/buckets/{bucket_name}/objects", {
    path: bucket,
  });
const keys = async () =>
  ((await list()).result as { key: string }[]).map(({ key }) => key).sort();

test("under a delete rule with maxAge -1, an upload fails with 500 but stores the object, and the bucket can't be listed until the rule is removed", async () => {
  await r2.putBucketLifecycle({
    ...bucket,
    rules: [
      {
        id: "neg",
        enabled: true,
        conditions: { prefix: "neg/" },
        deleteObjectsTransition: { condition: { type: "Age", maxAge: -1 } },
      },
    ],
  });
  await putObject(name, "keep/a.txt", "x");
  expect(await keys()).toEqual(["keep/a.txt"]);

  const internal = { status: 500, code: "10001" };
  expect(await failure(putObject(name, "neg/a.txt", "x"))).toMatchObject(
    internal,
  );
  for (let attempt = 0; attempt < 3; attempt++)
    expect(await failure(list())).toMatchObject(internal);

  await r2.putBucketLifecycle({ ...bucket, rules: [] });
  await expect
    .poll(() => keys().catch(() => []), { timeout: 30_000, interval: 1000 })
    .toEqual(["keep/a.txt", "neg/a.txt"]);
});
