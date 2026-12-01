import { test, expect, afterAll } from "vitest";
import {
  api,
  deleteBucketAndDomains,
  domainName,
  makeBucket,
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

const internalError = {
  status: 500,
  body: {
    success: false,
    errors: [
      {
        code: 10001,
        message: "We encountered an internal error. Please try again.",
      },
    ],
    messages: [],
    result: null,
  },
};

const C1 = "ECDHE-RSA-AES128-GCM-SHA256";
const C2 = "ECDHE-ECDSA-AES128-GCM-SHA256";

function ok(result: unknown) {
  return {
    status: 200,
    body: { success: true, errors: [], messages: [], result },
  };
}

// The GET result without `status`, which changes while the certificate is issued.
async function stored(item: string) {
  const res = await api("GET", item);
  expect(res.status).toBe(200);
  const { status, ...rest } = res.body.result;
  return rest;
}

async function attach(label: string) {
  const bucket = await makeBucket(label);
  buckets.push(bucket);
  const domain = domainName(label);
  const path = `/${bucket}/domains/custom`;
  const res = await api("POST", path, {
    body: { domain, zoneId, enabled: true },
  });
  expect(res.status).toBe(200);
  return { domain, path, item: `${path}/${domain}` };
}

test("a PUT stores ciphers in the order given, and the GET drops duplicates and upper-cases names that the PUT result shows as sent", async () => {
  const { domain, item } = await attach("cd-ciph-ok");
  const base = { domain, zoneId, zoneName, minTLS: "1.2", enabled: true };

  expect(
    await api("PUT", item, { body: { minTLS: "1.2", ciphers: [C1, C2] } }),
  ).toEqual(ok({ domain, minTLS: "1.2", ciphers: [C1, C2], enabled: true }));
  expect(await stored(item)).toEqual({ ...base, ciphers: [C1, C2] });

  expect(await api("PUT", item, { body: { ciphers: [C2, C1, C1] } })).toEqual(
    ok({ domain, ciphers: [C2, C1, C1], enabled: true }),
  );
  expect(await stored(item)).toEqual({ ...base, ciphers: [C2, C1] });

  const lower = C1.toLowerCase();
  expect(await api("PUT", item, { body: { ciphers: [lower] } })).toEqual(
    ok({ domain, ciphers: [lower], enabled: true }),
  );
  expect(await stored(item)).toEqual({ ...base, ciphers: [C1] });
});

test("a PUT with an empty ciphers list removes the list, and a null or non-array ciphers is refused with 400", async () => {
  const { domain, item } = await attach("cd-ciph-empty");
  await api("PUT", item, { body: { minTLS: "1.2", ciphers: [C1] } });

  for (const ciphers of [null, C1, [1]]) {
    expect(await api("PUT", item, { body: { ciphers } })).toEqual(
      notWellFormed,
    );
  }
  expect((await stored(item)).ciphers).toEqual([C1]);

  expect(await api("PUT", item, { body: { ciphers: [] } })).toEqual(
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
  await api("PUT", item, { body: { minTLS: "1.2", ciphers: [C1] } });

  for (const ciphers of [
    ["NOT-A-CIPHER"],
    [C1, "NOT-A-CIPHER"],
    ["TLS_AES_128_GCM_SHA256"],
  ]) {
    for (let attempt = 0; attempt < 3; attempt++) {
      expect(await api("PUT", item, { body: { ciphers } })).toEqual(
        internalError,
      );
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
  await api("PUT", item, { body: { minTLS: "1.2", ciphers: [C1] } });

  for (let attempt = 0; attempt < 3; attempt++) {
    expect(
      await api("PUT", item, { body: { minTLS: "1.3", ciphers: [C1] } }),
    ).toEqual(internalError);
  }
  expect((await stored(item)).minTLS).toBe("1.2");

  await api("PUT", item, { body: { minTLS: "1.3" } });
  for (let attempt = 0; attempt < 3; attempt++) {
    expect(await api("PUT", item, { body: { ciphers: [C1] } })).toEqual(
      internalError,
    );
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
  const path = `/${bucket}/domains/custom`;

  const domain = domainName("cd-ciph-post");
  expect(
    await api("POST", path, {
      body: { domain, zoneId, enabled: true, minTLS: "1.2", ciphers: [C1] },
    }),
  ).toEqual(
    ok({ domain, minTLS: "1.2", ciphers: [C1], enabled: true, zoneId }),
  );
  expect(await stored(`${path}/${domain}`)).toEqual({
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
    await api("POST", path, {
      body: {
        domain: refused,
        zoneId,
        enabled: true,
        minTLS: "1.3",
        ciphers: [C1],
      },
    }),
  ).toEqual(notWellFormed);
  expect((await api("GET", `${path}/${refused}`)).status).toBe(404);
});

test("a POST with an unknown or TLS 1.3 cipher name fails with 500 on every attempt and attaches nothing", async () => {
  const bucket = await makeBucket("cd-ciph-pbad");
  buckets.push(bucket);
  const path = `/${bucket}/domains/custom`;
  const domain = domainName("cd-ciph-pbad");

  for (const ciphers of [
    ["NOT-A-CIPHER"],
    [C1, "NOT-A-CIPHER"],
    ["TLS_AES_128_GCM_SHA256"],
  ]) {
    for (let attempt = 0; attempt < 3; attempt++) {
      expect(
        await api("POST", path, {
          body: { domain, zoneId, enabled: true, minTLS: "1.2", ciphers },
        }),
      ).toEqual(internalError);
    }
  }
  expect((await api("GET", path)).body.result.domains).toEqual([]);
});

test("a POST with a null or non-array ciphers is refused with 400 and attaches nothing", async () => {
  const bucket = await makeBucket("cd-ciph-ptype");
  buckets.push(bucket);
  const path = `/${bucket}/domains/custom`;
  const domain = domainName("cd-ciph-ptype");

  for (const ciphers of [null, C1, [1]]) {
    expect(
      await api("POST", path, {
        body: { domain, zoneId, enabled: true, minTLS: "1.2", ciphers },
      }),
    ).toEqual(notWellFormed);
  }
  expect((await api("GET", path)).body.result.domains).toEqual([]);
});

test("an empty ciphers list is accepted with minTLS 1.3 by POST and PUT", async () => {
  const bucket = await makeBucket("cd-ciph-13e");
  buckets.push(bucket);
  const path = `/${bucket}/domains/custom`;
  const domain = domainName("cd-ciph-13e");
  const item = `${path}/${domain}`;

  const created = await api("POST", path, {
    body: { domain, zoneId, enabled: true, minTLS: "1.3", ciphers: [] },
  });
  expect(created.status).toBe(200);

  expect(
    await api("PUT", item, { body: { minTLS: "1.3", ciphers: [] } }),
  ).toEqual(ok({ domain, minTLS: "1.3", ciphers: [], enabled: true }));
  expect(await api("PUT", item, { body: { ciphers: [] } })).toEqual(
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
