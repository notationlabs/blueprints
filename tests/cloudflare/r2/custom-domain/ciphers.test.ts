import { test, expect, afterAll } from "vitest";
import { matchError } from "@notation/blueprints-core";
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

// POST and PUT list both errors with the same entry.
const notWellFormed = {
  kind: "invalid input",
  code: "10040",
  status: 400,
  message: "The JSON you provided was not well formed.",
  callMayHaveApplied: false,
};
const internalError = {
  kind: "invalid input",
  code: "10001",
  status: 500,
  message: "We encountered an internal error. Please try again.",
  callMayHaveApplied: false,
};
const domainNotFound = {
  kind: "not found",
  code: "10053",
  status: 404,
  message: "Domain not found.",
};

const C1 = "ECDHE-RSA-AES128-GCM-SHA256";
const C2 = "ECDHE-ECDSA-AES128-GCM-SHA256";

type Item = { account_id: string; bucket_name: string; domain: string };

// Sends a body that the types refuse, such as a `ciphers` that isn't a list.
// The client sends each member as it is given.
const putRaw = (item: Item, body: object) =>
  r2.updateCustomDomain({ ...item, ...body } as never);
const postRaw = (bucket: string, body: object) =>
  r2.createCustomDomain({
    account_id: accountId,
    bucket_name: bucket,
    ...body,
  } as never);

// The error of PUT's blueprint that the call failed with.
const updateError = async (promise: Promise<unknown>) =>
  matchError(await failure(promise), r2.updateCustomDomain);
// The error of POST's blueprint that the call failed with.
const createError = async (promise: Promise<unknown>) =>
  matchError(await failure(promise), r2.createCustomDomain);

// The GET result without `status`, which changes while the certificate is issued.
async function stored(item: Item) {
  const { status, ...rest } = (await r2.getCustomDomain(item)).result;
  return rest;
}

async function attach(label: string) {
  const bucket = await makeBucket(label);
  buckets.push(bucket);
  const domain = domainName(label);
  const item = { account_id: accountId, bucket_name: bucket, domain };
  await r2.createCustomDomain({ ...item, zoneId, enabled: true });
  return { domain, item };
}

test("a PUT stores ciphers in the order given, and the GET drops duplicates and upper-cases names that the PUT result shows as sent", async () => {
  const { domain, item } = await attach("cd-ciph-ok");
  const base = { domain, zoneId, zoneName, minTLS: "1.2", enabled: true };

  expect(
    await r2.updateCustomDomain({ ...item, minTLS: "1.2", ciphers: [C1, C2] }),
  ).toEqual(ok({ domain, minTLS: "1.2", ciphers: [C1, C2], enabled: true }));
  expect(await stored(item)).toEqual({ ...base, ciphers: [C1, C2] });

  expect(
    await r2.updateCustomDomain({ ...item, ciphers: [C2, C1, C1] }),
  ).toEqual(ok({ domain, ciphers: [C2, C1, C1], enabled: true }));
  expect(await stored(item)).toEqual({ ...base, ciphers: [C2, C1] });

  const lower = C1.toLowerCase();
  expect(await r2.updateCustomDomain({ ...item, ciphers: [lower] })).toEqual(
    ok({ domain, ciphers: [lower], enabled: true }),
  );
  expect(await stored(item)).toEqual({ ...base, ciphers: [C1] });
});

test("a PUT with an empty ciphers list removes the list, and a null or non-array ciphers is refused with 400", async () => {
  const { domain, item } = await attach("cd-ciph-empty");
  await r2.updateCustomDomain({ ...item, minTLS: "1.2", ciphers: [C1] });

  for (const ciphers of [null, C1, [1]]) {
    expect(await updateError(putRaw(item, { ciphers }))).toEqual(notWellFormed);
  }
  expect((await stored(item)).ciphers).toEqual([C1]);

  expect(await r2.updateCustomDomain({ ...item, ciphers: [] })).toEqual(
    ok({ domain, ciphers: [], enabled: true }),
  );
  expect(await stored(item)).toEqual({
    domain,
    zoneId,
    zoneName,
    minTLS: "1.2",
    enabled: true,
  });
});

test("a PUT with an unknown or TLS 1.3 cipher name fails with 500 on every attempt and changes nothing", async () => {
  const { domain, item } = await attach("cd-ciph-bad");
  await r2.updateCustomDomain({ ...item, minTLS: "1.2", ciphers: [C1] });

  for (const ciphers of [
    ["NOT-A-CIPHER"],
    [C1, "NOT-A-CIPHER"],
    ["TLS_AES_128_GCM_SHA256"],
  ]) {
    for (let attempt = 0; attempt < 3; attempt++) {
      expect(
        await updateError(r2.updateCustomDomain({ ...item, ciphers })),
      ).toEqual(internalError);
    }
  }
  expect(await stored(item)).toEqual({
    domain,
    zoneId,
    zoneName,
    minTLS: "1.2",
    ciphers: [C1],
    enabled: true,
  });
});

test("a PUT of ciphers with minTLS 1.3, sent or stored, fails with 500 on every attempt and changes nothing", async () => {
  const { domain, item } = await attach("cd-ciph-13");
  await r2.updateCustomDomain({ ...item, minTLS: "1.2", ciphers: [C1] });

  for (let attempt = 0; attempt < 3; attempt++) {
    expect(
      await updateError(
        r2.updateCustomDomain({ ...item, minTLS: "1.3", ciphers: [C1] }),
      ),
    ).toEqual(internalError);
  }
  expect((await stored(item)).minTLS).toBe("1.2");

  await r2.updateCustomDomain({ ...item, minTLS: "1.3" });
  for (let attempt = 0; attempt < 3; attempt++) {
    expect(
      await updateError(r2.updateCustomDomain({ ...item, ciphers: [C1] })),
    ).toEqual(internalError);
  }
  expect(await stored(item)).toEqual({
    domain,
    zoneId,
    zoneName,
    minTLS: "1.3",
    enabled: true,
  });
});

test("a POST stores ciphers, and refuses ciphers with minTLS 1.3 with 400", async () => {
  const bucket = await makeBucket("cd-ciph-post");
  buckets.push(bucket);
  const on = { account_id: accountId, bucket_name: bucket };

  const domain = domainName("cd-ciph-post");
  expect(
    await r2.createCustomDomain({
      ...on,
      domain,
      zoneId,
      enabled: true,
      minTLS: "1.2",
      ciphers: [C1],
    }),
  ).toEqual(
    ok({ domain, minTLS: "1.2", ciphers: [C1], enabled: true, zoneId }),
  );
  expect(await stored({ ...on, domain })).toEqual({
    domain,
    zoneId,
    zoneName,
    minTLS: "1.2",
    ciphers: [C1],
    enabled: true,
  });

  // The same combination that a PUT fails with 500 is refused here with 400.
  const refused = domainName("cd-ciph-post");
  expect(
    await createError(
      r2.createCustomDomain({
        ...on,
        domain: refused,
        zoneId,
        enabled: true,
        minTLS: "1.3",
        ciphers: [C1],
      }),
    ),
  ).toEqual(notWellFormed);
  expect(
    matchError(
      await failure(r2.getCustomDomain({ ...on, domain: refused })),
      r2.getCustomDomain,
    ),
  ).toEqual(domainNotFound);
});

test("a POST with an unknown or TLS 1.3 cipher name fails with 500 on every attempt and attaches nothing", async () => {
  const bucket = await makeBucket("cd-ciph-pbad");
  buckets.push(bucket);
  const on = { account_id: accountId, bucket_name: bucket };
  const domain = domainName("cd-ciph-pbad");

  for (const ciphers of [
    ["NOT-A-CIPHER"],
    [C1, "NOT-A-CIPHER"],
    ["TLS_AES_128_GCM_SHA256"],
  ]) {
    for (let attempt = 0; attempt < 3; attempt++) {
      expect(
        await createError(
          r2.createCustomDomain({
            ...on,
            domain,
            zoneId,
            enabled: true,
            minTLS: "1.2",
            ciphers,
          }),
        ),
      ).toEqual(internalError);
    }
  }
  expect((await r2.listCustomDomains(on)).result.domains).toEqual([]);
});

test("a POST with a null or non-array ciphers is refused with 400 and attaches nothing", async () => {
  const bucket = await makeBucket("cd-ciph-ptype");
  buckets.push(bucket);
  const domain = domainName("cd-ciph-ptype");

  for (const ciphers of [null, C1, [1]]) {
    expect(
      await createError(
        postRaw(bucket, {
          domain,
          zoneId,
          enabled: true,
          minTLS: "1.2",
          ciphers,
        }),
      ),
    ).toEqual(notWellFormed);
  }
  expect(
    (await r2.listCustomDomains({ account_id: accountId, bucket_name: bucket }))
      .result.domains,
  ).toEqual([]);
});

test("an empty ciphers list is accepted with minTLS 1.3 by POST and PUT", async () => {
  const bucket = await makeBucket("cd-ciph-13e");
  buckets.push(bucket);
  const domain = domainName("cd-ciph-13e");
  const item = { account_id: accountId, bucket_name: bucket, domain };

  await r2.createCustomDomain({
    ...item,
    zoneId,
    enabled: true,
    minTLS: "1.3",
    ciphers: [],
  });

  expect(
    await r2.updateCustomDomain({ ...item, minTLS: "1.3", ciphers: [] }),
  ).toEqual(ok({ domain, minTLS: "1.3", ciphers: [], enabled: true }));
  expect(await r2.updateCustomDomain({ ...item, ciphers: [] })).toEqual(
    ok({ domain, ciphers: [], enabled: true }),
  );
  expect(await stored(item)).toEqual({
    domain,
    zoneId,
    zoneName,
    minTLS: "1.3",
    enabled: true,
  });
});
