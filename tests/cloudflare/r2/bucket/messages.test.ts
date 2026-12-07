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
  // The methods return only `result`, so the calls are made with the
  // transport, which returns the whole envelope.
  const path = { path: bucket };
  const BUCKET = "/accounts/{account_id}/r2/buckets/{bucket_name}";
  const answers = [
    await call("POST /accounts/{account_id}/r2/buckets", {
      path: { account_id: accountId },
      body: { name },
    }),
    await call(`GET ${BUCKET}`, path),
    await call("GET /accounts/{account_id}/r2/buckets", {
      path: { account_id: accountId },
    }),
    await call(`PATCH ${BUCKET}`, {
      ...path,
      header: { "cf-r2-storage-class": "InfrequentAccess" },
    }),
    await call(`PUT ${BUCKET}/cors`, {
      ...path,
      body: { rules: [{ allowed: { methods: ["GET"], origins: ["*"] } }] },
    }),
    await call(`GET ${BUCKET}/cors`, path),
    await call(`DELETE ${BUCKET}/cors`, path),
    await call(`GET ${BUCKET}/lifecycle`, path),
    await call(`GET ${BUCKET}/lock`, path),
    await call(`PUT ${BUCKET}/domains/managed`, {
      ...path,
      body: { enabled: false },
    }),
    await call(`GET ${BUCKET}/sippy`, path),
    await call(`GET ${BUCKET}/domains/custom`, path),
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
