import { afterAll, expect, test } from "vitest";
import {
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
  CloudflarePreconditionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  cleanUp,
  expectError,
  failure,
  hyphenated,
  makeBucket,
  makeQueue,
  on,
  r2,
} from "./helpers.ts";

afterAll(cleanUp);

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

const conflict = {
  kind: "refused",
  code: "11020",
  status: 400,
  callMayHaveApplied: false,
};

test("a PUT adds rules to the queue's rules, and a DELETE removes only the rules it names", async () => {
  const [bucket, queue] = [
    await makeBucket("en-add"),
    await makeQueue("en-add"),
  ];
  const target = on(bucket, queue);

  await r2.addEventNotificationRules({
    ...target,
    rules: [
      {
        prefix: "a/",
        suffix: ".txt",
        actions: ["PutObject", "CopyObject"],
        description: "first",
      },
    ],
  });
  const first = await r2.getEventNotificationRules(target);
  expect(first).toEqual({
    queue: hyphenated(queue),
    queueId: hyphenated(queue),
    queueName: expect.stringMatching(/^bp-en-add-/),
    rules: [
      {
        ruleId: expect.stringMatching(uuid),
        createdAt: expect.any(String),
        prefix: "a/",
        suffix: ".txt",
        actions: ["PutObject", "CopyObject"],
        description: "first",
      },
    ],
  });

  await r2.addEventNotificationRules({
    ...target,
    rules: [{ actions: ["DeleteObject"] }],
  });
  const both = await r2.getEventNotificationRules(target);
  expect(both.rules).toHaveLength(2);
  expect(both.rules).toContainEqual(first.rules[0]);
  const second = both.rules.find(
    ({ ruleId }) => ruleId !== first.rules[0]!.ruleId,
  )!;
  // The rule was sent without a prefix, suffix or description.
  expect(second).toEqual({
    ruleId: expect.stringMatching(uuid),
    createdAt: expect.any(String),
    prefix: "",
    suffix: "",
    actions: ["DeleteObject"],
  });

  const list = await r2.listEventNotificationRules({
    account_id: accountId,
    bucket_name: bucket,
  });
  expect(list.bucketName).toBe(bucket);
  expect(list.queues).toHaveLength(1);
  expect(list.queues[0]!.queueId).toBe(hyphenated(queue));
  expect(list.queues[0]!.rules).toHaveLength(2);

  await r2.deleteEventNotificationRules({
    ...target,
    ruleIds: [first.rules[0]!.ruleId],
  });
  expect((await r2.getEventNotificationRules(target)).rules).toEqual([second]);
});

test("a DELETE without ruleIds removes every rule, and repeating it succeeds", async () => {
  const [bucket, queue] = [
    await makeBucket("en-del"),
    await makeQueue("en-del"),
  ];
  const other = await makeQueue("en-del2");
  const rules = [
    { prefix: "a/", actions: ["PutObject" as const] },
    { prefix: "b/", actions: ["PutObject" as const] },
  ];
  await r2.addEventNotificationRules({ ...on(bucket, queue), rules });
  await r2.addEventNotificationRules({ ...on(bucket, other), rules });

  await r2.deleteEventNotificationRules({
    ...on(bucket, queue),
    ruleIds: ["00000000-0000-0000-0000-000000000000"],
  });
  expect(
    (await r2.getEventNotificationRules(on(bucket, queue))).rules,
  ).toHaveLength(2);

  await r2.deleteEventNotificationRules(on(bucket, queue));
  expectError(
    await failure(r2.getEventNotificationRules(on(bucket, queue))),
    CloudflareNotFoundError,
    { kind: "not found", code: "11011", status: 404 },
  );
  expect(
    (await r2.getEventNotificationRules(on(bucket, other))).rules,
  ).toHaveLength(2);
  await r2.deleteEventNotificationRules(on(bucket, queue));

  await r2.deleteEventNotificationRules(on(bucket, other));
  const none = { kind: "not found", code: "11015", status: 404 };
  expectError(
    await failure(r2.getEventNotificationRules(on(bucket, queue))),
    CloudflareNotFoundError,
    none,
  );
  expectError(
    await failure(
      r2.listEventNotificationRules({
        account_id: accountId,
        bucket_name: bucket,
      }),
    ),
    CloudflareNotFoundError,
    none,
  );
});

test("a DELETE with an empty ruleIds is refused and keeps the rules", async () => {
  const [bucket, queue] = [
    await makeBucket("en-empty"),
    await makeQueue("en-empty"),
  ];
  const target = on(bucket, queue);
  await r2.addEventNotificationRules({
    ...target,
    rules: [{ actions: ["PutObject"] }],
  });
  const before = await r2.getEventNotificationRules(target);
  expectError(
    await failure(r2.deleteEventNotificationRules({ ...target, ruleIds: [] })),
    CloudflareInvalidInputError,
    { kind: "invalid input", code: "11021", status: 400 },
  );
  expect(await r2.getEventNotificationRules(target)).toEqual(before);
});

test("rules of the same queue that match the same key and action are refused, and rules of another queue aren't", async () => {
  const [bucket, queue] = [
    await makeBucket("en-over"),
    await makeQueue("en-over"),
  ];
  const other = await makeQueue("en-over2");
  const target = on(bucket, queue);
  const rule = {
    prefix: "a/",
    suffix: ".txt",
    actions: ["PutObject" as const],
  };
  await r2.addEventNotificationRules({ ...target, rules: [rule] });
  const before = await r2.getEventNotificationRules(target);

  // The first two match keys that `rule` matches. The third has a valid rule
  // beside the same rule, and the fourth has two that overlap each other.
  for (const rules of [
    [rule],
    [{ prefix: "a/x/", actions: ["PutObject" as const] }],
    [{ prefix: "new/", actions: ["PutObject" as const] }, rule],
    [
      { prefix: "m/", actions: ["PutObject" as const] },
      { prefix: "m/n/", actions: ["PutObject" as const] },
    ],
  ]) {
    expectError(
      await failure(r2.addEventNotificationRules({ ...target, rules })),
      CloudflarePreconditionError,
      conflict,
    );
  }
  expect(await r2.getEventNotificationRules(target)).toEqual(before);

  // Another suffix or another action doesn't match the same event.
  await r2.addEventNotificationRules({
    ...target,
    rules: [{ ...rule, suffix: ".jpg" }],
  });
  await r2.addEventNotificationRules({
    ...target,
    rules: [{ ...rule, actions: ["DeleteObject"] }],
  });
  expect((await r2.getEventNotificationRules(target)).rules).toHaveLength(3);

  await r2.addEventNotificationRules({ ...on(bucket, other), rules: [rule] });
  expect(
    (await r2.getEventNotificationRules(on(bucket, other))).rules,
  ).toMatchObject([rule]);
});

test("invalid rules are refused and none are stored", async () => {
  const [bucket, queue] = [
    await makeBucket("en-inv"),
    await makeQueue("en-inv"),
  ];
  const target = on(bucket, queue);
  for (const body of [
    {},
    { rules: [] },
    { rules: [{ prefix: "a/" }] },
    { rules: [{ actions: [] }] },
    { rules: [{ actions: ["PutObject", "PutObject"] }] },
    { rules: [{ actions: ["GetObject"] }] },
  ]) {
    expectError(
      await failure(
        r2.addEventNotificationRules({ ...target, ...body } as never),
      ),
      CloudflareInvalidInputError,
      { kind: "invalid input", code: "11014", status: 400 },
    );
  }
  expectError(
    await failure(r2.getEventNotificationRules(target)),
    CloudflareNotFoundError,
    { kind: "not found", code: "11015", status: 404 },
  );
});

test("a bucket accepts 100 rules across its queues and refuses 101", async () => {
  const [bucket, queue] = [
    await makeBucket("en-max"),
    await makeQueue("en-max"),
  ];
  const other = await makeQueue("en-max2");
  const rule = (n: number) => ({
    prefix: `p${n}/`,
    actions: ["PutObject" as const],
  });
  await r2.addEventNotificationRules({
    ...on(bucket, queue),
    rules: Array.from({ length: 99 }, (_, n) => rule(n)),
  });
  await r2.addEventNotificationRules({
    ...on(bucket, other),
    rules: [rule(99)],
  });
  const error = await failure(
    r2.addEventNotificationRules({ ...on(bucket, other), rules: [rule(100)] }),
  );
  expectError(error, CloudflarePreconditionError, conflict);
  expect(error.message).toContain(
    "Bucket has 101 rules, more than the 100 of allowed rules for a bucket.",
  );
  expect(
    (await r2.getEventNotificationRules(on(bucket, other))).rules,
  ).toHaveLength(1);
});
