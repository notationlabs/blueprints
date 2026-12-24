import { afterAll, expect, test } from "vitest";
import {
  call,
  CloudflareError,
  CloudflareNotFoundError,
  CloudflarePreconditionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  bucketName,
  cleanUp,
  deleteQueue,
  expectError,
  failure,
  hyphenated,
  makeBucket,
  makeQueue,
  missingQueueId,
  on,
  r2,
} from "./helpers.ts";

afterAll(cleanUp);

const rules = [{ actions: ["PutObject" as const] }];

test("a bucket with notification rules can't be deleted or emptied until the rules are removed", async () => {
  const [bucket, queue] = [
    await makeBucket("en-block"),
    await makeQueue("en-block"),
  ];
  const target = on(bucket, queue);
  await r2.addEventNotificationRules({ ...target, rules });

  expectError(
    await failure(
      r2.deleteBucket({ account_id: accountId, bucket_name: bucket }),
    ),
    CloudflarePreconditionError,
    { kind: "refused", code: "10034", status: 409, callMayHaveApplied: false },
  );
  const jobs = await failure(
    call("POST /accounts/{account_id}/r2/buckets/{bucket_name}/jobs", {
      path: { account_id: accountId, bucket_name: bucket },
      body: { jobType: "prefixDelete", prefix: "" },
    }),
  );
  expect(jobs.status).toBe(409);
  expect(jobs.code).toBe("10083");
  await r2.getBucket({ account_id: accountId, bucket_name: bucket });
  expect((await r2.getEventNotificationRules(target)).rules).toHaveLength(1);

  await r2.deleteEventNotificationRules(target);
  await r2.deleteBucket({ account_id: accountId, bucket_name: bucket });
});

test("a queue that receives notifications can't be deleted until the rules are removed", async () => {
  const [bucket, queue] = [
    await makeBucket("en-queue"),
    await makeQueue("en-queue"),
  ];
  await r2.addEventNotificationRules({ ...on(bucket, queue), rules });
  const refused = await failure(deleteQueue(queue));
  expect(refused.status).toBe(400);
  expect(refused.code).toBe("11017");
  expect(
    (await r2.getEventNotificationRules(on(bucket, queue))).rules,
  ).toHaveLength(1);
  await r2.deleteEventNotificationRules(on(bucket, queue));
  await deleteQueue(queue);
  await expect(failure(deleteQueue(queue))).resolves.toBeInstanceOf(
    CloudflareError,
  );
});

test("a missing queue is refused with 404, and a missing bucket with 400", async () => {
  const [bucket, queue] = [
    await makeBucket("en-miss"),
    await makeQueue("en-miss"),
  ];
  const noQueue = { kind: "not found", code: "11000", status: 404 };
  const noBucket = { kind: "not found", code: "10085", status: 400 };
  const gone = bucketName("en-none");

  for (const [name, id, expected] of [
    [bucket, missingQueueId, noQueue],
    [gone, queue, noBucket],
  ] as const) {
    expectError(
      await failure(r2.addEventNotificationRules({ ...on(name, id), rules })),
      CloudflareNotFoundError,
      expected,
    );
    expectError(
      await failure(r2.deleteEventNotificationRules(on(name, id))),
      CloudflareNotFoundError,
      expected,
    );
  }
  expectError(
    await failure(r2.getEventNotificationRules(on(gone, queue))),
    CloudflareNotFoundError,
    noBucket,
  );
  expectError(
    await failure(
      r2.listEventNotificationRules({
        account_id: accountId,
        bucket_name: gone,
      }),
    ),
    CloudflareNotFoundError,
    noBucket,
  );
});

test("the calls accept the queue ID with or without hyphens", async () => {
  const [bucket, queue] = [await makeBucket("en-id"), await makeQueue("en-id")];
  await r2.addEventNotificationRules({
    ...on(bucket, hyphenated(queue)),
    rules,
  });
  const plain = await r2.getEventNotificationRules(on(bucket, queue));
  expect(plain.queueId).toBe(hyphenated(queue));
  expect(
    await r2.getEventNotificationRules(on(bucket, hyphenated(queue))),
  ).toEqual(plain);
  await r2.deleteEventNotificationRules(on(bucket, hyphenated(queue)));
  expectError(
    await failure(r2.getEventNotificationRules(on(bucket, queue))),
    CloudflareNotFoundError,
    { kind: "not found", code: "11015", status: 404 },
  );
});

test("the rules of an eu bucket need the eu header", async () => {
  const [bucket, queue] = [
    await makeBucket("en-eu", "eu"),
    await makeQueue("en-eu"),
  ];
  const noBucket = { kind: "not found", code: "10085", status: 400 };
  expectError(
    await failure(
      r2.addEventNotificationRules({ ...on(bucket, queue), rules }),
    ),
    CloudflareNotFoundError,
    noBucket,
  );
  await r2.addEventNotificationRules({ ...on(bucket, queue, "eu"), rules });
  expect(
    (await r2.getEventNotificationRules(on(bucket, queue, "eu"))).rules,
  ).toHaveLength(1);
  expectError(
    await failure(r2.getEventNotificationRules(on(bucket, queue))),
    CloudflareNotFoundError,
    noBucket,
  );
});
