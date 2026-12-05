import { afterAll, beforeAll, expect, test } from "vitest";
import { matchError } from "@notation/blueprints-core";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import type { R2 } from "../../../../blueprints/cloudflare/r2.ts";
import {
  accountId,
  bucketName,
  errorsOf,
  failure,
  r2,
  removeBucket,
} from "./helpers";

type PutBucketLifecycleInput = Parameters<R2["putBucketLifecycle"]>[0];

const name = bucketName("lifecycle");
const bucket = { account_id: accountId, bucket_name: name };
const LIFECYCLE = "/accounts/{account_id}/r2/buckets/{bucket_name}/lifecycle";

type Rule = PutBucketLifecycleInput["rules"][number];

// Sends rules that the types refuse. The client sends `rules` as it is given.
function putRaw(body: object) {
  return r2.putBucketLifecycle({ ...bucket, ...body } as never);
}

// The error of PUT's blueprint that the call failed with.
const putError = async (promise: Promise<unknown>) =>
  matchError(await failure(promise), r2.putBucketLifecycle);

beforeAll(async () => {
  await r2.createBucket({ account_id: accountId, name });
});

afterAll(async () => {
  await removeBucket(name);
});

function rule(id: string, extra: Partial<Rule> = {}): Rule {
  return {
    id,
    enabled: true,
    conditions: { prefix: `${id}/` },
    deleteObjectsTransition: { condition: { type: "Age", maxAge: 86400 } },
    ...extra,
  };
}

// A rule with fields that the types refuse.
function loose(id: string, extra: object) {
  return { ...rule(id), ...extra };
}

function without(rule: Record<string, unknown>, key: string) {
  const { [key]: _, ...rest } = rule;
  return rest;
}

async function rules() {
  return (await r2.getBucketLifecycle(bucket)).result.rules;
}

const malformed = {
  kind: "invalid input",
  code: "10040",
  status: 400,
  message: "The JSON you provided was not well formed.",
};
const notFound = {
  kind: "not found",
  code: "10006",
  status: 404,
  message: "The specified bucket does not exist.",
};

test("a new bucket has one default rule that aborts multipart uploads after seven days", async () => {
  expect(await rules()).toEqual([
    {
      id: "Default Multipart Abort Rule",
      enabled: true,
      conditions: {},
      abortMultipartUploadsTransition: {
        condition: { type: "Age", maxAge: 604800 },
      },
    },
  ]);
});

test("PUT replaces all rules, the next GET shows them, and dates are normalised to milliseconds UTC", async () => {
  const sent: Rule[] = [
    {
      id: "b",
      enabled: false,
      conditions: { prefix: "cold/" },
      storageClassTransitions: [
        {
          condition: { type: "Age", maxAge: 2592000 },
          storageClass: "InfrequentAccess",
        },
      ],
    },
    {
      id: "a",
      enabled: true,
      conditions: { prefix: "logs/" },
      deleteObjectsTransition: {
        condition: { type: "Date", date: "2030-01-01T00:00:00Z" },
      },
      abortMultipartUploadsTransition: {
        condition: { type: "Age", maxAge: 172800 },
      },
    },
  ];
  const put = await r2.putBucketLifecycle({ ...bucket, rules: sent });
  expect(put).toMatchObject({ success: true, result: {} });

  // GET is read straight after PUT, without waiting.
  const got = await rules();
  expect(got.map((r) => r.id)).toEqual(["a", "b"]);
  expect(got).toEqual([
    {
      ...sent[1],
      deleteObjectsTransition: {
        condition: { type: "Date", date: "2030-01-01T00:00:00.000Z" },
      },
    },
    sent[0],
  ]);

  await r2.putBucketLifecycle({
    ...bucket,
    rules: [
      rule("d", {
        deleteObjectsTransition: {
          condition: { type: "Date", date: "2031-06-15" },
        },
      }),
      rule("e", {
        deleteObjectsTransition: {
          condition: { type: "Date", date: "2031-06-15T10:30:00+02:00" },
        },
      }),
    ],
  });
  const dates = (await rules()).map(
    (r) => r.deleteObjectsTransition!.condition.date,
  );
  expect(dates).toEqual([
    "2031-06-15T00:00:00.000Z",
    "2031-06-15T08:30:00.000Z",
  ]);
});

test("GET returns rules sorted by id, not in the order sent", async () => {
  await r2.putBucketLifecycle({
    ...bucket,
    rules: [
      rule("m", { conditions: { prefix: "a/" } }),
      rule("b", { conditions: { prefix: "z/" } }),
      rule("z", { conditions: { prefix: "m/" } }),
    ],
  });
  expect((await rules()).map((r) => r.id)).toEqual(["b", "m", "z"]);
});

test("PUT with an empty list removes every rule, and the default rule does not come back", async () => {
  const put = await r2.putBucketLifecycle({ ...bucket, rules: [] });
  expect(put).toMatchObject({ success: true });
  expect(await rules()).toEqual([]);
});

test("PUT without rules is refused as malformed and leaves the rules unchanged", async () => {
  await r2.putBucketLifecycle({ ...bucket, rules: [rule("x")] });
  expect(await putError(putRaw({}))).toEqual(malformed);
  expect(await rules()).toEqual([rule("x")]);
});

// No client method sends DELETE, so the test reads Cloudflare's answer itself.
test("DELETE on lifecycle has no route", async () => {
  const error = await failure(call(`DELETE ${LIFECYCLE}`, { path: bucket }));
  expect(error.status).toBe(404);
  expect(errorsOf(error.body)).toEqual([
    { code: 10015, message: "No route matches this url." },
  ]);
  expect(await rules()).toEqual([rule("x")]);
});

test.each([
  ["a missing id", without(rule("c"), "id")],
  ["missing conditions", without(rule("c"), "conditions")],
  ["a missing enabled", without(rule("c"), "enabled")],
  [
    "storageClass Standard",
    loose("c", {
      storageClassTransitions: [
        { condition: { type: "Age", maxAge: 86400 }, storageClass: "Standard" },
      ],
    }),
  ],
  [
    "an abort transition with a Date condition",
    loose("c", {
      abortMultipartUploadsTransition: {
        condition: { type: "Date", date: "2030-01-01T00:00:00Z" },
      },
    }),
  ],
  [
    "an unknown condition type",
    loose("c", {
      deleteObjectsTransition: { condition: { type: "Size", maxAge: 86400 } },
    }),
  ],
  [
    "a condition without a type",
    loose("c", { deleteObjectsTransition: { condition: { maxAge: 86400 } } }),
  ],
  [
    "a transition without a condition",
    loose("c", { deleteObjectsTransition: {} }),
  ],
  [
    "an Age condition without maxAge",
    loose("c", { deleteObjectsTransition: { condition: { type: "Age" } } }),
  ],
  [
    "a Date condition without date",
    loose("c", { deleteObjectsTransition: { condition: { type: "Date" } } }),
  ],
  [
    "a storage class transition without storageClass",
    loose("c", {
      storageClassTransitions: [{ condition: { type: "Age", maxAge: 86400 } }],
    }),
  ],
  [
    "a storage class transition without a condition",
    loose("c", {
      storageClassTransitions: [{ storageClass: "InfrequentAccess" }],
    }),
  ],
  [
    "a storage class condition without a type",
    loose("c", {
      storageClassTransitions: [
        { condition: { maxAge: 86400 }, storageClass: "InfrequentAccess" },
      ],
    }),
  ],
  [
    "a storage class condition of an unknown type",
    loose("c", {
      storageClassTransitions: [
        {
          condition: { type: "Size", maxAge: 86400 },
          storageClass: "InfrequentAccess",
        },
      ],
    }),
  ],
  [
    "a storage class Age condition without maxAge",
    loose("c", {
      storageClassTransitions: [
        { condition: { type: "Age" }, storageClass: "InfrequentAccess" },
      ],
    }),
  ],
  [
    "a storage class Date condition without date",
    loose("c", {
      storageClassTransitions: [
        { condition: { type: "Date" }, storageClass: "InfrequentAccess" },
      ],
    }),
  ],
  [
    "an abort transition without a condition",
    loose("c", { abortMultipartUploadsTransition: {} }),
  ],
  [
    "an abort condition without a type",
    loose("c", {
      abortMultipartUploadsTransition: { condition: { maxAge: 86400 } },
    }),
  ],
  [
    "an abort condition without maxAge",
    loose("c", {
      abortMultipartUploadsTransition: { condition: { type: "Age" } },
    }),
  ],
])("a rule with %s is refused as malformed", async (_, bad) => {
  expect(await putError(putRaw({ rules: [bad] }))).toEqual(malformed);
  expect(await rules()).toEqual([rule("x")]);
});

test("a rule without a transition is refused with 10061", async () => {
  const res = await putError(
    r2.putBucketLifecycle({
      ...bucket,
      rules: [{ id: "c", enabled: true, conditions: { prefix: "" } }],
    }),
  );
  expect(res).toEqual({
    kind: "invalid input",
    code: "10061",
    status: 400,
    message:
      "Invalid Lifecycle Configuration: Each rule must have a transition specified.",
  });
  expect(await rules()).toEqual([rule("x")]);
});

// The API model lists `conditions.prefix` as required.
test("a rule whose conditions have no prefix is accepted and stored without one", async () => {
  const sent = rule("c", { conditions: {} });
  const put = await r2.putBucketLifecycle({ ...bucket, rules: [sent] });
  expect(put).toMatchObject({ success: true });
  expect(await rules()).toEqual([sent]);
  await r2.putBucketLifecycle({ ...bucket, rules: [rule("x")] });
});

test("two rules with the same id are refused", async () => {
  const res = await putError(
    r2.putBucketLifecycle({
      ...bucket,
      rules: [rule("same"), rule("same", { conditions: { prefix: "other/" } })],
    }),
  );
  expect(res).toEqual({
    kind: "invalid input",
    code: "10061",
    status: 400,
    message: "Invalid Lifecycle Configuration: Rule IDs must be unique.",
  });
  expect(await rules()).toEqual([rule("x")]);
});

test.each([0, -1])(
  "maxAge %d is accepted and stored as sent",
  async (maxAge) => {
    const sent = rule("c", {
      deleteObjectsTransition: { condition: { type: "Age", maxAge } },
    });
    const put = await r2.putBucketLifecycle({ ...bucket, rules: [sent] });
    expect(put).toMatchObject({ success: true });
    expect(await rules()).toEqual([sent]);
  },
);

test("1000 rules are accepted and 1001 are refused", async () => {
  const many = (n: number) =>
    Array.from({ length: n }, (_, i) => rule(`r${i}`));
  const ok = await r2.putBucketLifecycle({ ...bucket, rules: many(1000) });
  expect(ok).toMatchObject({ success: true });
  expect(await rules()).toHaveLength(1000);

  const over = await putError(
    r2.putBucketLifecycle({ ...bucket, rules: many(1001) }),
  );
  expect(over).toEqual({
    kind: "quota",
    code: "10061",
    status: 400,
    message:
      "Invalid Lifecycle Configuration: Cannot have more than 1000 rules.",
  });
});

test("GET and PUT on a bucket that does not exist are refused with 404", async () => {
  const missing = {
    account_id: accountId,
    bucket_name: bucketName("lc-missing"),
  };
  expect(
    matchError(
      await failure(r2.getBucketLifecycle(missing)),
      r2.getBucketLifecycle,
    ),
  ).toEqual(notFound);
  expect(
    await putError(r2.putBucketLifecycle({ ...missing, rules: [] })),
  ).toEqual(notFound);
});
