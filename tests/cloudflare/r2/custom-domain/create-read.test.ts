import { test, expect, afterAll } from "vitest";
import {
  api,
  deleteBucketAndDomains,
  domainName,
  makeBucket,
  zoneId,
  zoneName,
} from "./helpers";

const buckets: string[] = [];

afterAll(async () => {
  for (const name of buckets) {
    await deleteBucketAndDomains(name);
  }
});

function ok(result: unknown) {
  return {
    status: 200,
    body: { success: true, errors: [], messages: [], result },
  };
}

test("an attached custom domain is returned by the POST and read at once by GET list and GET item, without minTLS or ciphers", async () => {
  const name = await makeBucket("cd-cr");
  buckets.push(name);
  const domain = domainName("cr");

  const created = await api("POST", `/${name}/domains/custom`, {
    body: { domain, zoneId, enabled: true },
  });
  expect(created).toEqual(ok({ domain, enabled: true, zoneId }));

  // The reads run straight after the POST. They already show the domain.
  const list = await api("GET", `/${name}/domains/custom`);
  const item = await api("GET", `/${name}/domains/custom/${domain}`);

  // A new domain starts with ssl "initializing" or "pending".
  const status = {
    ssl: expect.stringMatching(/^(initializing|pending)$/),
    ownership: "pending",
  };
  const read = { domain, status, zoneId, zoneName, enabled: true };
  expect(list).toEqual(ok({ domains: [read] }));
  expect(item).toEqual(ok(read));
  expect(item.body.result).not.toHaveProperty("minTLS");
  expect(item.body.result).not.toHaveProperty("ciphers");
});

test("a POST with minTLS and ciphers returns and stores them", async () => {
  const name = await makeBucket("cd-tls");
  buckets.push(name);
  const domain = domainName("tls");
  const ciphers = ["ECDHE-RSA-AES128-GCM-SHA256"];

  const created = await api("POST", `/${name}/domains/custom`, {
    body: { domain, zoneId, enabled: true, minTLS: "1.2", ciphers },
  });
  expect(created).toEqual(
    ok({ domain, minTLS: "1.2", ciphers, enabled: true, zoneId }),
  );

  const item = await api("GET", `/${name}/domains/custom/${domain}`);
  expect(item).toEqual(
    ok({
      domain,
      status: {
        ssl: expect.stringMatching(/^(initializing|pending)$/),
        ownership: "pending",
      },
      zoneId,
      zoneName,
      minTLS: "1.2",
      ciphers,
      enabled: true,
    }),
  );
});

test("a POST with enabled false attaches the domain disabled", async () => {
  const name = await makeBucket("cd-off");
  buckets.push(name);
  const domain = domainName("off");

  const created = await api("POST", `/${name}/domains/custom`, {
    body: { domain, zoneId, enabled: false },
  });
  expect(created).toEqual(ok({ domain, enabled: false, zoneId }));

  const item = await api("GET", `/${name}/domains/custom/${domain}`);
  expect(item.status).toBe(200);
  expect(item.body.result.enabled).toBe(false);
});
