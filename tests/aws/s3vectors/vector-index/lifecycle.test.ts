import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  indexArn as buildArn,
} from "../../../../blueprints/aws/s3vectors/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  account,
  between,
  bucketSelector,
  client,
  failure,
  indexSelector,
  invalidIndexSelectors,
  invalid,
  name,
  notFound,
  region,
  required,
  resources,
  settings,
} from "../helpers.ts";

const { bucket, index } = resources();

test("GetIndex returns the same creation fields and inherited defaults by ARN and by the name pair", async () => {
  const { vectorBucketName, vectorBucketArn } = await bucket();
  const { indexName, indexArn } = await index({ vectorBucketArn, ...settings });
  const expected = buildArn({
    account: await account(),
    region,
    vectorBucketName,
    indexName,
  });
  expect(indexArn).toBe(expected);
  const read = (await client.getIndex({ indexArn })).index;
  expect(read).toEqual({
    vectorBucketName,
    ...settings,
    indexArn,
    creationTime: expect.any(Date),
    encryptionConfiguration: { sseType: "AES256" },
    indexMode: "ENHANCED",
  });
  expect(
    (await client.getIndex({ vectorBucketName, indexName })).index,
  ).toEqual(read);
  expect(
    (await client.listTagsForResource({ resourceArn: indexArn })).tags,
  ).toEqual({});
  for (const input of invalidIndexSelectors(
    vectorBucketName,
    indexName,
    indexArn,
  )) {
    await invalid(client.getIndex(input as never), indexSelector);
  }
});

test("An index name is unique per bucket and repeated creation cannot change the dimension or metric", async () => {
  const { vectorBucketName } = await bucket();
  const input = { ...settings, vectorBucketName };
  const { indexArn } = await index(input);
  const original = (await client.getIndex({ indexArn })).index;
  for (const change of [
    {},
    { dimension: 3 },
    { distanceMetric: "euclidean" as const },
  ]) {
    expectError(
      await failure(index({ ...input, ...change })),
      AwsAlreadyExistsError,
      {
        code: "ConflictException",
        status: 409,
        message: "An index with the specified name already exists",
      },
    );
    expect((await client.getIndex({ indexArn })).index).toEqual(original);
  }
  const other = await bucket();
  const created = await index({
    ...settings,
    vectorBucketName: other.vectorBucketName,
    dimension: 3,
  });
  expect(created.indexArn).not.toBe(indexArn);
  expect(
    (await client.getIndex({ indexArn: created.indexArn })).index,
  ).toMatchObject({ indexName: settings.indexName, dimension: 3 });
});

test("ListIndexes returns only summaries and paginates a name prefix under either bucket selector", async () => {
  const { vectorBucketName, vectorBucketArn } = await bucket();
  const expected = [];
  expect((await client.listIndexes({ vectorBucketArn })).indexes).toEqual([]);
  for (const indexName of ["doc.first", "doc.last", "other"]) {
    const { indexArn } = await index({
      vectorBucketName,
      ...settings,
      indexName,
    });
    const { creationTime } = (await client.getIndex({ indexArn })).index;
    if (indexName !== "other")
      expected.push({ indexName, indexArn, vectorBucketName, creationTime });
  }
  for (const parent of [{ vectorBucketName }, { vectorBucketArn }]) {
    const input = { ...parent, maxResults: 1, prefix: "doc." };
    const first = await client.listIndexes(input);
    expect(first.indexes).toHaveLength(1);
    expect(first.nextToken).toBeTruthy();
    const last = await client.listIndexes({
      ...input,
      nextToken: first.nextToken,
    });
    expect(last.nextToken).toBeUndefined();
    expect(
      [...first.indexes, ...last.indexes].sort((a, b) =>
        a.indexName.localeCompare(b.indexName),
      ),
    ).toEqual(expected);
  }
  await invalid(
    client.listIndexes({ vectorBucketArn, nextToken: "bad" }),
    "Invalid page token",
  );
  for (const maxResults of [0, 501])
    await invalid(
      client.listIndexes({ vectorBucketName, maxResults }),
      between("maxResults", 1, 500),
    );
});

test("A new index accepts ENHANCED through either selector and refuses a switch to CLASSIC", async () => {
  const { vectorBucketName } = await bucket();
  const { indexArn, indexName } = await index({
    vectorBucketName,
    ...settings,
  });
  const read = async () => (await client.getIndex({ indexArn })).index;
  const original = await read();
  expect(original.indexMode).toBe("ENHANCED");
  for (const selector of [{ indexArn }, { vectorBucketName, indexName }]) {
    await client.updateIndexMode({ ...selector, indexMode: "ENHANCED" });
    expect(await read()).toEqual(original);
  }
  for (const selector of invalidIndexSelectors(
    vectorBucketName,
    indexName,
    indexArn,
  )) {
    await invalid(
      client.updateIndexMode({ ...selector, indexMode: "ENHANCED" } as never),
      indexSelector,
    );
  }
  await invalid(
    client.updateIndexMode({ indexArn } as never),
    required("indexMode"),
  );
  await invalid(
    client.updateIndexMode({ indexArn, indexMode: "CLASSIC" }),
    "indexMode cannot be set to CLASSIC because the vector bucket does not support CLASSIC mode",
  );
  expect(await read()).toEqual(original);
});

test("CreateIndex and ListIndexes require exactly one existing bucket", async () => {
  const { vectorBucketName, vectorBucketArn } = await bucket();
  for (const selector of [{}, { vectorBucketName, vectorBucketArn }]) {
    await invalid(index({ ...settings, ...selector } as never), bucketSelector);
    await invalid(client.listIndexes(selector as never), bucketSelector);
  }
  await client.deleteVectorBucket({ vectorBucketName });
  for (const selector of [{ vectorBucketName }, { vectorBucketArn }]) {
    await notFound(index({ ...settings, ...selector }), "vector bucket");
    await notFound(client.listIndexes(selector), "vector bucket");
  }
});

test("Deleting by ARN or name pair removes the index and subsequent reads, updates and deletes return not found", async () => {
  const { vectorBucketName } = await bucket();
  for (const useArn of [true, false]) {
    const { indexName, indexArn } = await index({
      ...settings,
      vectorBucketName,
      indexName: name(),
    });
    const names = { vectorBucketName, indexName };
    for (const selector of invalidIndexSelectors(
      vectorBucketName,
      indexName,
      indexArn,
    )) {
      await invalid(client.deleteIndex(selector as never), indexSelector);
    }
    await client.deleteIndex(useArn ? { indexArn } : names);
    for (const selector of [names, { indexArn }]) {
      await notFound(client.getIndex(selector), "index");
      await notFound(
        client.updateIndexMode({ ...selector, indexMode: "ENHANCED" }),
        "index",
      );
      await notFound(
        client.updateMetadataConfiguration({
          ...selector,
          add: { textSearchConfigurations: [{ metadataKey: "title" }] },
        }),
        "index",
      );
      await notFound(client.deleteIndex(selector), "index");
    }
  }
  expect((await client.listIndexes({ vectorBucketName })).indexes).toEqual([]);
});

test(
  "Deleting a populated index allows immediate reuse of its ARN without the deleted vectors or tags",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const input = { ...settings, vectorBucketName };
    const { indexArn } = await index({ ...input, tags: { keep: "no" } });
    const vector = { key: "former", data: { float32: [0, 1] } };
    await client.putVectors({ indexArn, vectors: [vector] });
    const read = async () =>
      (await client.getVectors({ indexArn, keys: [vector.key] })).vectors;
    expect(await read()).toEqual([{ key: vector.key }]);
    await client.deleteIndex({ indexArn });
    expect((await index({ ...input, dimension: 3 })).indexArn).toBe(indexArn);
    expect((await client.getIndex({ indexArn })).index.dimension).toBe(3);
    expect(await read()).toEqual([]);
    expect(
      (await client.listTagsForResource({ resourceArn: indexArn })).tags,
    ).toEqual({});
  },
);
