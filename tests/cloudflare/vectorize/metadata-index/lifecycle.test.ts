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

test("create accepts capitalized types and the num and bool aliases and list returns one spelling per type", async () => {
  const { at, processed, polling } = await create();
  const types = [
    ["String", "String"],
    ["Number", "Number"],
    ["num", "Number"],
    ["Bool", "Bool"],
    ["Boolean", "Bool"],
    ["bool", "Bool"],
  ] as const;
  let last = "";
  for (const [indexType] of types) {
    const created = await vectorize.createMetadataIndex({
      ...at,
      propertyName: "test_" + indexType,
      indexType,
    });
    last = mutation(created);
  }
  await processed(last);
  await expect
    .poll(async () => {
      const { metadataIndexes } = await vectorize.listMetadataIndexes(at);
      return Object.fromEntries(
        metadataIndexes.map((x) => [x.propertyName, x.indexType]),
      );
    }, polling())
    .toEqual(
      Object.fromEntries(
        types.map(([sent, stored]) => ["test_" + sent, stored]),
      ),
    );
});
