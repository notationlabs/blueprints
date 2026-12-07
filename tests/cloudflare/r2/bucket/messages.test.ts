import { test, expect, afterAll } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  bucketName,
  errorsOf,
  failure,
  r2,
  removeBucket,
} from "./helpers.js";

const name = bucketName("messages");
const bucket = { account_id: accountId, bucket_name: name };

afterAll(async () => {
  await removeBucket(name);
});

const entry = { code: expect.any(Number), message: expect.any(String) };

// Every entry of `messages` has an integer code and a message. R2 has
// answered with no entries in every probe, so a well-formed entry that it
// starts to send passes too.
function expectEntries(messages: unknown) {
  expect(messages).toEqual(expect.any(Array));
  for (const message of messages as unknown[]) {
    expect(message).toMatchObject(entry);
    expect(Number.isInteger((message as { code: unknown }).code)).toBe(true);
  }
}

// No R2 call has been seen to answer with a message, so the entries' shape is
// shown by the token check, which answers with the same envelope and puts a
// message in it.
test("the messages of Cloudflare's envelope are objects with an integer code and a message, in R2's bucket and custom domain calls and in the token check", async () => {
  const answers = [
    await r2.createBucket({ account_id: accountId, name }),
    await r2.getBucket(bucket),
    await r2.listBuckets({ account_id: accountId }),
    await r2.updateBucket({
      ...bucket,
      "cf-r2-storage-class": "InfrequentAccess",
    }),
    await r2.putBucketCors({
      ...bucket,
      rules: [{ allowed: { methods: ["GET"], origins: ["*"] } }],
    }),
    await r2.getBucketCors(bucket),
    await r2.deleteBucketCors(bucket),
    await r2.getBucketLifecycle(bucket),
    await r2.getBucketLock(bucket),
    await r2.putManagedDomain({ ...bucket, enabled: false }),
    await r2.getSippy(bucket),
    await r2.listCustomDomains(bucket),
  ];
  for (const answer of answers) expectEntries(answer.messages);

  // A failed call's answer has messages too.
  const missing = await failure(
    r2.getBucket({ ...bucket, bucket_name: bucketName("missing") }),
  );
  expect(errorsOf(missing.body)).toEqual([entry]);
  expectEntries((missing.body as { messages: unknown }).messages);

  const verified = await call<{ messages: unknown[] }>(
    "GET /accounts/{account_id}/tokens/verify",
    { path: { account_id: accountId } },
  );
  expect(verified.messages).toEqual([
    { ...entry, type: null, message: "This API Token is valid and active" },
  ]);
  expectEntries(verified.messages);
});
