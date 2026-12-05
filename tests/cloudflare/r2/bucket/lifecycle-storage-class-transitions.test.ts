import { afterAll, beforeAll, expect, test } from "vitest";
import { matchError } from "@notation/blueprints-core";
import type { R2 } from "../../../../blueprints/cloudflare/r2.ts";
import { accountId, bucketName, failure, r2, removeBucket } from "./helpers";

type PutBucketLifecycleInput = Parameters<R2["putBucketLifecycle"]>[0];

const name = bucketName("lc-sct");
const bucket = { account_id: accountId, bucket_name: name };

type Rule = PutBucketLifecycleInput["rules"][number];
type Transition = NonNullable<Rule["storageClassTransitions"]>[number];

function age(maxAge: number): Transition {
  return {
    condition: { type: "Age", maxAge },
    storageClass: "InfrequentAccess",
  };
}

function date(value: string): Transition {
  return {
    condition: { type: "Date", date: value },
    storageClass: "InfrequentAccess",
  };
}

function rule(
  storageClassTransitions: Transition[],
  extra: Partial<Rule> = {},
): Rule {
  return {
    id: "r",
    enabled: true,
    conditions: { prefix: "r/" },
    storageClassTransitions,
    ...extra,
  };
}

const deleteAfterOneDay: Partial<Rule> = {
  deleteObjectsTransition: { condition: { type: "Age", maxAge: 86400 } },
};

const baseline = rule([age(5184000)], deleteAfterOneDay);

beforeAll(async () => {
  await r2.createBucket({ account_id: accountId, name });
});

afterAll(async () => {
  await removeBucket(name);
});

function put(r: Rule) {
  return r2.putBucketLifecycle({ ...bucket, rules: [r] });
}

async function rules() {
  return (await r2.getBucketLifecycle(bucket)).result.rules;
}

const accepted = { success: true, result: {} };

const malformed = {
  kind: "invalid input",
  code: "10040",
  status: 400,
  message: "The JSON you provided was not well formed.",
};

test("a rule with one storage class transition is accepted and stored as sent", async () => {
  expect(await put(baseline)).toMatchObject(accepted);
  expect(await rules()).toEqual([baseline]);

  const byDate = rule([date("2030-01-01T00:00:00Z")]);
  expect(await put(byDate)).toMatchObject(accepted);
  expect(await rules()).toEqual([rule([date("2030-01-01T00:00:00.000Z")])]);

  expect(await put(baseline)).toMatchObject(accepted);
});

test.each([
  ["two Age entries, larger age first", [age(5184000), age(2592000)]],
  ["two Age entries, smaller age first", [age(2592000), age(5184000)]],
  [
    "an Age entry then a Date entry",
    [age(2592000), date("2030-01-01T00:00:00Z")],
  ],
  [
    "a Date entry then an Age entry",
    [date("2030-01-01T00:00:00Z"), age(2592000)],
  ],
  ["two identical Age entries", [age(2592000), age(2592000)]],
])(
  "a rule with %s is refused as malformed and leaves the rules unchanged",
  async (_, transitions) => {
    expect(
      matchError(
        await failure(put(rule(transitions, deleteAfterOneDay))),
        r2.putBucketLifecycle,
      ),
    ).toEqual(malformed);
    expect(await rules()).toEqual([baseline]);
  },
);

test.each([10, 100, 1000])(
  "a rule with %d storage class transitions is refused as malformed",
  async (n) => {
    const transitions = Array.from({ length: n }, (_, i) =>
      age(86400 * (i + 1)),
    );
    expect(
      matchError(
        await failure(put(rule(transitions, deleteAfterOneDay))),
        r2.putBucketLifecycle,
      ),
    ).toEqual(malformed);
    expect(await rules()).toEqual([baseline]);
  },
);

test("an empty list next to a delete transition is accepted and GET returns the empty list", async () => {
  const sent = rule([], deleteAfterOneDay);
  expect(await put(sent)).toMatchObject(accepted);
  expect(await rules()).toEqual([sent]);
  expect(await put(baseline)).toMatchObject(accepted);
});

// A rule with no transition key at all is refused with 10061, but an empty
// storageClassTransitions list counts as a transition.
test("an empty list as the only transition is accepted and stored", async () => {
  const sent = rule([]);
  expect(await put(sent)).toMatchObject(accepted);
  expect(await rules()).toEqual([sent]);
  expect(await put(baseline)).toMatchObject(accepted);
});
