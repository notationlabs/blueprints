import { expect, test } from "vitest";
import { create, mutation, vectorize } from "../helpers.ts";

test("retries with the same or a different type can queue while a metadata index is pending", async () => {
  const { at, processed, polling } = await create();
  const key = { ...at, propertyName: "price" };
  const add = async (indexType: "number" | "string") =>
    mutation(await vectorize.createMetadataIndex({ ...key, indexType }));
  const list = async () =>
    (await vectorize.listMetadataIndexes(at)).metadataIndexes.sort((a, b) =>
      a.propertyName.localeCompare(b.propertyName),
    );

  // Once the index processes the first create, retries fail with 40004.
  const first = await add("number");
  const same = await add("number");
  const changed = await add("string");
  expect(new Set([first, same, changed]).size).toBe(3);
  expect(
    (await vectorize.getIndexInfo(at)).processedUpToMutation,
  ).toBeUndefined();
  expect(await list()).toEqual([]);

  await processed(changed);
  // A stale list could still show the initial type. Require a property
  // created after Cloudflare processed the last retry in the same read.
  const later = await vectorize.createMetadataIndex({
    ...at,
    propertyName: "active",
    indexType: "boolean",
  });
  await processed(mutation(later));
  await expect.poll(list, polling()).toEqual([
    { propertyName: "active", indexType: "Bool" },
    { propertyName: key.propertyName, indexType: "Number" },
  ]);
});
