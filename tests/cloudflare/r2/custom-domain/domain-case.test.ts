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

const notFound = {
  status: 404,
  body: {
    success: false,
    errors: [{ code: 10053, message: "Domain not found." }],
    messages: [],
    result: null,
  },
};

test("a domain with uppercase letters is refused with a zone id error", async () => {
  const bucket = await makeBucket("cd-case");
  buckets.push(bucket);
  const path = `/${bucket}/domains/custom`;
  const invalidZone = {
    status: 400,
    body: {
      success: false,
      errors: [{ code: 10051, message: "The specified zone id is not valid." }],
      messages: [],
      result: null,
    },
  };

  const upperLabel = domainName("case").replace("bp-case", "BP-Case");
  expect(
    await api("POST", path, {
      body: { domain: upperLabel, zoneId, enabled: true },
    }),
  ).toEqual(invalidZone);

  const upperZone = domainName("case").replace(
    zoneName,
    zoneName.toUpperCase(),
  );
  expect(
    await api("POST", path, {
      body: { domain: upperZone, zoneId, enabled: true },
    }),
  ).toEqual(invalidZone);

  expect((await api("GET", path)).body.result).toEqual({ domains: [] });
});

test("an attached domain can't be read in another case, but PUT and DELETE in another case answer 200 without touching it", async () => {
  const bucket = await makeBucket("cd-case");
  buckets.push(bucket);
  const path = `/${bucket}/domains/custom`;
  const domain = domainName("case");
  const upper = domain.toUpperCase();

  const attached = await api("POST", path, {
    body: { domain, zoneId, enabled: true },
  });
  expect(attached.status).toBe(200);

  expect(await api("GET", `${path}/${upper}`)).toEqual(notFound);

  // The PUT echoes the name as sent and reports success, but the stored
  // domain stays enabled.
  expect(
    await api("PUT", `${path}/${upper}`, { body: { enabled: false } }),
  ).toEqual({
    status: 200,
    body: {
      success: true,
      errors: [],
      messages: [],
      result: { domain: upper, enabled: false },
    },
  });
  const afterPut = await api("GET", `${path}/${domain}`);
  expect(afterPut.body.result.enabled).toBe(true);

  expect(await api("DELETE", `${path}/${upper}`)).toEqual({
    status: 200,
    body: {
      success: true,
      errors: [],
      messages: [],
      result: { domain: upper },
    },
  });
  const afterDelete = await api("GET", `${path}/${domain}`);
  expect(afterDelete.status).toBe(200);
  expect(afterDelete.body.result.domain).toBe(domain);
});
