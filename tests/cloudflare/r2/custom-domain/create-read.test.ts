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

test("an attached custom domain is returned by the POST and read at once by GET list and GET item, without minTLS or ciphers", async () => {
  const name = await makeBucket("cd-cr");
  buckets.push(name);
  const domain = domainName("cr");
  const on = { account_id: accountId, bucket_name: name };

  const created = await createCustomDomain({
    ...on,
    domain,
    zoneId,
    enabled: true,
  });
  expect(created).toEqual(ok({ domain, enabled: true, zoneId }));

  // The reads run straight after the POST. They already show the domain.
  const list = await listCustomDomains(on);
  const item = await getCustomDomain({ ...on, domain });

  // A new domain starts with ssl "initializing" or "pending".
  const status = {
    ssl: expect.stringMatching(/^(initializing|pending)$/),
    ownership: "pending",
  };
  const read = { domain, status, zoneId, zoneName, enabled: true };
  expect(list).toEqual(ok({ domains: [read] }));
  expect(item).toEqual(ok(read));
  expect(item.result).not.toHaveProperty("minTLS");
  expect(item.result).not.toHaveProperty("ciphers");
});

test("a POST with enabled false attaches the domain disabled", async () => {
  const name = await makeBucket("cd-off");
  buckets.push(name);
  const domain = domainName("off");
  const on = { account_id: accountId, bucket_name: name };

  const created = await createCustomDomain({
    ...on,
    domain,
    zoneId,
    enabled: false,
  });
  expect(created).toEqual(ok({ domain, enabled: false, zoneId }));

  const item = await getCustomDomain({ ...on, domain });
  expect(item.result.enabled).toBe(false);
});
