import { afterAll, beforeAll, expect, test } from "vitest";
import { accountId, api, bucketName, client, deleteBucket } from "./helpers";

const name = bucketName("lc-max-age");
const path = `/${name}/lifecycle`;

beforeAll(async () => {
  await client.r2.buckets.create({ account_id: accountId, name });
});

afterAll(async () => {
  await deleteBucket(name);
});

async function rules() {
  const res = await api("GET", path);
  expect(res.status).toBe(200);
  return res.body.result.rules;
}

test.each([0, -1])(
  "abortMultipartUploadsTransition maxAge %d is accepted and stored as sent",
  async (maxAge) => {
    const sent = {
      id: "c",
      enabled: true,
      conditions: { prefix: "c/" },
      abortMultipartUploadsTransition: { condition: { type: "Age", maxAge } },
    };
    const put = await api("PUT", path, { body: { rules: [sent] } });
    expect(put).toMatchObject({ status: 200, body: { success: true } });
    expect(await rules()).toEqual([sent]);
  },
);

test.each([0, -1])(
  "storageClassTransitions maxAge %d is accepted and stored as sent",
  async (maxAge) => {
    const sent = {
      id: "c",
      enabled: true,
      conditions: { prefix: "c/" },
      storageClassTransitions: [
        {
          condition: { type: "Age", maxAge },
          storageClass: "InfrequentAccess",
        },
      ],
    };
    const put = await api("PUT", path, { body: { rules: [sent] } });
    expect(put).toMatchObject({ status: 200, body: { success: true } });
    expect(await rules()).toEqual([sent]);
  },
);
