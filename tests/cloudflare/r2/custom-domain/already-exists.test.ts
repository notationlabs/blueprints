import { test, expect, afterAll } from "vitest";
import {
  api,
  deleteBucketAndDomains,
  domainName,
  makeBucket,
  zoneId,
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

test("a second POST of an attached domain to the same bucket is refused with 409 and changes nothing", async () => {
  const bucket = await makeBucket("cd-again");
  buckets.push(bucket);
  const domain = domainName("again");
  const path = `/${bucket}/domains/custom`;

  const first = await api("POST", path, {
    body: { domain, zoneId, enabled: true },
  });
  expect(first.status).toBe(200);

  expect(
    await api("POST", path, { body: { domain, zoneId, enabled: true } }),
  ).toEqual(inUse);
  expect(
    await api("POST", path, {
      body: { domain, zoneId, enabled: false, minTLS: "1.2" },
    }),
  ).toEqual(inUse);

  const stored = await api("GET", `${path}/${domain}`);
  expect(stored.status).toBe(200);
  expect(stored.body.result).toEqual({
    domain,
    status: expect.any(Object),
    zoneId,
    zoneName: "test-zone.example",
    enabled: true,
  });
  const list = await api("GET", path);
  expect(list.body.result.domains.map((d: any) => d.domain)).toEqual([domain]);
});

test("a POST of a domain attached to bucket A onto bucket B is refused with 409, and A keeps it", async () => {
  const a = await makeBucket("cd-a");
  buckets.push(a);
  const b = await makeBucket("cd-b");
  buckets.push(b);
  const domain = domainName("taken");

  const attached = await api("POST", `/${a}/domains/custom`, {
    body: { domain, zoneId, enabled: true },
  });
  expect(attached.status).toBe(200);

  expect(
    await api("POST", `/${b}/domains/custom`, {
      body: { domain, zoneId, enabled: true },
    }),
  ).toEqual(inUse);

  const onA = await api("GET", `/${a}/domains/custom/${domain}`);
  expect(onA.status).toBe(200);
  expect(onA.body.result.enabled).toBe(true);
  expect(await api("GET", `/${b}/domains/custom`)).toEqual({
    status: 200,
    body: { success: true, errors: [], messages: [], result: { domains: [] } },
  });
});
