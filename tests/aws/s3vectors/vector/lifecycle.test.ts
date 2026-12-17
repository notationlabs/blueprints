import type { GetIndexInput } from "../../../../blueprints/aws/s3vectors/index.ts";
import { expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import {
  client,
  indexSelector,
  invalidIndexSelectors,
  invalid,
  notFound,
  resources,
  settings,
} from "../helpers.ts";

const { bucket, index } = resources();

test(
  "PutVectors rounds to float32, replaces data and metadata and clears omitted metadata without touching other keys",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexArn, indexName } = await index({
      vectorBucketName,
      ...settings,
    });
    const names = { vectorBucketName, indexName };
    const metadata = {
      keep: "old",
      drop: 4,
      ready: true,
      labels: ["a", "b"],
      weights: [1, 2.5],
    };
    const a = { key: "a", data: { float32: [1 / 3, -1.23456789] }, metadata };
    const b = { key: "b", data: { float32: [0, 1] } };
    const read = async () =>
      (
        await client.getVectors({
          ...names,
          keys: ["a", "b"],
          returnData: true,
          returnMetadata: true,
        })
      ).vectors.sort((a, b) => a.key.localeCompare(b.key));
    const stored = { ...a, data: { float32: a.data.float32.map(Math.fround) } };
    const other = { ...b, metadata: {} };
    await client.putVectors({ indexArn, vectors: [a, b] });
    expect(await read()).toEqual([stored, other]);
    expect(
      (
        await client.listVectors({
          indexArn,
          returnData: true,
          returnMetadata: true,
        })
      ).vectors.sort((a, b) => a.key.localeCompare(b.key)),
    ).toEqual([stored, other]);
    await client.putVectors({ ...names, vectors: [a] });
    expect(await read()).toEqual([stored, other]);
    const changed = {
      key: "a",
      data: { float32: [1, 0] },
      metadata: { keep: "new" },
    };
    await client.putVectors({ ...names, vectors: [changed] });
    expect(await read()).toEqual([changed, other]);
    const replacement = { key: "a", data: { float32: [-1, 0] } };
    await client.putVectors({ indexArn, vectors: [replacement] });
    expect(await read()).toEqual([{ ...replacement, metadata: {} }, other]);
    await client.putVectors({ indexArn, vectors: [changed] });
    expect(await read()).toEqual([changed, other]);
    await client.putVectors({
      indexArn,
      vectors: [{ ...replacement, metadata: {} }],
    });
    expect(await read()).toEqual([{ ...replacement, metadata: {} }, other]);
  },
);

test(
  "GetVectors and ListVectors default to keys and project data and metadata independently",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexName, indexArn } = await index({
      vectorBucketName,
      ...settings,
    });
    const key = "docs/part #1";
    const data = { float32: [1, 0] };
    const metadata = { language: "fr" };
    const written = await client.putVectors({
      indexArn,
      vectors: [{ key, data, metadata }],
    });
    for (const flags of [
      {},
      { returnData: false, returnMetadata: false },
      { returnData: true },
      { returnMetadata: true },
      { returnMetadata: true, returnData: true },
    ]) {
      const expected = [
        {
          key,
          ...(flags.returnData && { data }),
          ...(flags.returnMetadata && { metadata }),
        },
      ];
      const read = await client.getVectors({ indexArn, keys: [key], ...flags });
      const listed = await client.listVectors({
        vectorBucketName,
        indexName,
        ...flags,
      });
      expect(read.vectors).toEqual(expected);
      expect(listed.vectors).toEqual(expected);
      expectLeftOut({ GetVectors: read, ListVectors: listed }, { indexArn });
    }
    const queried = await client.queryVectors({
      indexArn,
      queryVector: data,
      topK: 1,
      returnMetadata: true,
      returnDistance: true,
      returnScores: true,
    });
    expect(queried.vectors[0]?.key).toBe(key);
    expectLeftOut(
      {
        PutVectors: written,
        QueryVectors: queried,
        DeleteVectors: await client.deleteVectors({ indexArn, keys: [key] }),
      },
      { indexArn },
    );
  },
);

test(
  "Reads skip missing keys and collapse duplicates while repeated deletes of absent keys succeed",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexName, indexArn } = await index({
      ...settings,
      vectorBucketName,
    });
    const names = { vectorBucketName, indexName };
    const read = async (...keys: string[]) =>
      (await client.getVectors({ indexArn, keys })).vectors;
    expect(await read("a", "b")).toEqual([]);
    const data = { float32: [1, 0] };
    await client.putVectors({
      ...names,
      vectors: [
        { key: "a", data },
        { key: "b", data },
      ],
    });
    expect(await read("a", "missing", "a")).toEqual([{ key: "a" }]);
    await client.deleteVectors({ ...names, keys: ["a", "missing"] });
    expect(await read("a", "b")).toEqual([{ key: "b" }]);
    expect((await client.listVectors({ indexArn })).vectors).toEqual([
      { key: "b" },
    ]);
    expect(
      (await client.queryVectors({ indexArn, topK: 2, queryVector: data }))
        .vectors,
    ).toEqual([{ key: "b" }]);
    await client.deleteVectors({ indexArn, keys: ["a"] });
    await client.deleteVectors({ indexArn, keys: ["b"] });
    expect(await read("b")).toEqual([]);
    expect((await client.listVectors({ indexArn })).vectors).toEqual([]);
    expect(
      (await client.queryVectors({ indexArn, topK: 1, queryVector: data }))
        .vectors,
    ).toEqual([]);
  },
);

test(
  "The same key identifies independent vectors in different indexes",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const left = await index({
      vectorBucketName,
      ...settings,
      indexName: "left",
    });
    const right = await index({
      vectorBucketName,
      ...settings,
      indexName: "right",
    });
    const key = "shared";
    for (const [indexArn, first] of [
      [left.indexArn, 1],
      [right.indexArn, -1],
    ] as const) {
      await client.putVectors({
        indexArn,
        vectors: [{ key, data: { float32: [first, 0] } }],
      });
    }
    const read = async (indexArn: string) =>
      (await client.getVectors({ indexArn, keys: [key], returnData: true }))
        .vectors;
    expect(await read(left.indexArn)).toEqual([
      { key, data: { float32: [1, 0] } },
    ]);
    expect(await read(right.indexArn)).toEqual([
      { key, data: { float32: [-1, 0] } },
    ]);
    await client.deleteVectors({ indexArn: left.indexArn, keys: [key] });
    expect(await read(left.indexArn)).toEqual([]);
    expect(await read(right.indexArn)).toEqual([
      { key, data: { float32: [-1, 0] } },
    ]);
  },
);

test(
  "All vector calls reject incomplete or combined selectors and report a deleted index",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexName, indexArn } = await index({
      ...settings,
      vectorBucketName,
    });
    const data = { float32: [1, 0] };
    const calls = [
      (address: GetIndexInput) =>
        client.putVectors({ ...address, vectors: [{ key: "k", data }] }),
      (address: GetIndexInput) =>
        client.getVectors({ ...address, keys: ["k"] }),
      (address: GetIndexInput) => client.listVectors(address),
      (address: GetIndexInput) =>
        client.queryVectors({ ...address, topK: 1, queryVector: data }),
      (address: GetIndexInput) =>
        client.deleteVectors({ ...address, keys: ["k"] }),
    ];
    for (const call of calls) {
      for (const address of invalidIndexSelectors(
        vectorBucketName,
        indexName,
        indexArn,
      )) {
        await invalid(call(address as never), indexSelector);
      }
    }
    await client.deleteIndex({ indexArn });
    for (const call of calls) await notFound(call({ indexArn }), "index");
  },
);
