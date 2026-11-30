import { test, expect, afterAll } from "vitest";
import {
  api,
  deleteBucketAndDomains,
  domainName,
  makeBucket,
  zoneId,
  type Jurisdiction,
} from "./helpers";

const buckets: [string, Jurisdiction][] = [];

afterAll(async () => {
  for (const [name, jurisdiction] of buckets) {
    await deleteBucketAndDomains(name, jurisdiction);
  }
});

const eu = { "cf-r2-jurisdiction": "eu" };

const noSuchBucket = {
  status: 404,
  body: {
    success: false,
    errors: [{ code: 10006, message: "The specified bucket does not exist." }],
    messages: [],
    result: null,
  },
};

function ok(result: unknown) {
  return {
    status: 200,
    body: { success: true, errors: [], messages: [], result },
  };
}

test("the custom domains of an eu bucket are reached only with the eu header", async () => {
  const bucket = await makeBucket("cdom-eu", "eu");
  buckets.push([bucket, "eu"]);
  const path = `/${bucket}/domains/custom`;
  const domain = domainName("eu");
  const body = { domain, zoneId, enabled: true };

  expect(await api("POST", path, { body })).toEqual(noSuchBucket);
  expect(await api("POST", path, { body, headers: eu })).toEqual(
    ok({ domain, enabled: true, zoneId }),
  );

  const listed = {
    domain,
    status: { ssl: "pending", ownership: "pending" },
    zoneId,
    zoneName: "test-zone.example",
    enabled: true,
  };
  expect(await api("GET", path)).toEqual(noSuchBucket);
  expect(await api("GET", path, { headers: eu })).toEqual(
    ok({ domains: [listed] }),
  );
  expect(await api("GET", `${path}/${domain}`)).toEqual(noSuchBucket);
  expect(await api("GET", `${path}/${domain}`, { headers: eu })).toEqual(
    ok(listed),
  );

  expect(
    await api("PUT", `${path}/${domain}`, { body: { enabled: false } }),
  ).toEqual(noSuchBucket);
  expect(
    await api("PUT", `${path}/${domain}`, {
      body: { enabled: false },
      headers: eu,
    }),
  ).toEqual(ok({ domain, enabled: false }));

  expect(await api("DELETE", `${path}/${domain}`)).toEqual(noSuchBucket);
  expect(await api("DELETE", `${path}/${domain}`, { headers: eu })).toEqual(
    ok({ domain }),
  );
  expect(await api("GET", path, { headers: eu })).toEqual(ok({ domains: [] }));
});

test("a default bucket and an eu bucket of the same name list only their own custom domains", async () => {
  const bucket = await makeBucket("cdom-twin", "eu");
  buckets.push([bucket, "eu"]);
  const created = await api("POST", "", { body: { name: bucket } });
  buckets.push([bucket, "default"]);
  expect(created.status).toBe(200);
  const path = `/${bucket}/domains/custom`;

  const defaultDomain = domainName("twin-default");
  expect(
    await api("POST", path, {
      body: { domain: defaultDomain, zoneId, enabled: true },
    }),
  ).toEqual(ok({ domain: defaultDomain, enabled: true, zoneId }));

  expect(await api("GET", path, { headers: eu })).toEqual(ok({ domains: [] }));
  expect(await api("GET", `${path}/${defaultDomain}`, { headers: eu })).toEqual(
    {
      status: 404,
      body: {
        success: false,
        errors: [{ code: 10053, message: "Domain not found." }],
        messages: [],
        result: null,
      },
    },
  );
  const defaultList = await api("GET", path);
  expect(defaultList.body.result.domains.map((d: any) => d.domain)).toEqual([
    defaultDomain,
  ]);
});
