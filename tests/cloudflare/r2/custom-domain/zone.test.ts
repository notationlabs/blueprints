import { randomBytes } from "node:crypto";
import { test, expect, afterAll } from "vitest";
import {
  api,
  deleteBucketAndDomains,
  domainName,
  makeBucket,
  otherZoneId,
  zoneId,
  type ApiResponse,
} from "./helpers";

const buckets: string[] = [];

afterAll(async () => {
  for (const name of buckets) await deleteBucketAndDomains(name);
});

function refusal(status: number, code: number, message: string) {
  return {
    status,
    body: {
      success: false,
      errors: [{ code, message }],
      messages: [],
      result: null,
    },
  };
}

const zoneNotFound = refusal(
  400,
  10057,
  "The zone for this domain was not found or has not finished being added to Cloudflare. Finish adding the zone, then try again.",
);
const zoneIdNotValid = refusal(
  400,
  10051,
  "The specified zone id is not valid.",
);
const formatInvalid = refusal(400, 10074, "Domain format is invalid.");

// Posts a domain that the test expects to be refused. If the API accepts it,
// the domain is removed at once and the test fails.
async function attachRefused(
  bucket: string,
  body: { domain: string; zoneId: string; enabled: boolean },
): Promise<ApiResponse> {
  const res = await api("POST", `/${bucket}/domains/custom`, { body });
  if (res.body.success) {
    await api(
      "DELETE",
      `/${bucket}/domains/custom/${encodeURIComponent(res.body.result.domain)}`,
    );
    throw new Error(`${body.domain} was accepted: ${JSON.stringify(res)}`);
  }
  return res;
}

async function expectNoDomains(bucket: string): Promise<void> {
  expect(await api("GET", `/${bucket}/domains/custom`)).toEqual({
    status: 200,
    body: { success: true, errors: [], messages: [], result: { domains: [] } },
  });
}

test("a zone id that doesn't exist is refused with 400 and code 10057", async () => {
  const bucket = await makeBucket("cdom-zone");
  buckets.push(bucket);
  const res = await attachRefused(bucket, {
    domain: domainName("nozone"),
    zoneId: randomBytes(16).toString("hex"),
    enabled: true,
  });
  expect(res).toEqual(zoneNotFound);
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
  expect(res).toEqual(zoneIdNotValid);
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
  expect(res).toEqual(zoneIdNotValid);
  await expectNoDomains(bucket);
});

test("an empty domain and a domain with a space are refused with 400 and code 10074", async () => {
  const bucket = await makeBucket("cdom-zone");
  buckets.push(bucket);
  expect(
    await attachRefused(bucket, { domain: "", zoneId, enabled: true }),
  ).toEqual(formatInvalid);
  const [label, ...rest] = domainName("space").split(".");
  expect(
    await attachRefused(bucket, {
      domain: [`${label} x`, ...rest].join("."),
      zoneId,
      enabled: true,
    }),
  ).toEqual(formatInvalid);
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
  expect(res).toEqual(zoneIdNotValid);
  await expectNoDomains(bucket);
});

test("a domain three labels below the zone is accepted", async () => {
  const bucket = await makeBucket("cdom-zone");
  buckets.push(bucket);
  const domain = `a.b.${domainName("deep")}`;
  const res = await api("POST", `/${bucket}/domains/custom`, {
    body: { domain, zoneId, enabled: true },
  });
  try {
    expect(res).toEqual({
      status: 200,
      body: {
        success: true,
        errors: [],
        messages: [],
        result: { domain, enabled: true, zoneId },
      },
    });
  } finally {
    if (res.body.success) {
      expect(
        await api("DELETE", `/${bucket}/domains/custom/${domain}`),
      ).toEqual({
        status: 200,
        body: { success: true, errors: [], messages: [], result: { domain } },
      });
    }
  }
});

test("a wildcard domain fails with 500 and code 10001 on every attempt and is not attached", async () => {
  const bucket = await makeBucket("cdom-zone");
  buckets.push(bucket);
  const domain = `*.${domainName("wild")}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await attachRefused(bucket, { domain, zoneId, enabled: true });
    expect(res).toEqual(
      refusal(
        500,
        10001,
        "We encountered an internal error. Please try again.",
      ),
    );
  }
  await expectNoDomains(bucket);
});
