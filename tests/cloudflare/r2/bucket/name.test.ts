import { randomBytes } from "node:crypto";
import { test, expect, afterAll } from "vitest";
import { matchError } from "@notation/blueprints-core";
import { accountId, bucketName, r2, removeBucket, settle } from "./helpers.js";

const created: string[] = [];
const invalid = {
  kind: "invalid input",
  code: "10005",
  status: 400,
  message: "The specified bucket name is not valid.",
};

function hex(length: number): string {
  return randomBytes(Math.ceil(length / 2))
    .toString("hex")
    .slice(0, length);
}

type Settled = Awaited<ReturnType<typeof settle<any>>>;

async function create(name: string): Promise<Settled> {
  const res = await settle(r2.createBucket({ account_id: accountId, name }));
  if (res.ok) created.push(res.body.result.name);
  return res;
}

function expectAccepted(res: Settled, name: string): void {
  expect(res).toMatchObject({ ok: true, body: { success: true } });
  expect(res.ok && res.body.result.name).toBe(name);
}

// Checks that the create, or the PUT, was refused with `entry`.
function expectRefused(
  res: Settled,
  entry: object = invalid,
  method: typeof r2.createBucket | typeof r2.putBucket = r2.createBucket,
): void {
  expect(res.ok).toBe(false);
  expect(matchError(!res.ok && res.error, method)).toEqual(entry);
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
  // The types require a name. Without one, the client sends `{}`.
  const res = await settle(r2.createBucket({ account_id: accountId } as never));
  expectRefused(res, {
    kind: "invalid input",
    code: "10040",
    status: 400,
    message: "The JSON you provided was not well formed.",
  });
});

test("PUT /{bucket_name} applies the same name check", async () => {
  const valid = bucketName("put");
  const ok = await settle(
    r2.putBucket({ account_id: accountId, bucket_name: valid }),
  );
  if (ok.ok) created.push(valid);
  expect(ok).toMatchObject({ ok: true, body: { success: true } });

  const upper = `bp-Put-${hex(8)}`;
  const res = await settle(
    r2.putBucket({ account_id: accountId, bucket_name: upper }),
  );
  if (res.ok) created.push(upper.toLowerCase());
  expectRefused(res, invalid, r2.putBucket);
});
