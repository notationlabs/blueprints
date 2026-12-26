import { afterAll, expect, test } from "vitest";
import { bucketName, removeBuckets, track } from "../helpers.ts";
import { childCalls, every, refusals } from "./children.ts";
import {
  allow,
  catalog,
  cleanUp,
  makeQueue,
  post,
  refusal,
  removeQueues,
} from "./support.ts";

const catalogs: string[] = [];
afterAll(() =>
  cleanUp(
    ...catalogs.map(
      (name) => () => allow(catalog("POST", name, "/delete"), "40401"),
    ),
    removeBuckets,
    removeQueues,
  ),
);

test("without the eu header, child calls don't find an eu bucket, and the catalog calls don't find it at all", async () => {
  const queue = await makeQueue();
  const name = track(bucketName("euonly"), "eu");
  await post({ name }, "eu");
  const calls = childCalls(name, queue);
  for (const group of [calls.read, calls.write]) {
    const expected = every(group, "404 10006");
    for (const key of Object.keys(expected)) {
      if (/notifications/i.test(key)) expected[key] = "400 10085";
    }
    expect(await refusals(group)).toEqual(expected);
  }
  catalogs.push(name);
  expect((await refusal(calls.catalog.enable())).code).toBe("40406");

  const us = track(bucketName("usonly"), "us");
  catalogs.push(us);
  await post({ name: us }, "us");
  expect((await refusal(catalog("POST", us, "/enable"))).code).toBe("40406");
});

test("with the eu header, child calls change only the eu bucket of a name, and a catalog is enabled on the default one", async () => {
  const queue = await makeQueue();
  const name = track(bucketName("pair"), "eu");
  track(name);
  catalogs.push(name);
  await post({ name }, "eu");
  await post({ name });
  const eu = childCalls(name, queue, "eu");
  const plain = childCalls(name, queue);
  const other = async () => ({
    lifecycle: (await plain.read.lifecycle()).result,
    lock: (await plain.read.lock()).result,
    customList: (await plain.read.customList()).result,
    jobs: (await plain.read.jobs()).result,
  });
  const before = await other();

  await eu.write.cors();
  await eu.write.lifecycle();
  await eu.write.lock();
  await eu.write.customPost();
  await eu.write.notifications();
  await eu.write.job();
  await eu.write.managed(true);

  expect(await other()).toEqual(before);
  expect((await refusal(plain.read.cors())).code).toBe("10059");
  expect((await refusal(plain.read.notifications())).code).toBe("11015");
  expect(((await eu.read.cors()).result as any).rules).toHaveLength(1);
  expect(((await eu.read.lock()).result as any).rules).toHaveLength(1);
  expect(((await eu.read.customList()).result as any).domains).toHaveLength(1);
  expect(((await eu.read.jobs()).result as any).jobs).toHaveLength(1);
  expect(((await eu.read.notifications()) as any).result.queues).toHaveLength(
    1,
  );
  const managed = (await eu.read.managed()).result as any;
  const plainManaged = (await plain.read.managed()).result as any;
  expect(managed.enabled).toBe(true);
  expect(plainManaged.enabled).toBe(false);
  expect(managed.bucketId).not.toBe(plainManaged.bucketId);
  expect(await refusal(eu.write.localUploads())).toEqual({
    status: 403,
    code: "10080",
    message: "Local uploads is not available for this jurisdiction.",
  });

  // The catalog calls take no jurisdiction, so they reach the default bucket.
  await eu.catalog.enable();
  expect((await plain.catalog.get()).result).toMatchObject({
    bucket: name,
    jurisdiction: "default",
  });
  await eu.remove.notifications();
});
