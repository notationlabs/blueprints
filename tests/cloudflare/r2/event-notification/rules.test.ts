import { afterAll, beforeAll, expect, test } from "vitest";
import { failure } from "../helpers.ts";
import {
  add,
  cleanUp,
  dashed,
  makeNotifyBucket,
  makeQueue,
  readAll,
  readQueue,
  remove,
  rulesOf,
} from "./setup.ts";

let first: string;
let second: string;

beforeAll(async () => {
  first = await makeQueue();
  second = await makeQueue();
});
afterAll(cleanUp, 120_000);

const actions = ["PutObject"];
const notFound = (code: string) => ({ status: 404, code });
const conflict = { status: 400, code: "11020" };
const invalid = { status: 400, code: "11014" };

test("a bucket without rules answers the reads with 404 and the delete with success", async () => {
  const bucket = await makeNotifyBucket();
  expect(await failure(readAll(bucket))).toMatchObject(notFound("11015"));
  expect(await failure(readQueue(bucket, first))).toMatchObject(
    notFound("11015"),
  );
  await remove(bucket, first);
  await add(bucket, first, [{ actions }]);
  expect(await failure(readQueue(bucket, second))).toMatchObject(
    notFound("11011"),
  );
});

test("the reads return each rule with an ID and a creation time, and empty strings for omitted filters", async () => {
  const bucket = await makeNotifyBucket();
  await add(bucket, first, [{ actions, prefix: "a/", description: "one" }]);
  await add(bucket, first, [{ actions, prefix: "b/", description: "" }]);
  await add(bucket, first, [{ actions, prefix: "c/" }]);
  const got = await readQueue(bucket, first);
  expect(got.queueId).toBe(dashed(first));
  expect(got.queueName).toMatch(/^bp-notify-queue-/);
  expect(got.rules).toEqual([
    {
      actions,
      prefix: "a/",
      suffix: "",
      description: "one",
      ruleId: expect.any(String),
      createdAt: expect.any(String),
    },
    {
      actions,
      prefix: "b/",
      suffix: "",
      ruleId: expect.any(String),
      createdAt: expect.any(String),
    },
    {
      actions,
      prefix: "c/",
      suffix: "",
      ruleId: expect.any(String),
      createdAt: expect.any(String),
    },
  ]);
  const all = await readAll(bucket);
  expect(all.bucketName).toBe(bucket);
  expect(all.queues).toMatchObject([{ queueId: dashed(first) }]);
  expect(all.queues[0]!.rules).toEqual(got.rules);
  expect(await readQueue(bucket, dashed(first))).toMatchObject({
    rules: got.rules,
  });
  await add(bucket, dashed(first), [{ actions, prefix: "d/" }]);
  expect(await rulesOf(bucket, first)).toHaveLength(4);
  await remove(bucket, dashed(first));
  expect(await failure(readQueue(bucket, first))).toMatchObject(
    notFound("11015"),
  );
});

test("a rule is changed by deleting it and then adding the new one", async () => {
  const bucket = await makeNotifyBucket();
  await add(bucket, first, [{ actions, prefix: "a/", description: "one" }]);
  const changed = { actions, prefix: "a/", description: "two" };
  expect(await failure(add(bucket, first, [changed]))).toMatchObject(conflict);
  const [rule] = await rulesOf(bucket, first);
  await remove(bucket, first, { body: { ruleIds: [rule!.ruleId] } });
  await add(bucket, first, [changed]);
  expect(await rulesOf(bucket, first)).toMatchObject([changed]);
});

test("an added rule that can match an event of another rule of the queue is refused", async () => {
  const bucket = await makeNotifyBucket();
  await add(bucket, first, [{ actions, prefix: "a/", description: "one" }]);
  const before = await rulesOf(bucket, first);
  for (const rule of [
    { actions, prefix: "a/", description: "one" },
    { actions, prefix: "a/", description: "two" },
    { actions: ["PutObject", "CopyObject"], prefix: "a/" },
    { actions, prefix: "a/x/" },
    { actions },
    { actions, suffix: ".jpg" },
  ]) {
    const refused = add(bucket, first, [rule]);
    expect(await failure(refused), JSON.stringify(rule)).toMatchObject(
      conflict,
    );
  }
  expect(await rulesOf(bucket, first)).toEqual(before);
  await add(bucket, first, [{ actions: ["DeleteObject"], prefix: "a/" }]);
  await add(bucket, first, [
    { actions, prefix: "c/", suffix: ".jpg" },
    { actions, prefix: "c/", suffix: ".png" },
  ]);
  expect(await rulesOf(bucket, first)).toHaveLength(4);
});

test("rules on two queues can match the same events", async () => {
  const bucket = await makeNotifyBucket();
  await add(bucket, first, [{ actions }]);
  await add(bucket, second, [{ actions }]);
  for (const queue of [first, second]) {
    expect(await rulesOf(bucket, queue)).toMatchObject([
      { actions, prefix: "", suffix: "" },
    ]);
  }
});

test("a request with a refused rule adds none of its rules", async () => {
  const bucket = await makeNotifyBucket();
  await add(bucket, first, [{ actions, prefix: "a/" }]);
  const before = await rulesOf(bucket, first);
  for (const rules of [
    [
      { actions, prefix: "d/" },
      { actions, prefix: "a/" },
    ],
    [
      { actions, prefix: "e/" },
      { actions, prefix: "e/" },
    ],
  ]) {
    expect(await failure(add(bucket, first, rules))).toMatchObject(conflict);
  }
  for (const rules of [
    [],
    undefined,
    [{ prefix: "f/" }],
    [{ actions: [], prefix: "f/" }],
    [{ actions: ["Nope"], prefix: "f/" }],
    [{ actions: ["CopyObject", "CopyObject"], prefix: "f/" }],
  ]) {
    const refused = add(bucket, first, rules);
    expect(await failure(refused), JSON.stringify(rules)).toMatchObject(
      invalid,
    );
  }
  expect(await rulesOf(bucket, first)).toEqual(before);
});

test("the six actions are accepted, and ruleId and createdAt in a rule are ignored", async () => {
  const bucket = await makeNotifyBucket();
  const all = [
    "PutObject",
    "CopyObject",
    "DeleteObject",
    "CompleteMultipartUpload",
    "AbortMultipartUpload",
    "LifecycleDeletion",
  ];
  const createdAt = "2000-01-01T00:00:00.000Z";
  await add(bucket, first, [{ actions: all, ruleId: "mine", createdAt }]);
  const [rule] = await rulesOf(bucket, first);
  expect(rule!.actions.toSorted()).toEqual(all.toSorted());
  expect(rule!.ruleId).not.toBe("mine");
  expect(rule!.createdAt).not.toBe(createdAt);
});

test("a delete removes the listed rules of its queue, or all of them without a body", async () => {
  const bucket = await makeNotifyBucket();
  await add(bucket, first, [
    { actions, prefix: "a/" },
    { actions, prefix: "b/" },
    { actions, prefix: "c/" },
  ]);
  await add(bucket, second, [{ actions, prefix: "z/" }]);
  const [a, b, c] = await rulesOf(bucket, first);
  const [other] = await rulesOf(bucket, second);
  for (const body of [{}, { ruleIds: [] }]) {
    expect(await failure(remove(bucket, first, { body }))).toMatchObject({
      status: 400,
      code: "11021",
    });
  }
  await remove(bucket, first, { body: { ruleIds: ["unknown"] } });
  await remove(bucket, first, { body: { ruleIds: [other!.ruleId] } });
  expect(await rulesOf(bucket, first)).toEqual([a, b, c]);
  expect(await rulesOf(bucket, second)).toEqual([other]);
  await remove(bucket, first, { body: { ruleIds: [a!.ruleId, "unknown"] } });
  expect(await rulesOf(bucket, first)).toEqual([b, c]);
  await remove(bucket, first);
  expect(await failure(readQueue(bucket, first))).toMatchObject(
    notFound("11011"),
  );
  await remove(bucket, second, { body: { ruleIds: [other!.ruleId] } });
  expect(await failure(readAll(bucket))).toMatchObject(notFound("11015"));
  await remove(bucket, first);
});

test("a bucket has at most 100 rules across its queues", async () => {
  const bucket = await makeNotifyBucket();
  const rules = (from: number, count: number) =>
    Array.from({ length: count }, (_, index) => ({
      actions,
      prefix: `${String(from + index).padStart(4, "0")}/`,
    }));
  expect(await failure(add(bucket, first, rules(0, 101)))).toMatchObject(
    conflict,
  );
  await add(bucket, first, rules(0, 60));
  expect(await failure(add(bucket, second, rules(100, 41)))).toMatchObject(
    conflict,
  );
  await add(bucket, second, rules(100, 40));
  const over = await failure(add(bucket, second, rules(200, 1)));
  expect(over).toMatchObject(conflict);
  expect(over.message).toContain("more than the 100 of allowed rules");
  expect(await rulesOf(bucket, second)).toHaveLength(40);
});

test("an unknown queue can't get rules", async () => {
  const bucket = await makeNotifyBucket();
  const unknown = "0".repeat(32);
  expect(await failure(add(bucket, unknown, [{ actions }]))).toMatchObject(
    notFound("11000"),
  );
});

test("a missing bucket is refused with code 10085, and an eu bucket is reached only with the eu header", async () => {
  const bucket = await makeNotifyBucket("eu");
  const missing = { status: 400, code: "10085" };
  const absent = `${bucket}-absent`;
  for (const call of [
    () => readAll(absent),
    () => readQueue(absent, first),
    () => add(absent, first, [{ actions }]),
    () => remove(absent, first),
    () => add(bucket, first, [{ actions }]),
  ]) {
    expect(await failure(call())).toMatchObject(missing);
  }
  await add(bucket, first, [{ actions }], "eu");
  expect((await readQueue(bucket, first, "eu")).rules).toHaveLength(1);
  expect((await readAll(bucket, "eu")).queues).toHaveLength(1);
  expect(await failure(readAll(bucket))).toMatchObject(missing);
  await remove(bucket, first, { jurisdiction: "eu" });
});
