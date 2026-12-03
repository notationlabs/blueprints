import { test, expect, afterAll } from "vitest";
import { deleteBucket } from "../../../../blueprints/cloudflare/r2/bucket.ts";
import {
  createCustomDomain,
  deleteCustomDomain,
  getCustomDomain,
  listCustomDomains,
  updateCustomDomain,
} from "../../../../blueprints/cloudflare/r2/custom-domain.ts";
import {
  accountId,
  deleteBucketAndDomains,
  domainName,
  failure,
  makeBucket,
  ok,
  zoneId,
} from "./helpers";

const buckets: string[] = [];

afterAll(async () => {
  for (const name of buckets) {
    await deleteBucketAndDomains(name);
  }
});

const notFound = {
  status: 404,
  body: {
    success: false,
    errors: [{ code: 10053, message: "Domain not found." }],
    messages: [],
    result: null,
  },
};

const on = (bucket_name: string) => ({ account_id: accountId, bucket_name });

test("DELETE of a custom domain returns its name and a later GET gives 404", async () => {
  const bucket = await makeBucket("cd-del");
  buckets.push(bucket);
  const domain = domainName("del");

  expect(
    await createCustomDomain({ ...on(bucket), domain, zoneId, enabled: true }),
  ).toEqual(ok({ domain, enabled: true, zoneId }));

  expect(await deleteCustomDomain({ ...on(bucket), domain })).toEqual(
    ok({ domain }),
  );
  expect(await failure(getCustomDomain({ ...on(bucket), domain }))).toEqual(
    notFound,
  );
  expect(await listCustomDomains(on(bucket))).toEqual(ok({ domains: [] }));
});

test("DELETE and PUT of a domain that isn't attached answer 200 as if it were; GET gives 404", async () => {
  const bucket = await makeBucket("cd-del");
  buckets.push(bucket);

  const never = domainName("never");
  expect(
    await failure(getCustomDomain({ ...on(bucket), domain: never })),
  ).toEqual(notFound);
  expect(
    await updateCustomDomain({ ...on(bucket), domain: never, enabled: true }),
  ).toEqual(ok({ domain: never, enabled: true }));
  expect(await deleteCustomDomain({ ...on(bucket), domain: never })).toEqual(
    ok({ domain: never }),
  );
  // The PUT didn't create the domain.
  expect(await listCustomDomains(on(bucket))).toEqual(ok({ domains: [] }));

  const gone = domainName("gone");
  await createCustomDomain({
    ...on(bucket),
    domain: gone,
    zoneId,
    enabled: true,
  });
  expect(await deleteCustomDomain({ ...on(bucket), domain: gone })).toEqual(
    ok({ domain: gone }),
  );
  expect(await deleteCustomDomain({ ...on(bucket), domain: gone })).toEqual(
    ok({ domain: gone }),
  );
  expect(
    await failure(getCustomDomain({ ...on(bucket), domain: gone })),
  ).toEqual(notFound);
  expect(
    await updateCustomDomain({ ...on(bucket), domain: gone, enabled: false }),
  ).toEqual(ok({ domain: gone, enabled: false }));
  expect(await listCustomDomains(on(bucket))).toEqual(ok({ domains: [] }));
});

test("through bucket B, a PUT of a domain attached to bucket A answers 200 and a DELETE is refused with 409; A keeps it unchanged", async () => {
  const a = await makeBucket("cd-a");
  buckets.push(a);
  const b = await makeBucket("cd-b");
  buckets.push(b);
  const domain = domainName("other");

  await createCustomDomain({ ...on(a), domain, zoneId, enabled: true });

  expect(
    await updateCustomDomain({ ...on(b), domain, enabled: false }),
  ).toEqual(ok({ domain, enabled: false }));
  expect(await failure(deleteCustomDomain({ ...on(b), domain }))).toEqual({
    status: 409,
    body: {
      success: false,
      errors: [{ code: 10052, message: "Domain already in use." }],
      messages: [],
      result: null,
    },
  });

  const onA = await getCustomDomain({ ...on(a), domain });
  expect(onA.result.enabled).toBe(true);
});

test("a deleted domain can be attached again at once, to the same bucket and to another", async () => {
  const a = await makeBucket("cd-reuse");
  buckets.push(a);
  const b = await makeBucket("cd-reuse");
  buckets.push(b);
  const domain = domainName("reuse");
  const attached = ok({ domain, enabled: true, zoneId });

  expect(
    await createCustomDomain({ ...on(a), domain, zoneId, enabled: true }),
  ).toEqual(attached);
  await deleteCustomDomain({ ...on(a), domain });
  expect(
    await createCustomDomain({ ...on(a), domain, zoneId, enabled: true }),
  ).toEqual(attached);

  await deleteCustomDomain({ ...on(a), domain });
  expect(
    await createCustomDomain({ ...on(b), domain, zoneId, enabled: true }),
  ).toEqual(attached);
  // The GET throws unless the answer is a 2xx.
  await getCustomDomain({ ...on(b), domain });
});

test("a bucket with a custom domain can be deleted and the domain can then be attached to another bucket at once", async () => {
  const a = await makeBucket("cd-bdel");
  buckets.push(a);
  const b = await makeBucket("cd-bdel");
  buckets.push(b);
  const domain = domainName("bdel");

  await createCustomDomain({ ...on(a), domain, zoneId, enabled: true });
  expect(await deleteBucket(on(a))).toEqual(ok({}));

  expect(
    await createCustomDomain({ ...on(b), domain, zoneId, enabled: true }),
  ).toEqual(ok({ domain, enabled: true, zoneId }));
});
