import { test, expect, afterAll } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import type { CustomDomainMinTLS } from "../../../../blueprints/cloudflare/r2/custom-domain.ts";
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

const notWellFormed = {
  kind: "invalid input",
  code: "10040",
  status: 400,
  message: "The JSON you provided was not well formed.",
  callMayHaveApplied: false,
};

type Item = { account_id: string; bucket_name: string; domain: string };

// The GET result without `status`, which changes while the certificate is issued.
async function stored(item: Item) {
  const { status, ...rest } = (await r2.getCustomDomain(item)).result;
  return rest;
}

async function attach(label: string): Promise<Item> {
  const bucket = await makeBucket(label);
  buckets.push(bucket);
  const domain = domainName(label);
  const item = { account_id: accountId, bucket_name: bucket, domain };
  await r2.createCustomDomain({ ...item, zoneId, enabled: true });
  return item;
}

// Sends a minTLS that the types refuse. The client sends `minTLS` as it is
// given, and returns the error that the PUT failed with.
const rawPut = async (item: Item, body: { minTLS: unknown }) =>
  failure(r2.updateCustomDomain({ ...item, ...body } as never));

test("a PUT accepts and stores each minTLS from 1.0 to 1.3", async () => {
  const item = await attach("cd-tls-ok");
  const { domain } = item;

  for (const minTLS of ["1.0", "1.1", "1.2", "1.3"] as CustomDomainMinTLS[]) {
    expect(await r2.updateCustomDomain({ ...item, minTLS })).toEqual(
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
  await r2.updateCustomDomain({ ...item, minTLS: "1.2" });

  for (const minTLS of ["1.4", "TLSv1.2", 1.2, "", "default", null]) {
    expectError(
      await rawPut(item, { minTLS }),
      CloudflareInvalidInputError,
      notWellFormed,
    );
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
    await r2.createCustomDomain({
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
    expectError(
      await failure(
        r2.createCustomDomain({
          ...input,
          domain: refused,
          zoneId,
          enabled: true,
          minTLS,
        } as never),
      ),
      CloudflareInvalidInputError,
      notWellFormed,
    );
  }
  expect(
    (await failure(r2.getCustomDomain({ ...input, domain: refused }))).status,
  ).toBe(404);
});

test("a stored minTLS can't be removed with a PUT, only by detaching and attaching the domain again", async () => {
  const item = await attach("cd-tls-unset");
  const { domain } = item;
  await r2.updateCustomDomain({ ...item, minTLS: "1.2" });

  for (const minTLS of [null, ""]) {
    expectError(
      await rawPut(item, { minTLS }),
      CloudflareInvalidInputError,
      notWellFormed,
    );
  }
  // Each call below throws unless the answer is a 2xx.
  await r2.updateCustomDomain(item);
  expect((await stored(item)).minTLS).toBe("1.2");

  await r2.deleteCustomDomain(item);
  await r2.createCustomDomain({ ...item, zoneId, enabled: true });
  expect(await stored(item)).toEqual({
    domain,
    zoneId,
    zoneName,
    enabled: true,
  });
});
