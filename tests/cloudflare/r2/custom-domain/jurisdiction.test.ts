import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, afterAll } from "vitest";
import {
  CloudflareAlreadyExistsError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import type { BucketJurisdiction } from "../../../../blueprints/cloudflare/r2/bucket.ts";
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

const buckets: [string, BucketJurisdiction][] = [];

afterAll(async () => {
  for (const [name, jurisdiction] of buckets) {
    await deleteBucketAndDomains(name, jurisdiction);
  }
});

const noSuchBucket = {
  kind: "not found",
  code: "10006",
  status: 404,
  message: "The specified bucket does not exist.",
};

const on = (bucket_name: string) => ({ account_id: accountId, bucket_name });
const onEu = (bucket_name: string) => ({
  ...on(bucket_name),
  "cf-r2-jurisdiction": "eu" as const,
});

test("a default bucket and an eu bucket of the same name list only their own custom domains", async () => {
  const bucket = await makeBucket("cdom-twin", "eu");
  buckets.push([bucket, "eu"]);
  await r2.createBucket({ account_id: accountId, name: bucket });
  buckets.push([bucket, "default"]);

  const defaultDomain = domainName("twin-default");
  expect(
    await r2.createCustomDomain({
      ...on(bucket),
      domain: defaultDomain,
      zoneId,
      enabled: true,
    }),
  ).toEqual({ domain: defaultDomain, enabled: true, zoneId });

  expect(await r2.listCustomDomains(onEu(bucket))).toEqual({ domains: [] });
  expectError(
    await failure(
      r2.getCustomDomain({ ...onEu(bucket), domain: defaultDomain }),
    ),
    CloudflareNotFoundError,
    {
      kind: "not found",
      code: "10053",
      status: 404,
      message: "Domain not found.",
    },
  );
  const defaultList = await r2.listCustomDomains(on(bucket));
  expect(defaultList.domains.map((d) => d.domain)).toEqual([defaultDomain]);
});

test("a domain attached to an eu bucket can also be attached to a default bucket, and the eu attachment's status becomes unknown", async () => {
  const euBucket = await makeBucket("cdom-xj-eu", "eu");
  buckets.push([euBucket, "eu"]);
  const defaultBucket = await makeBucket("cdom-xj");
  buckets.push([defaultBucket, "default"]);
  const domain = domainName("xj");

  expect(
    await r2.createCustomDomain({
      ...onEu(euBucket),
      domain,
      zoneId,
      enabled: true,
    }),
  ).toEqual({ domain, enabled: true, zoneId });
  expect(
    await r2.createCustomDomain({
      ...on(defaultBucket),
      domain,
      zoneId,
      enabled: true,
    }),
  ).toEqual({ domain, enabled: true, zoneId });

  let euStatus: unknown;
  const start = Date.now();
  while (Date.now() - start < 300_000) {
    const res = await r2.getCustomDomain({ ...onEu(euBucket), domain });
    euStatus = res.status;
    if (res.status.ssl === "unknown") break;
    await sleep(5000);
  }
  expect(euStatus).toEqual({ ssl: "unknown", ownership: "unknown" });

  const defaultItem = await r2.getCustomDomain({
    ...on(defaultBucket),
    domain,
  });
  expect(defaultItem.status.ssl).not.toBe("unknown");

  // The eu attachment is still listed, so the domain can't be attached to it again.
  expectError(
    await failure(
      r2.createCustomDomain({
        ...onEu(euBucket),
        domain,
        zoneId,
        enabled: true,
      }),
    ),
    CloudflareAlreadyExistsError,
    {
      kind: "already exists",
      code: "10052",
      status: 409,
      message: "Domain already in use.",
      callMayHaveApplied: false,
    },
  );
});
