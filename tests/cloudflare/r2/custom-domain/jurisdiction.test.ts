import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, afterAll } from "vitest";
import { createBucket } from "../../../../blueprints/cloudflare/r2/bucket.ts";
import {
  createCustomDomain,
  deleteCustomDomain,
  getCustomDomain,
  listCustomDomains,
  updateCustomDomain,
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
  type BucketJurisdiction,
} from "./helpers";

const buckets: [string, BucketJurisdiction][] = [];

afterAll(async () => {
  for (const [name, jurisdiction] of buckets) {
    await deleteBucketAndDomains(name, jurisdiction);
  }
});

const noSuchBucket = {
  status: 404,
  body: {
    success: false,
    errors: [{ code: 10006, message: "The specified bucket does not exist." }],
    messages: [],
    result: null,
  },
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

  expect(await failure(createCustomDomain({ ...on(bucket), ...body }))).toEqual(
    noSuchBucket,
  );
  expect(await createCustomDomain({ ...onEu(bucket), ...body })).toEqual(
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
  expect(await failure(listCustomDomains(on(bucket)))).toEqual(noSuchBucket);
  expect(await listCustomDomains(onEu(bucket))).toEqual(
    ok({ domains: [listed] }),
  );
  expect(await failure(getCustomDomain({ ...on(bucket), domain }))).toEqual(
    noSuchBucket,
  );
  expect(await getCustomDomain({ ...onEu(bucket), domain })).toEqual(
    ok(listed),
  );

  expect(
    await failure(
      updateCustomDomain({ ...on(bucket), domain, enabled: false }),
    ),
  ).toEqual(noSuchBucket);
  expect(
    await updateCustomDomain({ ...onEu(bucket), domain, enabled: false }),
  ).toEqual(ok({ domain, enabled: false }));

  expect(await failure(deleteCustomDomain({ ...on(bucket), domain }))).toEqual(
    noSuchBucket,
  );
  expect(await deleteCustomDomain({ ...onEu(bucket), domain })).toEqual(
    ok({ domain }),
  );
  expect(await listCustomDomains(onEu(bucket))).toEqual(ok({ domains: [] }));
});

test("a default bucket and an eu bucket of the same name list only their own custom domains", async () => {
  const bucket = await makeBucket("cdom-twin", "eu");
  buckets.push([bucket, "eu"]);
  await createBucket({ account_id: accountId, name: bucket });
  buckets.push([bucket, "default"]);

  const defaultDomain = domainName("twin-default");
  expect(
    await createCustomDomain({
      ...on(bucket),
      domain: defaultDomain,
      zoneId,
      enabled: true,
    }),
  ).toEqual(ok({ domain: defaultDomain, enabled: true, zoneId }));

  expect(await listCustomDomains(onEu(bucket))).toEqual(ok({ domains: [] }));
  expect(
    await failure(getCustomDomain({ ...onEu(bucket), domain: defaultDomain })),
  ).toEqual({
    status: 404,
    body: {
      success: false,
      errors: [{ code: 10053, message: "Domain not found." }],
      messages: [],
      result: null,
    },
  });
  const defaultList = await listCustomDomains(on(bucket));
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
    await createCustomDomain({
      ...onEu(euBucket),
      domain,
      zoneId,
      enabled: true,
    }),
  ).toEqual(ok({ domain, enabled: true, zoneId }));
  expect(
    await createCustomDomain({
      ...on(defaultBucket),
      domain,
      zoneId,
      enabled: true,
    }),
  ).toEqual(ok({ domain, enabled: true, zoneId }));

  let euStatus: unknown;
  const start = Date.now();
  while (Date.now() - start < 300_000) {
    const res = await getCustomDomain({ ...onEu(euBucket), domain });
    euStatus = res.result.status;
    if (res.result.status.ssl === "unknown") break;
    await sleep(5000);
  }
  expect(euStatus).toEqual({ ssl: "unknown", ownership: "unknown" });

  const defaultItem = await getCustomDomain({ ...on(defaultBucket), domain });
  expect(defaultItem.result.status.ssl).not.toBe("unknown");

  // The eu attachment is still listed, so the domain can't be attached to it again.
  expect(
    await failure(
      createCustomDomain({ ...onEu(euBucket), domain, zoneId, enabled: true }),
    ),
  ).toEqual({
    status: 409,
    body: {
      success: false,
      errors: [{ code: 10052, message: "Domain already in use." }],
      messages: [],
      result: null,
    },
  });
});
