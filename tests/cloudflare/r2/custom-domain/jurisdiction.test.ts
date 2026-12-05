import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, afterAll } from "vitest";
import { matchError } from "@notation/blueprints-core";
import type { BucketJurisdiction } from "../../../../blueprints/cloudflare/r2/bucket.ts";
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

test("the custom domains of an eu bucket are reached only with the eu header", async () => {
  const bucket = await makeBucket("cdom-eu", "eu");
  buckets.push([bucket, "eu"]);
  const domain = domainName("eu");
  const body = { domain, zoneId, enabled: true };

  expect(
    matchError(
      await failure(r2.createCustomDomain({ ...on(bucket), ...body })),
      r2.createCustomDomain,
    ),
  ).toEqual(noSuchBucket);
  expect(await r2.createCustomDomain({ ...onEu(bucket), ...body })).toEqual(
    ok({ domain, enabled: true, zoneId }),
  );

  const listed = {
    domain,
    status: {
      ssl: expect.stringMatching(/^(initializing|pending)$/),
      ownership: "pending",
    },
    zoneId,
    zoneName,
    enabled: true,
  };
  expect(
    matchError(
      await failure(r2.listCustomDomains(on(bucket))),
      r2.listCustomDomains,
    ),
  ).toEqual(noSuchBucket);
  expect(await r2.listCustomDomains(onEu(bucket))).toEqual(
    ok({ domains: [listed] }),
  );
  expect(
    matchError(
      await failure(r2.getCustomDomain({ ...on(bucket), domain })),
      r2.getCustomDomain,
    ),
  ).toEqual(noSuchBucket);
  expect(await r2.getCustomDomain({ ...onEu(bucket), domain })).toEqual(
    ok(listed),
  );

  expect(
    matchError(
      await failure(
        r2.updateCustomDomain({ ...on(bucket), domain, enabled: false }),
      ),
      r2.updateCustomDomain,
    ),
  ).toEqual(noSuchBucket);
  expect(
    await r2.updateCustomDomain({ ...onEu(bucket), domain, enabled: false }),
  ).toEqual(ok({ domain, enabled: false }));

  expect(
    matchError(
      await failure(r2.deleteCustomDomain({ ...on(bucket), domain })),
      r2.deleteCustomDomain,
    ),
  ).toEqual(noSuchBucket);
  expect(await r2.deleteCustomDomain({ ...onEu(bucket), domain })).toEqual(
    ok({ domain }),
  );
  expect(await r2.listCustomDomains(onEu(bucket))).toEqual(ok({ domains: [] }));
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
  ).toEqual(ok({ domain: defaultDomain, enabled: true, zoneId }));

  expect(await r2.listCustomDomains(onEu(bucket))).toEqual(ok({ domains: [] }));
  expect(
    matchError(
      await failure(
        r2.getCustomDomain({ ...onEu(bucket), domain: defaultDomain }),
      ),
      r2.getCustomDomain,
    ),
  ).toEqual({
    kind: "not found",
    code: "10053",
    status: 404,
    message: "Domain not found.",
  });
  const defaultList = await r2.listCustomDomains(on(bucket));
  expect(defaultList.result.domains.map((d) => d.domain)).toEqual([
    defaultDomain,
  ]);
});

// The check that a domain is attached once covers one jurisdiction only.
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
  ).toEqual(ok({ domain, enabled: true, zoneId }));
  expect(
    await r2.createCustomDomain({
      ...on(defaultBucket),
      domain,
      zoneId,
      enabled: true,
    }),
  ).toEqual(ok({ domain, enabled: true, zoneId }));

  let euStatus: unknown;
  const start = Date.now();
  while (Date.now() - start < 300_000) {
    const res = await r2.getCustomDomain({ ...onEu(euBucket), domain });
    euStatus = res.result.status;
    if (res.result.status.ssl === "unknown") break;
    await sleep(5000);
  }
  expect(euStatus).toEqual({ ssl: "unknown", ownership: "unknown" });

  const defaultItem = await r2.getCustomDomain({
    ...on(defaultBucket),
    domain,
  });
  expect(defaultItem.result.status.ssl).not.toBe("unknown");

  // The eu attachment is still listed, so the domain can't be attached to it again.
  expect(
    matchError(
      await failure(
        r2.createCustomDomain({
          ...onEu(euBucket),
          domain,
          zoneId,
          enabled: true,
        }),
      ),
      r2.createCustomDomain,
    ),
  ).toEqual({
    kind: "already exists",
    code: "10052",
    status: 409,
    message: "Domain already in use.",
    callMayHaveApplied: false,
  });
});
