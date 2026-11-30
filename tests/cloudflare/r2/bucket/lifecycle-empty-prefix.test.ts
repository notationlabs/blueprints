import { afterAll, beforeAll, expect, test } from "vitest";
import { accountId, api, bucketName, client, deleteBucket } from "./helpers";

const name = bucketName("lc-empty-prefix");
const path = `/${name}/lifecycle`;

beforeAll(async () => {
  await client.r2.buckets.create({ account_id: accountId, name });
});

afterAll(async () => {
  await deleteBucket(name);
});

test("a rule whose prefix is an empty string is accepted and stored with the empty prefix", async () => {
  const sent = {
    id: "c",
    enabled: true,
    conditions: { prefix: "" },
    deleteObjectsTransition: { condition: { type: "Age", maxAge: 86400 } },
  };
  const put = await api("PUT", path, { body: { rules: [sent] } });
  expect(put).toMatchObject({ status: 200, body: { success: true } });

  const got = await api("GET", path);
  expect(got.status).toBe(200);
  expect(got.body.result.rules).toEqual([sent]);
});
