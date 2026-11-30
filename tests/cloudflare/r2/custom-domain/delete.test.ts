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

const notFound = {
  status: 404,
  body: {
    success: false,
    errors: [{ code: 10053, message: "Domain not found." }],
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

test("DELETE of a custom domain returns its name and a later GET gives 404", async () => {
  const bucket = await makeBucket("cd-del");
  buckets.push(bucket);
  const path = `/${bucket}/domains/custom`;
  const domain = domainName("del");

  expect(
    await api("POST", path, { body: { domain, zoneId, enabled: true } }),
  ).toEqual(ok({ domain, enabled: true, zoneId }));

  expect(await api("DELETE", `${path}/${domain}`)).toEqual(ok({ domain }));
  expect(await api("GET", `${path}/${domain}`)).toEqual(notFound);
  expect(await api("GET", path)).toEqual(ok({ domains: [] }));
});

test("DELETE and PUT of a domain that isn't attached answer 200 as if it were; GET gives 404", async () => {
  const bucket = await makeBucket("cd-del");
  buckets.push(bucket);
  const path = `/${bucket}/domains/custom`;

  const never = domainName("never");
  expect(await api("GET", `${path}/${never}`)).toEqual(notFound);
  expect(
    await api("PUT", `${path}/${never}`, { body: { enabled: true } }),
  ).toEqual(ok({ domain: never, enabled: true }));
  expect(await api("DELETE", `${path}/${never}`)).toEqual(
    ok({ domain: never }),
  );
  // The PUT didn't create the domain.
  expect(await api("GET", path)).toEqual(ok({ domains: [] }));

  const gone = domainName("gone");
  await api("POST", path, { body: { domain: gone, zoneId, enabled: true } });
  expect(await api("DELETE", `${path}/${gone}`)).toEqual(ok({ domain: gone }));
  expect(await api("DELETE", `${path}/${gone}`)).toEqual(ok({ domain: gone }));
  expect(await api("GET", `${path}/${gone}`)).toEqual(notFound);
  expect(
    await api("PUT", `${path}/${gone}`, { body: { enabled: false } }),
  ).toEqual(ok({ domain: gone, enabled: false }));
  expect(await api("GET", path)).toEqual(ok({ domains: [] }));
});

test("through bucket B, a PUT of a domain attached to bucket A answers 200 and a DELETE is refused with 409; A keeps it unchanged", async () => {
  const a = await makeBucket("cd-a");
  buckets.push(a);
  const b = await makeBucket("cd-b");
  buckets.push(b);
  const domain = domainName("other");

  await api("POST", `/${a}/domains/custom`, {
    body: { domain, zoneId, enabled: true },
  });

  expect(
    await api("PUT", `/${b}/domains/custom/${domain}`, {
      body: { enabled: false },
    }),
  ).toEqual(ok({ domain, enabled: false }));
  expect(await api("DELETE", `/${b}/domains/custom/${domain}`)).toEqual({
    status: 409,
    body: {
      success: false,
      errors: [{ code: 10052, message: "Domain already in use." }],
      messages: [],
      result: null,
    },
  });

  const onA = await api("GET", `/${a}/domains/custom/${domain}`);
  expect(onA.status).toBe(200);
  expect(onA.body.result.enabled).toBe(true);
});

test("a deleted domain can be attached again at once, to the same bucket and to another", async () => {
  const a = await makeBucket("cd-reuse");
  buckets.push(a);
  const b = await makeBucket("cd-reuse");
  buckets.push(b);
  const domain = domainName("reuse");
  const attached = ok({ domain, enabled: true, zoneId });

  expect(
    await api("POST", `/${a}/domains/custom`, {
      body: { domain, zoneId, enabled: true },
    }),
  ).toEqual(attached);
  await api("DELETE", `/${a}/domains/custom/${domain}`);
  expect(
    await api("POST", `/${a}/domains/custom`, {
      body: { domain, zoneId, enabled: true },
    }),
  ).toEqual(attached);

  await api("DELETE", `/${a}/domains/custom/${domain}`);
  expect(
    await api("POST", `/${b}/domains/custom`, {
      body: { domain, zoneId, enabled: true },
    }),
  ).toEqual(attached);
  expect((await api("GET", `/${b}/domains/custom/${domain}`)).status).toBe(200);
});

test("a bucket with a custom domain can be deleted and the domain can then be attached to another bucket at once", async () => {
  const a = await makeBucket("cd-bdel");
  buckets.push(a);
  const b = await makeBucket("cd-bdel");
  buckets.push(b);
  const domain = domainName("bdel");

  await api("POST", `/${a}/domains/custom`, {
    body: { domain, zoneId, enabled: true },
  });
  expect(await api("DELETE", `/${a}`)).toEqual(ok({}));

  expect(
    await api("POST", `/${b}/domains/custom`, {
      body: { domain, zoneId, enabled: true },
    }),
  ).toEqual(ok({ domain, enabled: true, zoneId }));
});
