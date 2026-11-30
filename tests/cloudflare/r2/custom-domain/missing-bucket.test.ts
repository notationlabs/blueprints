import { test, expect } from "vitest";
import { api, bucketName, domainName, zoneId } from "./helpers";

const noSuchBucket = {
  status: 404,
  body: {
    success: false,
    errors: [{ code: 10006, message: "The specified bucket does not exist." }],
    messages: [],
    result: null,
  },
};

test("every custom domain call on a bucket that doesn't exist is refused with 404 and code 10006", async () => {
  const bucket = bucketName("cdom-none");
  const domain = domainName("none");
  const path = `/${bucket}/domains/custom`;

  expect(await api("GET", path)).toEqual(noSuchBucket);
  expect(
    await api("POST", path, { body: { domain, zoneId, enabled: true } }),
  ).toEqual(noSuchBucket);
  expect(await api("GET", `${path}/${domain}`)).toEqual(noSuchBucket);
  expect(
    await api("PUT", `${path}/${domain}`, { body: { enabled: false } }),
  ).toEqual(noSuchBucket);
  expect(await api("DELETE", `${path}/${domain}`)).toEqual(noSuchBucket);
});
