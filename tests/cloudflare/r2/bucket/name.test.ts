import { randomBytes } from "node:crypto";
import { test, expect, afterAll } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  createBucket,
  putBucket,
} from "../../../../blueprints/cloudflare/r2/bucket.ts";
import { accountId, bucketName, removeBucket, settle } from "./helpers.js";

const created: string[] = [];
const invalid = {
  code: 10005,
  message: "The specified bucket name is not valid.",
};

function hex(length: number): string {
  return randomBytes(Math.ceil(length / 2))
    .toString("hex")
    .slice(0, length);
}

type Settled = Awaited<ReturnType<typeof settle<any>>>;

async function create(name: string): Promise<Settled> {
  const res = await settle(createBucket({ account_id: accountId, name }));
  if (res.ok) created.push(res.body.result.name);
  return res;
}

function expectAccepted(res: Settled, name: string): void {
  expect(res.ok).toBe(true);
  expect(res.body.success).toBe(true);
  expect(res.body.result.name).toBe(name);
}

function expectRefused(
  res: Settled,
  error: { code: number; message: string } = invalid,
): void {
  expect(res).toMatchObject({ ok: false, status: 400 });
  expect(res.body.success).toBe(false);
  expect(res.body.errors).toEqual([error]);
}

afterAll(async () => {
  for (const name of created) await removeBucket(name);
});

test("a name of 3 to 63 characters is accepted, and 2 or 64 is refused", async () => {
  const three = `b${hex(2)}`;
  const sixtyThree = `bp${hex(61)}`;
  const two = `b${hex(1)}`;
  const sixtyFour = `bp${hex(62)}`;
  expect([three, sixtyThree, two, sixtyFour].map((n) => n.length)).toEqual([
    3, 63, 2, 64,
  ]);

  expectAccepted(await create(three), three);
  expectAccepted(await create(sixtyThree), sixtyThree);
  expectRefused(await create(two));
  // The OpenAPI schema gives maxLength 64, but the API refuses 64.
  expectRefused(await create(sixtyFour));
});

test("which characters and shapes a name may have", async () => {
  const r = hex(8);

  expectRefused(await create(`bp-Upper-${r}`));
  expectRefused(await create(`-bp-lead-${r}`));
  expectRefused(await create(`bp-trail-${r}-`));
  expectRefused(await create(`bp_under_${r}`));
  expectRefused(await create(`bp.dot.${r}`));
  expectRefused(await create(""));

  const doubleHyphen = `bp--dbl-${r}`;
  expectAccepted(await create(doubleHyphen), doubleHyphen);

  const digits = `${Date.now()}${r.replace(/[a-f]/g, "1")}`;
  expectAccepted(await create(digits), digits);
});

// A missing name is reported as malformed JSON, not as an invalid name.
test("a create without a name is refused with 10040", async () => {
  // The types require a name, so the test sends the body through the transport.
  const res = await settle(
    call("POST /accounts/{account_id}/r2/buckets", {
      path: { account_id: accountId },
      body: {},
    }),
  );
  expectRefused(res, {
    code: 10040,
    message: "The JSON you provided was not well formed.",
  });
});

test("PUT /{bucket_name} applies the same name check", async () => {
  const valid = bucketName("put");
  const ok = await settle(
    putBucket({ account_id: accountId, bucket_name: valid }),
  );
  if (ok.ok) created.push(valid);
  expect(ok).toMatchObject({ ok: true, body: { success: true } });

  const upper = `bp-Put-${hex(8)}`;
  const res = await settle(
    putBucket({ account_id: accountId, bucket_name: upper }),
  );
  if (res.ok) created.push(upper.toLowerCase());
  expectRefused(res);
});
