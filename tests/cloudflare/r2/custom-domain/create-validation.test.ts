import { test, expect, afterAll } from "vitest";
import {
  api,
  deleteBucketAndDomains,
  domainName,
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

// The API model lists `enabled` as required. Its description, and the
// Terraform docs, say an undefined `enabled` enables the domain.
test("a POST without enabled is refused with 400 code 10040 and attaches nothing", async () => {
  const name = await makeBucket("cd-noen");
  buckets.push(name);
  const domain = domainName("noen");

  expect(
    await api("POST", `/${name}/domains/custom`, { body: { domain, zoneId } }),
  ).toEqual(notWellFormed);

  const list = await api("GET", `/${name}/domains/custom`);
  expect(list.body.result).toEqual({ domains: [] });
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
    expect(await api("POST", `/${name}/domains/custom`, { body })).toEqual(
      notWellFormed,
    );
  }

  const list = await api("GET", `/${name}/domains/custom`);
  expect(list.body.result).toEqual({ domains: [] });
});
