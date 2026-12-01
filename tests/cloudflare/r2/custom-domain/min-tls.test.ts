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

const notWellFormed = {
  status: 400,
  body: {
    success: false,
    errors: [
      { code: 10040, message: "The JSON you provided was not well formed." },
    ],
    messages: [],
    result: null,
  },
};

// The GET result without `status`, which changes while the certificate is issued.
async function stored(item: string) {
  const res = await api("GET", item);
  expect(res.status).toBe(200);
  const { status, ...rest } = res.body.result;
  return rest;
}

async function attach(label: string) {
  const bucket = await makeBucket(label);
  buckets.push(bucket);
  const domain = domainName(label);
  const path = `/${bucket}/domains/custom`;
  const res = await api("POST", path, {
    body: { domain, zoneId, enabled: true },
  });
  expect(res.status).toBe(200);
  return { domain, path, item: `${path}/${domain}` };
}

test("a PUT accepts and stores each minTLS from 1.0 to 1.3", async () => {
  const { domain, item } = await attach("cd-tls-ok");

  for (const minTLS of ["1.0", "1.1", "1.2", "1.3"]) {
    expect(await api("PUT", item, { body: { minTLS } })).toEqual({
      status: 200,
      body: {
        success: true,
        errors: [],
        messages: [],
        result: { domain, minTLS, enabled: true },
      },
    });
    expect(await stored(item)).toEqual({
      domain,
      zoneId,
      zoneName,
      minTLS,
      enabled: true,
    });
  }
});

test("a PUT with a minTLS outside 1.0 to 1.3 is refused with 400 and changes nothing", async () => {
  const { domain, item } = await attach("cd-tls-bad");
  await api("PUT", item, { body: { minTLS: "1.2" } });

  for (const minTLS of ["1.4", "TLSv1.2", 1.2, "", "default", null]) {
    expect(await api("PUT", item, { body: { minTLS } })).toEqual(notWellFormed);
  }
  expect(await stored(item)).toEqual({
    domain,
    zoneId,
    zoneName,
    minTLS: "1.2",
    enabled: true,
  });
});

test("a POST accepts and stores minTLS, and refuses a minTLS outside 1.0 to 1.3 with 400", async () => {
  const bucket = await makeBucket("cd-tls-post");
  buckets.push(bucket);
  const path = `/${bucket}/domains/custom`;

  const domain = domainName("cd-tls-post");
  expect(
    await api("POST", path, {
      body: { domain, zoneId, enabled: true, minTLS: "1.3" },
    }),
  ).toEqual({
    status: 200,
    body: {
      success: true,
      errors: [],
      messages: [],
      result: { domain, minTLS: "1.3", enabled: true, zoneId },
    },
  });
  expect(await stored(`${path}/${domain}`)).toEqual({
    domain,
    zoneId,
    zoneName,
    minTLS: "1.3",
    enabled: true,
  });

  const refused = domainName("cd-tls-post");
  for (const minTLS of ["1.4", "TLSv1.2", 1.2, "", "default", null]) {
    expect(
      await api("POST", path, {
        body: { domain: refused, zoneId, enabled: true, minTLS },
      }),
    ).toEqual(notWellFormed);
  }
  expect((await api("GET", `${path}/${refused}`)).status).toBe(404);
});

test("a stored minTLS can't be removed with a PUT, only by detaching and attaching the domain again", async () => {
  const { domain, path, item } = await attach("cd-tls-unset");
  await api("PUT", item, { body: { minTLS: "1.2" } });

  for (const minTLS of [null, ""]) {
    expect(await api("PUT", item, { body: { minTLS } })).toEqual(notWellFormed);
  }
  expect((await api("PUT", item, { body: {} })).status).toBe(200);
  expect((await stored(item)).minTLS).toBe("1.2");

  expect((await api("DELETE", item)).status).toBe(200);
  const again = await api("POST", path, {
    body: { domain, zoneId, enabled: true },
  });
  expect(again.status).toBe(200);
  expect(await stored(item)).toEqual({
    domain,
    zoneId,
    zoneName,
    enabled: true,
  });
});
