import { expect, test } from "vitest";
import {
  account,
  client,
  invalid,
  lengthBetween,
  name,
  notFound,
  region,
  required,
  resources,
  settings,
} from "../helpers.ts";
import {
  indexArn as buildIndexArn,
  vectorBucketArn as buildBucketArn,
} from "../../../../blueprints/aws/s3vectors/index.ts";

const { bucket, index } = resources();

test("Bucket and index tags are independent maps that merge changes, replace values and remove only named keys", async () => {
  const tags = { keep: "old", change: "before" };
  const { vectorBucketName, vectorBucketArn } = await bucket({
    vectorBucketName: name(),
    tags,
  });
  const { indexName, indexArn } = await index({
    ...settings,
    vectorBucketArn,
    tags,
  });
  const parent = { vectorBucketName, account: await account(), region };
  expect(buildBucketArn(parent)).toBe(vectorBucketArn);
  expect(buildIndexArn({ ...parent, indexName })).toBe(indexArn);
  const read = async (resourceArn: string) =>
    (await client.listTagsForResource({ resourceArn })).tags;
  const snapshot = async () => [
    (await client.getVectorBucket({ vectorBucketArn })).vectorBucket,
    (await client.getIndex({ indexArn })).index,
  ];
  const original = await snapshot();
  for (const resourceArn of [vectorBucketArn, indexArn]) {
    expect(await read(resourceArn)).toEqual(tags);
    await client.tagResource({
      resourceArn,
      tags: { change: "after", extra: "" },
    });
    expect(await read(resourceArn)).toEqual({
      keep: "old",
      change: "after",
      extra: "",
    });
    expect(await snapshot()).toEqual(original);
    await client.untagResource({
      resourceArn,
      tagKeys: ["keep", "extra", "absent"],
    });
    expect(await read(resourceArn)).toEqual({ change: "after" });
    expect(await snapshot()).toEqual(original);
    await client.untagResource({ resourceArn, tagKeys: ["change"] });
    expect(await read(resourceArn)).toEqual({});
  }
  expect(await read(vectorBucketArn)).toEqual({});
});

test("Tag writes reject omitted or empty maps and a 51st tag, and untagging needs keys", async () => {
  const { vectorBucketArn: resourceArn } = await bucket();
  const tags = Object.fromEntries(
    Array.from({ length: 50 }, (_, n) => ["k" + n, "value"]),
  );
  await invalid(client.tagResource({ resourceArn } as never), required("tags"));
  await invalid(
    client.tagResource({ resourceArn, tags: {} }),
    "Tags must not be empty",
  );
  await invalid(
    client.untagResource({ resourceArn } as never),
    required("tagKeys"),
  );
  await invalid(
    client.untagResource({ resourceArn, tagKeys: [] }),
    required("tagKeys"),
  );
  await client.tagResource({ resourceArn, tags });
  expect((await client.listTagsForResource({ resourceArn })).tags).toEqual(
    tags,
  );
  await invalid(
    client.tagResource({ resourceArn, tags: { extra: "" } }),
    "Too many tags specified",
  );
  expect((await client.listTagsForResource({ resourceArn })).tags).toEqual(
    tags,
  );
});

test("All tag calls report a missing bucket or a missing index after deletion", async () => {
  const { vectorBucketName, vectorBucketArn } = await bucket();
  const { indexArn } = await index({ ...settings, vectorBucketName });
  for (const [resourceArn, resource] of [
    [indexArn, "index"],
    [vectorBucketArn, "vector bucket"],
  ] as const) {
    if (resource === "index") await client.deleteIndex({ indexArn });
    else await client.deleteVectorBucket({ vectorBucketArn });
    await notFound(client.listTagsForResource({ resourceArn }), resource);
    await notFound(
      client.tagResource({ resourceArn, tags: { k: "v" } }),
      resource,
    );
    await notFound(
      client.untagResource({ resourceArn, tagKeys: ["k"] }),
      resource,
    );
  }
});

test("Creating buckets and indexes checks reserved tag keys, lengths and tag count, as does TagResource", async () => {
  const { vectorBucketName, vectorBucketArn } = await bucket();
  const { indexArn } = await index({ vectorBucketName, ...settings });
  const many = Object.fromEntries(
    Array.from({ length: 51 }, (_, i) => ["tag" + i, "value"]),
  );
  const requests = [
    (tags: Record<string, string>) =>
      bucket({ vectorBucketName: name(), tags }),
    (tags: Record<string, string>) =>
      index({ ...settings, vectorBucketName, indexName: name(), tags }),
    (tags: Record<string, string>) =>
      client.tagResource({ resourceArn: vectorBucketArn, tags }),
    (tags: Record<string, string>) =>
      client.tagResource({ resourceArn: indexArn, tags }),
  ];
  for (const send of requests) {
    await invalid(
      send({ "aws:tag": "reserved" }),
      "System tags cannot be added/updated by requester",
    );
    await invalid(send(many), "Too many tags specified");
    for (const key of ["", "k".repeat(129)])
      await invalid(
        send({ [key]: "v" }),
        "1 validation error detected. Value with length {length} at '/tags' failed to satisfy constraint: Member must have length between 1 and 128, inclusive",
      );
    await invalid(
      send({ long: "v".repeat(257) }),
      lengthBetween("tags/long", 0, 256),
    );
    await invalid(
      send({ "<": "v" }),
      "1 validation error detected. Value at '/tags' failed to satisfy constraint: Member must satisfy regular expression pattern: {pattern}",
    );
  }
  for (const resourceArn of [vectorBucketArn, indexArn]) {
    expect((await client.listTagsForResource({ resourceArn })).tags).toEqual(
      {},
    );
  }
});
