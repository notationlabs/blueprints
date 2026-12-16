import { expect, test } from "vitest";
import { create, mutation, vectorize } from "../helpers.ts";

test("retries with the same or a different type can queue while a metadata index is pending", async () => {
  const { at, processed, polling } = await create();
  const key = { ...at, propertyName: "price" };
  const add = async (indexType: "number" | "string") =>
    mutation(await vectorize.createMetadataIndex({ ...key, indexType }));
  const list = () => vectorize.listMetadataIndexes(at);

  // Once the index processes the first create, retries fail with 40004.
  const first = await add("number");
  const same = await add("number");
  const changed = await add("string");
  expect(new Set([first, same, changed]).size).toBe(3);
  expect(
    (await vectorize.getIndexInfo(at)).processedUpToMutation,
  ).toBeUndefined();
  expect(await list()).toEqual({ metadataIndexes: [] });

  await processed(changed);
  await expect.poll(list, polling()).toEqual({
    metadataIndexes: [{ propertyName: key.propertyName, indexType: "Number" }],
  });
});
