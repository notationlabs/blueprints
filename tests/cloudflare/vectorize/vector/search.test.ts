import { expect, test } from "vitest";
import { axis, create, mutation, vectorize } from "../helpers.ts";

test("query uses vectorId or values, restricts the namespace and projects indexed or full metadata", async () => {
  const { at, processed, polling } = await create();
  const created = await vectorize.createMetadataIndex({
    ...at,
    propertyName: "category",
    indexType: "string",
  });
  await processed(mutation(created));
  const a = {
    id: "a",
    values: axis(0),
    namespace: "shop",
    metadata: { category: "footwear", size: 8 },
  };
  const b = {
    id: "b",
    values: axis(1),
    namespace: "shop",
    metadata: { category: "gloves", size: 9 },
  };
  const long = "x".repeat(63);
  const c = {
    id: "c",
    values: axis(2),
    namespace: "other",
    metadata: { category: long + "éabc" },
  };
  const plain = [3, 4, 5].map((i) => ({
    id: "plain-" + i,
    values: axis(i),
    metadata: { size: i },
  }));
  const inserted = await vectorize.insertVectors({
    ...at,
    body: [a, b, c, ...plain],
  });
  expect((await processed(mutation(inserted))).vectorCount).toBe(6);
  const search = { ...at, vector: a.values };
  await expect
    .poll(() => vectorize.queryVectors(search), polling())
    .toMatchObject({ count: 5 });
  const defaults = await vectorize.queryVectors(search);
  expect(defaults.count).toBe(5);
  expect(defaults.matches).toHaveLength(5);
  expect(defaults.matches[0]).toEqual({
    id: a.id,
    namespace: a.namespace,
    score: expect.any(Number),
  });
  for (const match of defaults.matches) {
    expect(match).not.toHaveProperty("values");
    expect(match).not.toHaveProperty("metadata");
  }
  const explicit = await vectorize.queryVectors({
    ...search,
    returnValues: false,
    returnMetadata: "none",
    filter: {},
  });
  expect(explicit.count).toBe(5);
  expect(explicit.matches[0]).toEqual(defaults.matches[0]);
  const zero = await vectorize.queryVectors({ ...search, topK: 0 });
  expect(zero.count).toBe(5);
  const noIndexedKeys = await vectorize.queryVectors({
    ...at,
    vector: plain[0].values,
    topK: 1,
    returnMetadata: "indexed",
  });
  expect(noIndexedKeys.matches).toEqual([
    { id: plain[0].id, score: expect.any(Number) },
  ]);
  const byIdRequest = {
    ...at,
    vectorId: a.id,
    namespace: a.namespace,
    returnValues: true,
    returnMetadata: "all",
  } as const;
  const byId = await vectorize.queryVectors(byIdRequest);
  expect(byId).toEqual({
    count: 2,
    matches: [
      { ...a, score: 1 },
      { ...b, score: 0 },
    ],
  });
  for (const vectorId of [b.id, "missing"]) {
    expect(
      await vectorize.queryVectors({
        ...byIdRequest,
        vector: a.values,
        vectorId,
      }),
    ).toEqual(byId);
  }
  const filtered = await vectorize.queryVectors({
    ...at,
    vector: a.values,
    namespace: "shop",
    filter: { category: { $eq: "gloves" } },
    topK: 1,
    returnMetadata: "indexed",
  });
  expect(filtered).toEqual({
    count: 1,
    matches: [
      {
        id: b.id,
        namespace: b.namespace,
        score: expect.any(Number),
        metadata: { category: "gloves" },
      },
    ],
  });
  const byCategory = await vectorize.queryVectors({
    ...at,
    vector: c.values,
    namespace: c.namespace,
    returnMetadata: "indexed",
  });
  expect(byCategory.matches[0].metadata).toEqual({ category: long });
  const missing = await vectorize.queryVectors({ ...at, vectorId: "missing" });
  expect(missing).toEqual({ count: 0, matches: [] });
  const unindexed = await vectorize.queryVectors({
    ...at,
    vector: a.values,
    filter: { size: 8 },
  });
  expect(unindexed).toEqual({ count: 0, matches: [] });
});
