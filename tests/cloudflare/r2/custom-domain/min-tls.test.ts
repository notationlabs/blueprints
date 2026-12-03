import { test, expect, afterAll } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  createCustomDomain,
  deleteCustomDomain,
  getCustomDomain,
  updateCustomDomain,
  type CustomDomainMinTLS,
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

const CUSTOM = "/accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom";

type Item = { account_id: string; bucket_name: string; domain: string };

// The GET result without `status`, which changes while the certificate is issued.
async function stored(item: Item) {
  const { status, ...rest } = (await getCustomDomain(item)).result;
  return rest;
}

async function attach(label: string): Promise<Item> {
  const bucket = await makeBucket(label);
  buckets.push(bucket);
  const domain = domainName(label);
  const item = { account_id: accountId, bucket_name: bucket, domain };
  await createCustomDomain({ ...item, zoneId, enabled: true });
  return item;
}

// A minTLS that the types refuse goes through the transport.
const rawPut = (item: Item, body: unknown) =>
  call(`PUT ${CUSTOM}/{domain}`, { path: item, body });

test("a PUT accepts and stores each minTLS from 1.0 to 1.3", async () => {
  const item = await attach("cd-tls-ok");
  const { domain } = item;

  for (const minTLS of ["1.0", "1.1", "1.2", "1.3"] as CustomDomainMinTLS[]) {
    expect(await updateCustomDomain({ ...item, minTLS })).toEqual(
      ok({ domain, minTLS, enabled: true }),
    );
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
  const item = await attach("cd-tls-bad");
  const { domain } = item;
  await updateCustomDomain({ ...item, minTLS: "1.2" });

  for (const minTLS of ["1.4", "TLSv1.2", 1.2, "", "default", null]) {
    expect(await failure(rawPut(item, { minTLS }))).toEqual(notWellFormed);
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
  const input = { account_id: accountId, bucket_name: bucket };

  const domain = domainName("cd-tls-post");
  expect(
    await createCustomDomain({
      ...input,
      domain,
      zoneId,
      enabled: true,
      minTLS: "1.3",
    }),
  ).toEqual(ok({ domain, minTLS: "1.3", enabled: true, zoneId }));
  expect(await stored({ ...input, domain })).toEqual({
    domain,
    zoneId,
    zoneName,
    minTLS: "1.3",
    enabled: true,
  });

  const refused = domainName("cd-tls-post");
  for (const minTLS of ["1.4", "TLSv1.2", 1.2, "", "default", null]) {
    expect(
      await failure(
        call(`POST ${CUSTOM}`, {
          path: input,
          body: { domain: refused, zoneId, enabled: true, minTLS },
        }),
      ),
    ).toEqual(notWellFormed);
  }
  expect(
    (await failure(getCustomDomain({ ...input, domain: refused }))).status,
  ).toBe(404);
});

test("a stored minTLS can't be removed with a PUT, only by detaching and attaching the domain again", async () => {
  const item = await attach("cd-tls-unset");
  const { domain } = item;
  await updateCustomDomain({ ...item, minTLS: "1.2" });

  for (const minTLS of [null, ""]) {
    expect(await failure(rawPut(item, { minTLS }))).toEqual(notWellFormed);
  }
  // Each call below throws unless the answer is a 2xx.
  await updateCustomDomain(item);
  expect((await stored(item)).minTLS).toBe("1.2");

  await deleteCustomDomain(item);
  await createCustomDomain({ ...item, zoneId, enabled: true });
  expect(await stored(item)).toEqual({
    domain,
    zoneId,
    zoneName,
    enabled: true,
  });
});
