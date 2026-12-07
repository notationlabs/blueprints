import { test, expect, afterAll } from "vitest";
import {
  CloudflareAlreadyExistsError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  deleteBucketAndDomains,
  domainName,
  failure,
  makeBucket,
  r2,
  zoneId,
} from "./helpers";

const buckets: string[] = [];

afterAll(async () => {
  for (const name of buckets) {
    await deleteBucketAndDomains(name);
  }
});

const notFound = {
  kind: "not found",
  code: "10053",
  status: 404,
  message: "Domain not found.",
};

// Asserts that a GET failed with the entry `notFound`.
const expectNotFound = async (promise: Promise<unknown>) =>
  expectError(await failure(promise), CloudflareNotFoundError, notFound);

const on = (bucket_name: string) => ({ account_id: accountId, bucket_name });

test("DELETE of a custom domain returns its name and a later GET gives 404", async () => {
  const bucket = await makeBucket("cd-del");
  buckets.push(bucket);
  const domain = domainName("del");

  expect(
    await r2.createCustomDomain({
      ...on(bucket),
      domain,
      zoneId,
      enabled: true,
    }),
  ).toEqual({ domain, enabled: true, zoneId });

  expect(await r2.deleteCustomDomain({ ...on(bucket), domain })).toEqual({
    domain,
  });
  await expectNotFound(r2.getCustomDomain({ ...on(bucket), domain }));
  expect(await r2.listCustomDomains(on(bucket))).toEqual({ domains: [] });
});

test("DELETE and PUT of a domain that isn't attached answer 200 as if it were; GET gives 404", async () => {
  const bucket = await makeBucket("cd-del");
  buckets.push(bucket);

  const never = domainName("never");
  await expectNotFound(r2.getCustomDomain({ ...on(bucket), domain: never }));
  expect(
    await r2.updateCustomDomain({
      ...on(bucket),
      domain: never,
      enabled: true,
    }),
  ).toEqual({ domain: never, enabled: true });
  expect(await r2.deleteCustomDomain({ ...on(bucket), domain: never })).toEqual(
    { domain: never },
  );
  // The PUT didn't create the domain.
  expect(await r2.listCustomDomains(on(bucket))).toEqual({ domains: [] });

  const gone = domainName("gone");
  await r2.createCustomDomain({
    ...on(bucket),
    domain: gone,
    zoneId,
    enabled: true,
  });
  expect(await r2.deleteCustomDomain({ ...on(bucket), domain: gone })).toEqual({
    domain: gone,
  });
  expect(await r2.deleteCustomDomain({ ...on(bucket), domain: gone })).toEqual({
    domain: gone,
  });
  await expectNotFound(r2.getCustomDomain({ ...on(bucket), domain: gone }));
  expect(
    await r2.updateCustomDomain({
      ...on(bucket),
      domain: gone,
      enabled: false,
    }),
  ).toEqual({ domain: gone, enabled: false });
  expect(await r2.listCustomDomains(on(bucket))).toEqual({ domains: [] });
});

test("through bucket B, a PUT of a domain attached to bucket A answers 200 and a DELETE is refused with 409; A keeps it unchanged", async () => {
  const a = await makeBucket("cd-a");
  buckets.push(a);
  const b = await makeBucket("cd-b");
  buckets.push(b);
  const domain = domainName("other");

  await r2.createCustomDomain({ ...on(a), domain, zoneId, enabled: true });

  expect(
    await r2.updateCustomDomain({ ...on(b), domain, enabled: false }),
  ).toEqual({ domain, enabled: false });
  expectError(
    await failure(r2.deleteCustomDomain({ ...on(b), domain })),
    CloudflareAlreadyExistsError,
    {
      kind: "already exists",
      code: "10052",
      status: 409,
      message: "Domain already in use.",
      callMayHaveApplied: false,
    },
  );

  const onA = await r2.getCustomDomain({ ...on(a), domain });
  expect(onA.enabled).toBe(true);
});

test("a deleted domain can be attached again at once, to the same bucket and to another", async () => {
  const a = await makeBucket("cd-reuse");
  buckets.push(a);
  const b = await makeBucket("cd-reuse");
  buckets.push(b);
  const domain = domainName("reuse");
  const attached = { domain, enabled: true, zoneId };

  expect(
    await r2.createCustomDomain({ ...on(a), domain, zoneId, enabled: true }),
  ).toEqual(attached);
  await r2.deleteCustomDomain({ ...on(a), domain });
  expect(
    await r2.createCustomDomain({ ...on(a), domain, zoneId, enabled: true }),
  ).toEqual(attached);

  await r2.deleteCustomDomain({ ...on(a), domain });
  expect(
    await r2.createCustomDomain({ ...on(b), domain, zoneId, enabled: true }),
  ).toEqual(attached);
  // The GET throws unless the answer is a 2xx.
  await r2.getCustomDomain({ ...on(b), domain });
});

test("a bucket with a custom domain can be deleted and the domain can then be attached to another bucket at once", async () => {
  const a = await makeBucket("cd-bdel");
  buckets.push(a);
  const b = await makeBucket("cd-bdel");
  buckets.push(b);
  const domain = domainName("bdel");

  await r2.createCustomDomain({ ...on(a), domain, zoneId, enabled: true });
  expect(await r2.deleteBucket(on(a))).toEqual({});

  expect(
    await r2.createCustomDomain({ ...on(b), domain, zoneId, enabled: true }),
  ).toEqual({ domain, enabled: true, zoneId });
});
