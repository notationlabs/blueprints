import { test, expect, afterAll } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import { listCustomDomains } from "../../../../blueprints/cloudflare/r2/custom-domain.ts";
import {
  accountId,
  deleteBucketAndDomains,
  domainName,
  failure,
  makeBucket,
  zoneId,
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

// The bodies leave out members, or send types, that the generated function's
// input doesn't allow.
const postRaw = (bucket: string, body: unknown) =>
  call("POST /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom", {
    path: { account_id: accountId, bucket_name: bucket },
    body,
  });

// The API model lists `enabled` as required. Its description, and the
// Terraform docs, say an undefined `enabled` enables the domain.
test("a POST without enabled is refused with 400 code 10040 and attaches nothing", async () => {
  const name = await makeBucket("cd-noen");
  buckets.push(name);
  const domain = domainName("noen");

  expect(await failure(postRaw(name, { domain, zoneId }))).toEqual(
    notWellFormed,
  );

  const list = await listCustomDomains({
    account_id: accountId,
    bucket_name: name,
  });
  expect(list.result).toEqual({ domains: [] });
});

test("a POST without domain or zoneId, or with a wrongly typed domain, zoneId or enabled, is refused with 400 code 10040 and attaches nothing", async () => {
  const name = await makeBucket("cd-bad");
  buckets.push(name);

  const bodies = [
    { zoneId, enabled: true },
    { domain: domainName("nozone"), enabled: true },
    { domain: 123, zoneId, enabled: true },
    { domain: domainName("zonenum"), zoneId: 123, enabled: true },
    { domain: domainName("enstr"), zoneId, enabled: "yes" },
  ];
  for (const body of bodies) {
    expect(await failure(postRaw(name, body))).toEqual(notWellFormed);
  }

  const list = await listCustomDomains({
    account_id: accountId,
    bucket_name: name,
  });
  expect(list.result).toEqual({ domains: [] });
});
