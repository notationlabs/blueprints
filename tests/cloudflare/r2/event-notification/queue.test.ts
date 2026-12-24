import { afterAll, expect, test } from "vitest";
import {
  bucketCall,
  deleteObjects,
  failure,
  putObject,
  settle,
} from "../helpers.ts";
import {
  add,
  cleanUp,
  makeNotifyBucket,
  makeQueue,
  queueCall,
  readAll,
  remove,
  rulesOf,
} from "./setup.ts";

let delivery: { bucket: string; keys: string[] } | undefined;
afterAll(async () => {
  if (delivery) {
    await settle(deleteObjects(delivery.bucket, delivery.keys));
  }
  await cleanUp();
}, 120_000);

const actions = ["PutObject"];
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

test("a queue with rules lists the bucket as a producer and can't be deleted, and the bucket can't be deleted", async () => {
  const bucket = await makeNotifyBucket();
  const queue = await makeQueue();
  const producers = async () =>
    (await queueCall("GET", queue)).result.producers;
  expect(await producers()).toEqual([]);
  await add(bucket, queue, [{ actions }]);
  expect(await producers()).toEqual([
    { type: "r2_bucket", bucket_name: bucket },
  ]);
  expect(await failure(queueCall("DELETE", queue))).toMatchObject({
    status: 400,
    code: "11017",
  });
  expect(await failure(bucketCall("DELETE", bucket))).toMatchObject({
    status: 409,
    code: "10034",
  });
  expect(await rulesOf(bucket, queue)).toHaveLength(1);
  await remove(bucket, queue);
  expect(await producers()).toEqual([]);
  expect(await failure(readAll(bucket))).toMatchObject({ code: "11015" });
  await queueCall("DELETE", queue);
  await bucketCall("DELETE", bucket);
});

test(
  "a queue receives a message for an upload while a rule matches it, and none after the rule is deleted",
  { timeout: 300_000 },
  async () => {
    const bucket = await makeNotifyBucket();
    const queue = await makeQueue();
    delivery = { bucket, keys: [] };
    await queueCall("POST", queue, "/consumers", { type: "http_pull" });
    const keys = async () => {
      const { messages = [] } = (
        await queueCall<{
          messages?: { body: string; lease_id: string }[];
        }>("POST", queue, "/messages/pull", { batch_size: 100 })
      ).result;
      if (messages.length > 0) {
        await queueCall("POST", queue, "/messages/ack", {
          acks: messages.map(({ lease_id }) => ({ lease_id })),
        });
      }
      // A JSON body is base64 in a pull answer unless it was sent as text.
      return messages.map(({ body }) => {
        const text = body.startsWith("{")
          ? body
          : Buffer.from(body, "base64").toString();
        return (JSON.parse(text) as { object: { key: string } }).object.key;
      });
    };
    const upload = async (key: string) => {
      delivery!.keys.push(key);
      await putObject(bucket, key);
    };

    await add(bucket, queue, [{ actions, prefix: "in-" }]);
    let count = 0;
    await expect
      .poll(
        async () => {
          await upload(`in-${count++}`);
          await sleep(3_000);
          return (await keys()).length;
        },
        { timeout: 120_000, interval: 3_000 },
      )
      .toBeGreaterThan(0);

    await remove(bucket, queue);
    await sleep(30_000);
    await keys();
    await upload("in-after");
    const received: string[] = [];
    for (let pull = 0; pull < 6; pull++) {
      await sleep(5_000);
      received.push(...(await keys()));
    }
    expect(received).not.toContain("in-after");
  },
);
