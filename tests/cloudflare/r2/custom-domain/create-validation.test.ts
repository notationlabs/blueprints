import { test, expect, afterAll } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  deleteBucketAndDomains,
  domainName,
  failure,
  makeBucket,
  r2,
  zoneId,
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

// The bodies leave out members, or send types, that the client's input
// doesn't allow. The client sends each member as it is given.
const postRaw = (bucket: string, body: object) =>
  r2.createCustomDomain({
    account_id: accountId,
    bucket_name: bucket,
    ...body,
  } as never);

// Asserts that a POST failed with the entry `notWellFormed`.
const expectNotWellFormed = async (promise: Promise<unknown>) =>
  expectError(
    await failure(promise),
    CloudflareInvalidInputError,
    notWellFormed,
  );

// The API model lists `enabled` as required. Its description, and the
// Terraform docs, say an undefined `enabled` enables the domain.
test("a POST without enabled is refused with 400 code 10040 and attaches nothing", async () => {
  const name = await makeBucket("cd-noen");
  buckets.push(name);
  const domain = domainName("noen");

  await expectNotWellFormed(postRaw(name, { domain, zoneId }));

  const list = await r2.listCustomDomains({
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
    await expectNotWellFormed(postRaw(name, body));
  }

  const list = await r2.listCustomDomains({
    account_id: accountId,
    bucket_name: name,
  });
  expect(list.result).toEqual({ domains: [] });
});
