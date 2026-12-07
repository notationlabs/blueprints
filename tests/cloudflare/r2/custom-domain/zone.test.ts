import { randomBytes } from "node:crypto";
import { test, expect, afterAll } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  deleteBucketAndDomains,
  domainName,
  makeBucket,
  ok,
  otherZoneId,
  r2,
  settle,
  zoneId,
} from "./helpers";

const buckets: string[] = [];

afterAll(async () => {
  for (const name of buckets) await deleteBucketAndDomains(name);
});

const zoneNotFound = {
  kind: "invalid input",
  code: "10057",
  status: 400,
  message:
    "The zone for this domain was not found or has not finished being added to Cloudflare. Finish adding the zone, then try again.",
  callMayHaveApplied: false,
};
const zoneIdNotValid = {
  kind: "invalid input",
  code: "10051",
  status: 400,
  message: "The specified zone id is not valid.",
  callMayHaveApplied: false,
};
const formatInvalid = {
  kind: "invalid input",
  code: "10074",
  status: 400,
  message: "Domain format is invalid.",
  callMayHaveApplied: false,
};

// Posts a domain that the test expects to be refused, and returns the error
// that the POST failed with. If the API accepts it, the domain
// is removed at once and the test fails.
async function attachRefused(
  bucket: string,
  body: { domain: string; zoneId: string; enabled: boolean },
) {
  const input = { account_id: accountId, bucket_name: bucket };
  const res = await settle(r2.createCustomDomain({ ...input, ...body }));
  if (res.ok) {
    await r2.deleteCustomDomain({ ...input, domain: res.body.result.domain });
    throw new Error(`${body.domain} was accepted: ${JSON.stringify(res)}`);
  }
  return res.error;
}

async function expectNoDomains(bucket: string): Promise<void> {
  expect(
    await r2.listCustomDomains({ account_id: accountId, bucket_name: bucket }),
  ).toEqual(ok({ domains: [] }));
}

test("a zone id that doesn't exist is refused with 400 and code 10057", async () => {
  const bucket = await makeBucket("cdom-zone");
  buckets.push(bucket);
  const res = await attachRefused(bucket, {
    domain: domainName("nozone"),
    zoneId: randomBytes(16).toString("hex"),
    enabled: true,
  });
  expectError(res, CloudflareInvalidInputError, zoneNotFound);
  await expectNoDomains(bucket);
});

test("a zone id of another zone in the account is refused with 400 and code 10051", async () => {
  const bucket = await makeBucket("cdom-zone");
  buckets.push(bucket);
  const res = await attachRefused(bucket, {
    domain: domainName("otherzone"),
    zoneId: otherZoneId,
    enabled: true,
  });
  expectError(res, CloudflareInvalidInputError, zoneIdNotValid);
  await expectNoDomains(bucket);
});

test("a domain outside the zone is refused with 400 and code 10051", async () => {
  const bucket = await makeBucket("cdom-zone");
  buckets.push(bucket);
  const res = await attachRefused(bucket, {
    domain: domainName("outside", "example.com"),
    zoneId,
    enabled: true,
  });
  expectError(res, CloudflareInvalidInputError, zoneIdNotValid);
  await expectNoDomains(bucket);
});

test("an empty domain and a domain with a space are refused with 400 and code 10074", async () => {
  const bucket = await makeBucket("cdom-zone");
  buckets.push(bucket);
  expectError(
    await attachRefused(bucket, { domain: "", zoneId, enabled: true }),
    CloudflareInvalidInputError,
    formatInvalid,
  );
  const [label, ...rest] = domainName("space").split(".");
  expectError(
    await attachRefused(bucket, {
      domain: [`${label} x`, ...rest].join("."),
      zoneId,
      enabled: true,
    }),
    CloudflareInvalidInputError,
    formatInvalid,
  );
  await expectNoDomains(bucket);
});

test("a domain with a trailing dot is refused as outside the zone", async () => {
  const bucket = await makeBucket("cdom-zone");
  buckets.push(bucket);
  const res = await attachRefused(bucket, {
    domain: `${domainName("dot")}.`,
    zoneId,
    enabled: true,
  });
  expectError(res, CloudflareInvalidInputError, zoneIdNotValid);
  await expectNoDomains(bucket);
});

test("a domain three labels below the zone is accepted", async () => {
  const bucket = await makeBucket("cdom-zone");
  buckets.push(bucket);
  const input = { account_id: accountId, bucket_name: bucket };
  const domain = `a.b.${domainName("deep")}`;
  const res = await settle(
    r2.createCustomDomain({ ...input, domain, zoneId, enabled: true }),
  );
  try {
    expect(res).toEqual({
      ok: true,
      body: ok({ domain, enabled: true, zoneId }),
    });
  } finally {
    if (res.ok) {
      expect(await r2.deleteCustomDomain({ ...input, domain })).toEqual(
        ok({ domain }),
      );
    }
  }
});

test("a wildcard domain fails with 500 and code 10001 on every attempt and is not attached", async () => {
  const bucket = await makeBucket("cdom-zone");
  buckets.push(bucket);
  const domain = `*.${domainName("wild")}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await attachRefused(bucket, { domain, zoneId, enabled: true });
    expectError(res, CloudflareInvalidInputError, {
      kind: "invalid input",
      code: "10001",
      status: 500,
      message: "We encountered an internal error. Please try again.",
      callMayHaveApplied: false,
    });
  }
  await expectNoDomains(bucket);
});
