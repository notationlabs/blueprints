import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, afterAll } from "vitest";
import { matchError } from "@notation/blueprints-core";
import type { BucketJurisdiction } from "../../../../blueprints/cloudflare/r2/bucket.ts";
import {
  accountId,
  bucketName,
  client,
  failure,
  r2,
  removeBucket,
} from "./helpers";

const created: [string, BucketJurisdiction][] = [];

afterAll(async () => {
  for (const [name, jurisdiction] of created) {
    await removeBucket(name, jurisdiction);
  }
});

const notWellFormed = {
  kind: "invalid input",
  code: "10040",
  status: 400,
  message: "The JSON you provided was not well formed.",
};

const noSuchBucket = {
  kind: "not found",
  code: "10006",
  status: 404,
  message: "The specified bucket does not exist.",
};

// The error of the PUT's blueprint that the PUT failed with.
const putError = async (promise: Promise<unknown>) =>
  matchError(await failure(promise), r2.putManagedDomain);

const getError = async (promise: Promise<unknown>) =>
  matchError(await failure(promise), r2.getManagedDomain);

// Fetches the object over the r2.dev domain until `done` accepts the status,
// for up to 60 s. Returns the last status and the seconds it took.
async function pollPublic(
  url: string,
  done: (status: number) => boolean,
): Promise<{ status: number; seconds: number }> {
  const start = Date.now();
  for (;;) {
    const response = await fetch(url);
    await response.arrayBuffer();
    const seconds = (Date.now() - start) / 1000;
    if (done(response.status) || seconds > 60) {
      return { status: response.status, seconds };
    }
    await sleep(2000);
  }
}

test("the r2.dev domain of a bucket is off by default and a PUT turns it on and off", async () => {
  const name = bucketName("mdom");
  await r2.createBucket({ account_id: accountId, name });
  created.push([name, "default"]);
  const bucket = { account_id: accountId, bucket_name: name };

  const { result: initial } = await r2.getManagedDomain(bucket);
  expect(initial.enabled).toBe(false);
  expect(initial.bucketId).toMatch(/^[0-9a-f]{32}$/);
  expect(initial.domain).toBe(`pub-${initial.bucketId}.r2.dev`);

  await client.r2.buckets.objects.upload("hello.txt", "hello", {
    account_id: accountId,
    bucket_name: name,
  });
  const url = `https://${initial.domain}/hello.txt`;
  const before = await fetch(url);
  await before.arrayBuffer();
  expect(before.status).toBe(401);

  const enabled = await r2.putManagedDomain({ ...bucket, enabled: true });
  expect(enabled).toEqual({
    success: true,
    errors: [],
    messages: [],
    result: {
      enabled: true,
      bucketId: initial.bucketId,
      domain: initial.domain,
    },
  });
  // The next GET already shows the change.
  const { result: afterEnable } = await r2.getManagedDomain(bucket);
  expect(afterEnable).toEqual({
    enabled: true,
    bucketId: initial.bucketId,
    domain: initial.domain,
  });

  const on = await pollPublic(url, (status) => status === 200);
  console.log(`public access on after ${on.seconds}s`);
  expect(on.status).toBe(200);

  const { result: disabled } = await r2.putManagedDomain({
    ...bucket,
    enabled: false,
  });
  expect(disabled).toEqual({
    enabled: false,
    bucketId: initial.bucketId,
    domain: initial.domain,
  });
  const { result: afterDisable } = await r2.getManagedDomain(bucket);
  expect(afterDisable.enabled).toBe(false);

  const off = await pollPublic(url, (status) => status !== 200);
  console.log(`public access off after ${off.seconds}s`);
  expect(off.status).toBe(401);

  // A missing `enabled` and a string `enabled` get the same refusal. The types
  // refuse both.
  expect(await putError(r2.putManagedDomain(bucket as never))).toEqual(
    notWellFormed,
  );
  expect(
    await putError(
      r2.putManagedDomain({ ...bucket, enabled: "yes" as never as boolean }),
    ),
  ).toEqual(notWellFormed);
  const { result: afterRefusals } = await r2.getManagedDomain(bucket);
  expect(afterRefusals.enabled).toBe(false);
});

test("the r2.dev domain of an eu bucket is read and changed with the eu header", async () => {
  const name = bucketName("mdom-eu");
  await r2.createBucket({
    account_id: accountId,
    name,
    "cf-r2-jurisdiction": "eu",
  });
  created.push([name, "eu"]);
  const withoutHeader = { account_id: accountId, bucket_name: name };
  const bucket = { ...withoutHeader, "cf-r2-jurisdiction": "eu" as const };

  const initial = await r2.getManagedDomain(bucket);
  expect(initial.result.enabled).toBe(false);
  const { bucketId, domain } = initial.result;
  // The domain has the same form as in the default jurisdiction.
  expect(domain).toBe(`pub-${bucketId}.r2.dev`);

  expect(await getError(r2.getManagedDomain(withoutHeader))).toEqual(
    noSuchBucket,
  );

  const enabled = await r2.putManagedDomain({ ...bucket, enabled: true });
  expect(enabled.result).toEqual({ enabled: true, bucketId, domain });
  const afterEnable = await r2.getManagedDomain(bucket);
  expect(afterEnable.result.enabled).toBe(true);

  const disabled = await r2.putManagedDomain({ ...bucket, enabled: false });
  expect(disabled.result).toEqual({ enabled: false, bucketId, domain });
});

test("the r2.dev domain of a bucket that doesn't exist is refused with 404", async () => {
  const name = bucketName("mdom-none");
  const bucket = { account_id: accountId, bucket_name: name };
  expect(await getError(r2.getManagedDomain(bucket))).toEqual(noSuchBucket);
  expect(
    await putError(r2.putManagedDomain({ ...bucket, enabled: true })),
  ).toEqual(noSuchBucket);
});
