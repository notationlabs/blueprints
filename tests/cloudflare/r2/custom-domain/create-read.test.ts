import { test, expect, afterAll } from "vitest";
import {
  accountId,
  deleteBucketAndDomains,
  domainName,
  makeBucket,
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

test("an attached custom domain is returned by the POST and read at once by GET list and GET item, without minTLS or ciphers", async () => {
  const name = await makeBucket("cd-cr");
  buckets.push(name);
  const domain = domainName("cr");
  const on = { account_id: accountId, bucket_name: name };

  const created = await r2.createCustomDomain({
    ...on,
    domain,
    zoneId,
    enabled: true,
  });
  expect(created).toEqual({ domain, enabled: true, zoneId });

  // The reads run straight after the POST. They already show the domain.
  const list = await r2.listCustomDomains(on);
  const item = await r2.getCustomDomain({ ...on, domain });

  // A new domain starts with ssl "initializing" or "pending".
  const status = {
    ssl: expect.stringMatching(/^(initializing|pending)$/),
    ownership: "pending",
  };
  const read = { domain, status, zoneId, zoneName, enabled: true };
  expect(list).toEqual({ domains: [read] });
  expect(item).toEqual(read);
  expect(item).not.toHaveProperty("minTLS");
  expect(item).not.toHaveProperty("ciphers");
});

test("a POST with enabled false attaches the domain disabled", async () => {
  const name = await makeBucket("cd-off");
  buckets.push(name);
  const domain = domainName("off");
  const on = { account_id: accountId, bucket_name: name };

  const created = await r2.createCustomDomain({
    ...on,
    domain,
    zoneId,
    enabled: false,
  });
  expect(created).toEqual({ domain, enabled: false, zoneId });

  const item = await r2.getCustomDomain({ ...on, domain });
  expect(item.enabled).toBe(false);
});
