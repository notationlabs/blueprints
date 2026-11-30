import { afterAll, beforeAll, expect, test } from "vitest";
import { accountId, api, bucketName, client, deleteBucket } from "./helpers";

const name = bucketName("lifecycle");
const path = `/${name}/lifecycle`;

beforeAll(async () => {
  await client.r2.buckets.create({ account_id: accountId, name });
});

afterAll(async () => {
  await deleteBucket(name);
});

function rule(id: string, extra: object = {}) {
  return {
    id,
    enabled: true,
    conditions: { prefix: `${id}/` },
    deleteObjectsTransition: { condition: { type: "Age", maxAge: 86400 } },
    ...extra,
  };
}

function without(rule: Record<string, unknown>, key: string) {
  const { [key]: _, ...rest } = rule;
  return rest;
}

async function rules() {
  const res = await api("GET", path);
  expect(res.status).toBe(200);
  return res.body.result.rules;
}

function refusal(code: number, message: string) {
  return {
    status: 400,
    body: expect.objectContaining({
      success: false,
      errors: [{ code, message }],
    }),
  };
}

const malformed = refusal(10040, "The JSON you provided was not well formed.");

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
  const sent = [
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
  const put = await api("PUT", path, { body: { rules: sent } });
  expect(put).toMatchObject({
    status: 200,
    body: { success: true, result: {} },
  });

  // GET is read straight after PUT, without waiting.
  const got = await rules();
  expect(got.map((r: { id: string }) => r.id)).toEqual(["a", "b"]);
  expect(got).toEqual([
    {
      ...sent[1],
      deleteObjectsTransition: {
        condition: { type: "Date", date: "2030-01-01T00:00:00.000Z" },
      },
    },
    sent[0],
  ]);

  await api("PUT", path, {
    body: {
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
    },
  });
  const dates = (await rules()).map(
    (r: { deleteObjectsTransition: { condition: { date: string } } }) =>
      r.deleteObjectsTransition.condition.date,
  );
  expect(dates).toEqual([
    "2031-06-15T00:00:00.000Z",
    "2031-06-15T08:30:00.000Z",
  ]);
});

test("GET returns rules sorted by id, not in the order sent", async () => {
  await api("PUT", path, {
    body: {
      rules: [
        rule("m", { conditions: { prefix: "a/" } }),
        rule("b", { conditions: { prefix: "z/" } }),
        rule("z", { conditions: { prefix: "m/" } }),
      ],
    },
  });
  expect((await rules()).map((r: { id: string }) => r.id)).toEqual([
    "b",
    "m",
    "z",
  ]);
});

test("PUT with an empty list removes every rule, and the default rule does not come back", async () => {
  const put = await api("PUT", path, { body: { rules: [] } });
  expect(put).toMatchObject({ status: 200, body: { success: true } });
  expect(await rules()).toEqual([]);
});

test("PUT without rules is refused as malformed and leaves the rules unchanged", async () => {
  await api("PUT", path, { body: { rules: [rule("x")] } });
  expect(await api("PUT", path, { body: {} })).toMatchObject(malformed);
  expect(await rules()).toEqual([rule("x")]);
});

test("DELETE on lifecycle has no route", async () => {
  expect(await api("DELETE", path)).toMatchObject({
    status: 404,
    body: expect.objectContaining({
      success: false,
      errors: [{ code: 10015, message: "No route matches this url." }],
    }),
  });
  expect(await rules()).toEqual([rule("x")]);
});

test.each([
  ["a missing id", without(rule("c"), "id")],
  ["missing conditions", without(rule("c"), "conditions")],
  ["a missing enabled", without(rule("c"), "enabled")],
  [
    "storageClass Standard",
    rule("c", {
      storageClassTransitions: [
        { condition: { type: "Age", maxAge: 86400 }, storageClass: "Standard" },
      ],
    }),
  ],
  [
    "an abort transition with a Date condition",
    rule("c", {
      abortMultipartUploadsTransition: {
        condition: { type: "Date", date: "2030-01-01T00:00:00Z" },
      },
    }),
  ],
  [
    "an unknown condition type",
    rule("c", {
      deleteObjectsTransition: { condition: { type: "Size", maxAge: 86400 } },
    }),
  ],
  [
    "a condition without a type",
    rule("c", { deleteObjectsTransition: { condition: { maxAge: 86400 } } }),
  ],
  [
    "a transition without a condition",
    rule("c", { deleteObjectsTransition: {} }),
  ],
  [
    "an Age condition without maxAge",
    rule("c", { deleteObjectsTransition: { condition: { type: "Age" } } }),
  ],
  [
    "a Date condition without date",
    rule("c", { deleteObjectsTransition: { condition: { type: "Date" } } }),
  ],
  [
    "a storage class transition without storageClass",
    rule("c", {
      storageClassTransitions: [{ condition: { type: "Age", maxAge: 86400 } }],
    }),
  ],
  [
    "a storage class transition without a condition",
    rule("c", {
      storageClassTransitions: [{ storageClass: "InfrequentAccess" }],
    }),
  ],
  [
    "a storage class condition without a type",
    rule("c", {
      storageClassTransitions: [
        { condition: { maxAge: 86400 }, storageClass: "InfrequentAccess" },
      ],
    }),
  ],
  [
    "a storage class condition of an unknown type",
    rule("c", {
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
    rule("c", {
      storageClassTransitions: [
        { condition: { type: "Age" }, storageClass: "InfrequentAccess" },
      ],
    }),
  ],
  [
    "a storage class Date condition without date",
    rule("c", {
      storageClassTransitions: [
        { condition: { type: "Date" }, storageClass: "InfrequentAccess" },
      ],
    }),
  ],
  [
    "an abort transition without a condition",
    rule("c", { abortMultipartUploadsTransition: {} }),
  ],
  [
    "an abort condition without a type",
    rule("c", {
      abortMultipartUploadsTransition: { condition: { maxAge: 86400 } },
    }),
  ],
  [
    "an abort condition without maxAge",
    rule("c", {
      abortMultipartUploadsTransition: { condition: { type: "Age" } },
    }),
  ],
])("a rule with %s is refused as malformed", async (_, bad) => {
  expect(await api("PUT", path, { body: { rules: [bad] } })).toMatchObject(
    malformed,
  );
  expect(await rules()).toEqual([rule("x")]);
});

test("a rule without a transition is refused with 10061", async () => {
  const res = await api("PUT", path, {
    body: { rules: [{ id: "c", enabled: true, conditions: { prefix: "" } }] },
  });
  expect(res).toMatchObject(
    refusal(
      10061,
      "Invalid Lifecycle Configuration: Each rule must have a transition specified.",
    ),
  );
  expect(await rules()).toEqual([rule("x")]);
});

// The API model lists `conditions.prefix` as required.
test("a rule whose conditions have no prefix is accepted and stored without one", async () => {
  const sent = rule("c", { conditions: {} });
  const put = await api("PUT", path, { body: { rules: [sent] } });
  expect(put).toMatchObject({ status: 200, body: { success: true } });
  expect(await rules()).toEqual([sent]);
  await api("PUT", path, { body: { rules: [rule("x")] } });
});

test("two rules with the same id are refused", async () => {
  const res = await api("PUT", path, {
    body: {
      rules: [rule("same"), rule("same", { conditions: { prefix: "other/" } })],
    },
  });
  expect(res).toMatchObject(
    refusal(10061, "Invalid Lifecycle Configuration: Rule IDs must be unique."),
  );
  expect(await rules()).toEqual([rule("x")]);
});

test.each([0, -1])(
  "maxAge %d is accepted and stored as sent",
  async (maxAge) => {
    const sent = rule("c", {
      deleteObjectsTransition: { condition: { type: "Age", maxAge } },
    });
    const put = await api("PUT", path, { body: { rules: [sent] } });
    expect(put).toMatchObject({ status: 200, body: { success: true } });
    expect(await rules()).toEqual([sent]);
  },
);

test("1000 rules are accepted and 1001 are refused", async () => {
  const many = (n: number) =>
    Array.from({ length: n }, (_, i) => rule(`r${i}`));
  const ok = await api("PUT", path, { body: { rules: many(1000) } });
  expect(ok).toMatchObject({ status: 200, body: { success: true } });
  expect(await rules()).toHaveLength(1000);

  const over = await api("PUT", path, { body: { rules: many(1001) } });
  expect(over).toMatchObject(
    refusal(
      10061,
      "Invalid Lifecycle Configuration: Cannot have more than 1000 rules.",
    ),
  );
});

test("GET and PUT on a bucket that does not exist are refused with 404", async () => {
  const missing = `/${bucketName("lc-missing")}/lifecycle`;
  const notFound = {
    status: 404,
    body: expect.objectContaining({
      success: false,
      errors: [
        { code: 10006, message: "The specified bucket does not exist." },
      ],
    }),
  };
  expect(await api("GET", missing)).toMatchObject(notFound);
  expect(await api("PUT", missing, { body: { rules: [] } })).toMatchObject(
    notFound,
  );
});
