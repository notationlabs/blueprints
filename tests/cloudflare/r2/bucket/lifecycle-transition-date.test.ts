import { afterAll, beforeAll, expect, test } from "vitest";
import { matchError } from "@notation/blueprints-core";
import type { R2 } from "../../../../blueprints/cloudflare/r2.ts";
import { accountId, bucketName, failure, r2, removeBucket } from "./helpers";

type PutBucketLifecycleInput = Parameters<R2["putBucketLifecycle"]>[0];

const name = bucketName("lc-date");
const bucket = { account_id: accountId, bucket_name: name };

type Rule = PutBucketLifecycleInput["rules"][number];

beforeAll(async () => {
  await r2.createBucket({ account_id: accountId, name });
});

afterAll(async () => {
  await removeBucket(name);
});

function storageRule(id: string, date: string): Rule {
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

function deleteRule(id: string, date: string): Rule {
  return {
    id,
    enabled: true,
    conditions: { prefix: `${id}/` },
    deleteObjectsTransition: { condition: { type: "Date", date } },
  };
}

const baseline: Rule = {
  id: "x",
  enabled: true,
  conditions: { prefix: "x/" },
  deleteObjectsTransition: { condition: { type: "Age", maxAge: 86400 } },
};

async function rules() {
  return (await r2.getBucketLifecycle(bucket)).result.rules;
}

test("storage class transition dates are normalised to milliseconds UTC", async () => {
  const put = await r2.putBucketLifecycle({
    ...bucket,
    rules: [
      storageRule("d", "2031-06-15"),
      storageRule("e", "2031-06-15T10:30:00+02:00"),
    ],
  });
  expect(put).toMatchObject({ success: true });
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
  await r2.putBucketLifecycle({ ...bucket, rules: [baseline] });
  expect(
    matchError(
      await failure(
        r2.putBucketLifecycle({ ...bucket, rules: [make("c", date)] }),
      ),
      r2.putBucketLifecycle,
    ),
  ).toEqual({
    kind: "invalid input",
    code: "10040",
    status: 400,
    message: "The JSON you provided was not well formed.",
  });
  expect(await rules()).toEqual([baseline]);
});
