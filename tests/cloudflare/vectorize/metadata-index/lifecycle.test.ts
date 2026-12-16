import { expect, test } from "vitest";
import { create, mutation, vectorize } from "../helpers.ts";

test("number and boolean indexes have distinct keys and list returns the stored type spellings", async () => {
  const { at, processed, polling } = await create();
  const list = async () =>
    (await vectorize.listMetadataIndexes(at)).metadataIndexes.sort((a, b) =>
      a.propertyName.localeCompare(b.propertyName),
    );
  const weight = await vectorize.createMetadataIndex({
    ...at,
    propertyName: "weight",
    indexType: "number",
  });
  mutation(weight);
  const active = await vectorize.createMetadataIndex({
    ...at,
    propertyName: "active",
    indexType: "boolean",
  });
  await processed(mutation(active));
  await expect.poll(list, polling()).toEqual([
    { propertyName: "active", indexType: "Bool" },
    { propertyName: "weight", indexType: "Number" },
  ]);
  const removed = await vectorize.deleteMetadataIndex({
    ...at,
    propertyName: "weight",
  });
  await processed(mutation(removed));
  await expect
    .poll(list, polling())
    .toEqual([{ propertyName: "active", indexType: "Bool" }]);
});

test("create accepts capitalized types and the num and bool aliases", async () => {
  const { at } = await create();
  for (const indexType of [
    "String",
    "Number",
    "Bool",
    "Boolean",
    "num",
    "bool",
  ] as const) {
    const created = await vectorize.createMetadataIndex({
      ...at,
      propertyName: "test_" + indexType,
      indexType,
    });
    mutation(created);
  }
});
