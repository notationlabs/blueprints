import { test, expect, afterAll } from "vitest";
import { CloudflareAlreadyExistsError } from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  deleteBucketAndDomains,
  domainName,
  failure,
  makeBucket,
  ok,
  r2,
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
  kind: "already exists",
  code: "10052",
  status: 409,
  message: "Domain already in use.",
  callMayHaveApplied: false,
};

// Asserts that a POST failed with the entry `inUse`.
const expectInUse = async (promise: Promise<unknown>) =>
  expectError(await failure(promise), CloudflareAlreadyExistsError, inUse);

const on = (bucket_name: string) => ({ account_id: accountId, bucket_name });

test("a second POST of an attached domain to the same bucket is refused with 409 and changes nothing", async () => {
  const bucket = await makeBucket("cd-again");
  buckets.push(bucket);
  const domain = domainName("again");

  await r2.createCustomDomain({ ...on(bucket), domain, zoneId, enabled: true });

  await expectInUse(
    r2.createCustomDomain({ ...on(bucket), domain, zoneId, enabled: true }),
  );
  await expectInUse(
    r2.createCustomDomain({
      ...on(bucket),
      domain,
      zoneId,
      enabled: false,
      minTLS: "1.2",
    }),
  );

  const stored = await r2.getCustomDomain({ ...on(bucket), domain });
  expect(stored.result).toEqual({
    domain,
    status: expect.any(Object),
    zoneId,
    zoneName,
    enabled: true,
  });
  const list = await r2.listCustomDomains(on(bucket));
  expect(list.result.domains.map((d) => d.domain)).toEqual([domain]);
});

test("a POST of a domain attached to bucket A onto bucket B is refused with 409, and A keeps it", async () => {
  const a = await makeBucket("cd-a");
  buckets.push(a);
  const b = await makeBucket("cd-b");
  buckets.push(b);
  const domain = domainName("taken");

  await r2.createCustomDomain({ ...on(a), domain, zoneId, enabled: true });

  await expectInUse(
    r2.createCustomDomain({ ...on(b), domain, zoneId, enabled: true }),
  );

  const onA = await r2.getCustomDomain({ ...on(a), domain });
  expect(onA.result.enabled).toBe(true);
  expect(await r2.listCustomDomains(on(b))).toEqual(ok({ domains: [] }));
});
