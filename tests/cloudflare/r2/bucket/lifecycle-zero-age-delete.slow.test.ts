import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, expect, test } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  createBucket,
  getBucketLifecycle,
  putBucketLifecycle,
  type PutBucketLifecycleInput,
} from "../../../../blueprints/cloudflare/r2/bucket.ts";
import { accountId, bucketName, removeBucket } from "./helpers";

const name = bucketName("lc-zero-age");
const bucket = { account_id: accountId, bucket_name: name };
const pollMinutes = Number(process.env.LIFECYCLE_POLL_MINUTES ?? 180);

// Each prefix holds one object. "keep/" has no rule and is the control that
// shows objects are not removed for some other reason. "one/" has a rule with
// maxAge 1 and shows when R2 has run a lifecycle delete pass on the bucket.
const rules = [
  { id: "zero", prefix: "zero/", maxAge: 0 },
  { id: "neg", prefix: "neg/", maxAge: -1 },
  { id: "one", prefix: "one/", maxAge: 1 },
].map(({ id, prefix, maxAge }): PutBucketLifecycleInput["rules"][number] => ({
  id,
  enabled: true,
  conditions: { prefix },
  deleteObjectsTransition: { condition: { type: "Age", maxAge } },
}));
const keys = ["zero/a.txt", "neg/a.txt", "one/a.txt", "keep/a.txt"];

beforeAll(async () => {
  await createBucket({ account_id: accountId, name });
});

afterAll(async () => {
  await removeBucket(name);
});

// The transport sends a JSON body, so object uploads use fetch directly.
async function putObject(key: string) {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${name}/objects/${encodeURIComponent(key)}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
        "Content-Type": "text/plain",
      },
      body: "x",
    },
  );
  expect(response.status).toBe(200);
}

async function listKeys(): Promise<string[]> {
  const list = await call(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/objects",
    { path: bucket },
  );
  return (list.result as { key: string }[]).map(({ key }) => key).sort();
}

// R2 runs lifecycle deletes at times it doesn't publish. In one run all three
// ruled objects were gone 32 minutes after upload; in another none were gone
// after 60 minutes. So the test waits for the maxAge 1 object to go and then
// compares the others with it, instead of using a fixed window.
test(
  "R2 deletes objects under delete rules with maxAge 0 and -1 by the time it deletes one under maxAge 1, and keeps the control outside the rules",
  { timeout: (pollMinutes + 5) * 60_000 },
  async () => {
    const put = await putBucketLifecycle({ ...bucket, rules });
    expect(put).toMatchObject({ success: true });
    const got = await getBucketLifecycle(bucket);
    expect(got.result.rules).toEqual(expect.arrayContaining(rules));
    expect(got.result.rules).toHaveLength(rules.length);

    for (const key of keys) await putObject(key);
    expect(await listKeys()).toEqual([...keys].sort());

    const deadline = Date.now() + pollMinutes * 60_000;
    let present = await listKeys();
    while (present.includes("one/a.txt") && Date.now() < deadline) {
      await sleep(60_000);
      present = await listKeys();
    }

    expect(present).not.toContain("one/a.txt");
    expect(present).toEqual(["keep/a.txt"]);
  },
);
