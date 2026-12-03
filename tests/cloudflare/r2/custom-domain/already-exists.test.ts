import { test, expect, afterAll } from "vitest";
import {
  createCustomDomain,
  getCustomDomain,
  listCustomDomains,
} from "../../../../blueprints/cloudflare/r2/custom-domain.ts";
import {
  accountId,
  deleteBucketAndDomains,
  domainName,
  failure,
  makeBucket,
  ok,
  zoneId,
  zoneName,
} from "./helpers";

const buckets: string[] = [];

afterAll(async () => {
  for (const name of buckets) {
    await deleteBucketAndDomains(name);
  }
});

const inUse = {
  status: 409,
  body: {
    success: false,
    errors: [{ code: 10052, message: "Domain already in use." }],
    messages: [],
    result: null,
  },
};

const on = (bucket_name: string) => ({ account_id: accountId, bucket_name });

test("a second POST of an attached domain to the same bucket is refused with 409 and changes nothing", async () => {
  const bucket = await makeBucket("cd-again");
  buckets.push(bucket);
  const domain = domainName("again");

  await createCustomDomain({ ...on(bucket), domain, zoneId, enabled: true });

  expect(
    await failure(
      createCustomDomain({ ...on(bucket), domain, zoneId, enabled: true }),
    ),
  ).toEqual(inUse);
  expect(
    await failure(
      createCustomDomain({
        ...on(bucket),
        domain,
        zoneId,
        enabled: false,
        minTLS: "1.2",
      }),
    ),
  ).toEqual(inUse);

  const stored = await getCustomDomain({ ...on(bucket), domain });
  expect(stored.result).toEqual({
    domain,
    status: expect.any(Object),
    zoneId,
    zoneName,
    enabled: true,
  });
  const list = await listCustomDomains(on(bucket));
  expect(list.result.domains.map((d) => d.domain)).toEqual([domain]);
});

test("a POST of a domain attached to bucket A onto bucket B is refused with 409, and A keeps it", async () => {
  const a = await makeBucket("cd-a");
  buckets.push(a);
  const b = await makeBucket("cd-b");
  buckets.push(b);
  const domain = domainName("taken");

  await createCustomDomain({ ...on(a), domain, zoneId, enabled: true });

  expect(
    await failure(
      createCustomDomain({ ...on(b), domain, zoneId, enabled: true }),
    ),
  ).toEqual(inUse);

  const onA = await getCustomDomain({ ...on(a), domain });
  expect(onA.result.enabled).toBe(true);
  expect(await listCustomDomains(on(b))).toEqual(ok({ domains: [] }));
});
