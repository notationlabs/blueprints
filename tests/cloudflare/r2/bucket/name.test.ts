import { randomBytes } from "node:crypto";
import { test, expect, afterAll } from "vitest";
import { api, bucketName, deleteBucket, type ApiResponse } from "./helpers.js";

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

async function create(body: unknown): Promise<ApiResponse> {
  const res = await api("POST", "", { body });
  if (res.body.success) created.push(res.body.result.name);
  return res;
}

function expectAccepted(res: ApiResponse, name: string): void {
  expect(res.status).toBe(200);
  expect(res.body.success).toBe(true);
  expect(res.body.result.name).toBe(name);
}

function expectRefused(
  res: ApiResponse,
  error: { code: number; message: string } = invalid,
): void {
  expect(res.status).toBe(400);
  expect(res.body.success).toBe(false);
  expect(res.body.errors).toEqual([error]);
}

afterAll(async () => {
  for (const name of created) await deleteBucket(name);
});

test("a name of 3 to 63 characters is accepted, and 2 or 64 is refused", async () => {
  const three = `b${hex(2)}`;
  const sixtyThree = `bp${hex(61)}`;
  const two = `b${hex(1)}`;
  const sixtyFour = `bp${hex(62)}`;
  expect([three, sixtyThree, two, sixtyFour].map((n) => n.length)).toEqual([
    3, 63, 2, 64,
  ]);

  expectAccepted(await create({ name: three }), three);
  expectAccepted(await create({ name: sixtyThree }), sixtyThree);
  expectRefused(await create({ name: two }));
  // The OpenAPI schema gives maxLength 64, but the API refuses 64.
  expectRefused(await create({ name: sixtyFour }));
});

test("which characters and shapes a name may have", async () => {
  const r = hex(8);

  expectRefused(await create({ name: `bp-Upper-${r}` }));
  expectRefused(await create({ name: `-bp-lead-${r}` }));
  expectRefused(await create({ name: `bp-trail-${r}-` }));
  expectRefused(await create({ name: `bp_under_${r}` }));
  expectRefused(await create({ name: `bp.dot.${r}` }));
  expectRefused(await create({ name: "" }));

  const doubleHyphen = `bp--dbl-${r}`;
  expectAccepted(await create({ name: doubleHyphen }), doubleHyphen);

  const digits = `${Date.now()}${r.replace(/[a-f]/g, "1")}`;
  expectAccepted(await create({ name: digits }), digits);
});

// A missing name is reported as malformed JSON, not as an invalid name.
test("a create without a name is refused with 10040", async () => {
  expectRefused(await create({}), {
    code: 10040,
    message: "The JSON you provided was not well formed.",
  });
});

test("PUT /{bucket_name} applies the same name check", async () => {
  const valid = bucketName("put");
  const ok = await api("PUT", `/${valid}`);
  if (ok.body.success) created.push(valid);
  expect(ok.status).toBe(200);
  expect(ok.body.success).toBe(true);

  const upper = `bp-Put-${hex(8)}`;
  const res = await api("PUT", `/${upper}`);
  if (res.body.success) created.push(upper.toLowerCase());
  expectRefused(res);
});
