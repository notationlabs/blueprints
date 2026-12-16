import { expect, test } from "vitest";
import { axis, create, mutation, vectorize } from "../helpers.ts";

test("a new numeric metadata index includes a previously stored vector only after another upsert", async () => {
  const { at, processed, polling } = await create();
  const price = 1 + 2 ** -30;
  const row = {
    id: "a".repeat(62) + "é",
    namespace: "b".repeat(62) + "é",
    values: [price, ...axis(0).slice(1)],
    metadata: { price },
  };
  const untouched = { ...row, id: "untouched" };
  const write = async (body: (typeof row)[]) => {
    const result = await vectorize.upsertVectors({ ...at, body });
    await processed(mutation(result));
  };
  const read = async () => {
    const result = await vectorize.getVectorsByIds({
      ...at,
      ids: [row.id, untouched.id],
    });
    return result.sort((a, b) => a.id.localeCompare(b.id));
  };
  const query = () =>
    vectorize.queryVectors({
      ...at,
      namespace: row.namespace,
      vector: axis(0),
      filter: { price: { $gt: 1, $lte: price } },
      returnMetadata: "indexed",
      returnValues: true,
    });

  await write([row, untouched]);
  // Only the vector component rounds to float32. The range excludes 1.
  const stored = { ...row, values: axis(0) };
  const both = [stored, { ...stored, id: untouched.id }];
  await expect.poll(read, polling()).toEqual(both);
  const created = await vectorize.createMetadataIndex({
    ...at,
    propertyName: "price",
    indexType: "number",
  });
  await processed(mutation(created));
  await expect
    .poll(
      async () => (await vectorize.listMetadataIndexes(at)).metadataIndexes,
      polling(),
    )
    .toEqual([{ propertyName: "price", indexType: "Number" }]);
  expect(await read()).toEqual(both);
  expect(await query()).toEqual({ count: 0, matches: [] });

  await write([row]);
  await expect.poll(query, polling()).toEqual({
    count: 1,
    matches: [{ ...stored, score: 1 }],
  });
  expect(await read()).toEqual(both);
});
