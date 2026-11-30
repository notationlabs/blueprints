import { afterAll, beforeAll, expect, test } from "vitest";
import { accountId, api, bucketName, client, deleteBucket } from "./helpers";

const name = bucketName("lc-date");
const path = `/${name}/lifecycle`;

beforeAll(async () => {
  await client.r2.buckets.create({ account_id: accountId, name });
});

afterAll(async () => {
  await deleteBucket(name);
});

function storageRule(id: string, date: string) {
  return {
    id,
    enabled: true,
    conditions: { prefix: `${id}/` },
    storageClassTransitions: [
      {
        condition: { type: "Date", date },
        storageClass: "InfrequentAccess",
      },
    ],
  };
}

function deleteRule(id: string, date: string) {
  return {
    id,
    enabled: true,
    conditions: { prefix: `${id}/` },
    deleteObjectsTransition: { condition: { type: "Date", date } },
  };
}

const baseline = {
  id: "x",
  enabled: true,
  conditions: { prefix: "x/" },
  deleteObjectsTransition: { condition: { type: "Age", maxAge: 86400 } },
};

async function rules() {
  const res = await api("GET", path);
  expect(res.status).toBe(200);
  return res.body.result.rules;
}

test("storage class transition dates are normalised to milliseconds UTC", async () => {
  const put = await api("PUT", path, {
    body: {
      rules: [
        storageRule("d", "2031-06-15"),
        storageRule("e", "2031-06-15T10:30:00+02:00"),
      ],
    },
  });
  expect(put).toMatchObject({ status: 200, body: { success: true } });
  expect(await rules()).toEqual([
    storageRule("d", "2031-06-15T00:00:00.000Z"),
    storageRule("e", "2031-06-15T08:30:00.000Z"),
  ]);
});

test.each([
  ["deleteObjectsTransition", "not-a-date", deleteRule],
  ["deleteObjectsTransition", "2031-13-45", deleteRule],
  ["storageClassTransitions", "not-a-date", storageRule],
  ["storageClassTransitions", "2031-13-45", storageRule],
])("%s with date %s is refused as malformed", async (_, date, make) => {
  await api("PUT", path, { body: { rules: [baseline] } });
  expect(
    await api("PUT", path, { body: { rules: [make("c", date)] } }),
  ).toMatchObject({
    status: 400,
    body: expect.objectContaining({
      success: false,
      errors: [
        { code: 10040, message: "The JSON you provided was not well formed." },
      ],
    }),
  });
  expect(await rules()).toEqual([baseline]);
});
