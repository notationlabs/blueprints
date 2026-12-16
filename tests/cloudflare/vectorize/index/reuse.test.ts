import { expect, test } from "vitest";
import { account, axis, create, mutation, vectorize } from "../helpers.ts";

test("reusing a populated index name yields the new configuration without the old vectors, metadata indexes or progress", async () => {
  const { at, result, processed, polling } = await create();
  const propertyName = "category";
  const indexed = await vectorize.createMetadataIndex({
    ...at,
    propertyName,
    indexType: "string",
  });
  mutation(indexed);
  const row = { id: "old", values: axis(0), metadata: { category: "shoes" } };
  const inserted = await vectorize.insertVectors({ ...at, body: [row] });
  const before = await processed(mutation(inserted));
  expect(before.vectorCount).toBe(1);
  const read = () => vectorize.getVectorsByIds({ ...at, ids: [row.id] });
  const properties = async () =>
    (await vectorize.listMetadataIndexes(at)).metadataIndexes;
  await expect.poll(read, polling()).toEqual([{ ...row, namespace: null }]);
  await expect
    .poll(properties, polling())
    .toEqual([{ propertyName, indexType: "String" }]);
  expect(await vectorize.getIndex(at)).toEqual(result);

  expect(await vectorize.deleteIndex(at)).toBeNull();
  const config = { dimensions: 64, metric: "euclidean" } as const;
  const next = await vectorize.createIndex({
    ...account,
    name: at.index_name,
    config,
  });
  expect(next.config).toEqual(config);
  expect(await vectorize.getIndex(at)).toEqual(next);
  await expect
    .poll(() => vectorize.getIndexInfo(at), polling())
    .toEqual({ dimensions: 64, vectorCount: 0 });
  await expect.poll(read, polling()).toEqual([]);
  await expect.poll(properties, polling()).toEqual([]);
});
