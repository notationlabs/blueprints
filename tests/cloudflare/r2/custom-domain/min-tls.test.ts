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
  const { status, ...rest } = await r2.getCustomDomain(item);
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
