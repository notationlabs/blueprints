import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import { queueName, queues, sqs } from "./helpers.ts";

const made = queues();
afterAll(() => made.destroyAll());

/** Every URL that ListQueues lists for the prefix, one page at a time. */
async function pages(prefix: string, MaxResults?: number) {
  const listed: { QueueUrls?: string[]; NextToken?: string }[] = [];
  let NextToken: string | undefined;
  do {
    const page = await sqs.listQueues({
      QueueNamePrefix: prefix,
      MaxResults,
      NextToken,
    });
    listed.push(page);
    NextToken = page.NextToken;
  } while (NextToken);
  return listed;
}

/** Polls ListQueues until it lists every URL, and returns the time taken. */
async function untilListed(prefix: string, urls: string[]): Promise<number> {
  const start = Date.now();
  for (;;) {
    const { QueueUrls } = await sqs.listQueues({ QueueNamePrefix: prefix });
    if (urls.every((url) => QueueUrls?.includes(url))) {
      return Date.now() - start;
    }
    if (Date.now() - start > 120_000) {
      throw new Error(`not listed after 120 s: ${urls}`);
    }
    await sleep(250);
  }
}

test("a just-created queue is listed by ListQueues at once", async () => {
  const prefix = `${queueName("list-lag")}-`;
  const created = Date.now();
  const url = await made.create({ QueueName: `${prefix}a` });
  const createCall = Date.now() - created;
  const { QueueUrls } = await sqs.listQueues({ QueueNamePrefix: prefix });
  const waited = await untilListed(prefix, [url]);
  console.log(
    `CreateQueue took ${createCall} ms; listed after ${waited} ms more`,
  );
  expect(QueueUrls).toEqual([url]);
});

test("ListQueues with MaxResults 1 returns one URL per page, in name order, with a NextToken on every page but the last", async () => {
  const prefix = `${queueName("list-page")}-`;
  // Created out of name order, so that name order is not creation order.
  const c = await made.create({ QueueName: `${prefix}c` });
  const a = await made.create({ QueueName: `${prefix}a` });
  const b = await made.create({ QueueName: `${prefix}b` });
  await untilListed(prefix, [a, b, c]);

  const listed = await pages(prefix, 1);
  expect(listed.map((page) => page.QueueUrls)).toEqual([[a], [b], [c]]);
  expect(listed.slice(0, -1).every((page) => page.NextToken)).toBe(true);
  expect(listed.at(-1)).not.toHaveProperty("NextToken");
});

test("ListQueues without MaxResults returns every match in name order and no NextToken", async () => {
  const prefix = `${queueName("list-all")}-`;
  const c = await made.create({ QueueName: `${prefix}c` });
  const a = await made.create({ QueueName: `${prefix}a` });
  const b = await made.create({ QueueName: `${prefix}b` });
  await untilListed(prefix, [a, b, c]);

  const response = await sqs.listQueues({ QueueNamePrefix: prefix });
  expect(response.QueueUrls).toEqual([a, b, c]);
  expect(response).not.toHaveProperty("NextToken");
});

test("ListQueues's QueueNamePrefix is case-sensitive", async () => {
  const prefix = `${queueName("list-case")}-`;
  const url = await made.create({ QueueName: `${prefix}a` });
  await untilListed(prefix, [url]);

  const upper = await sqs.listQueues({ QueueNamePrefix: prefix.toUpperCase() });
  expect(upper.QueueUrls ?? []).not.toContain(url);
  expect(upper).not.toHaveProperty("QueueUrls");
});
