import { expect, test } from "vitest";
import {
  CloudflareAlreadyExistsError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  create,
  expectError,
  failure,
  mutation,
  vectorize,
} from "../helpers.ts";

const propertyName = "price";

test("a delete is refused while the create of its property is queued, and the create still takes effect", async () => {
  const { at, processed, polling } = await create();
  const list = async () =>
    (await vectorize.listMetadataIndexes(at)).metadataIndexes.sort((a, b) =>
      a.propertyName.localeCompare(b.propertyName),
    );

  mutation(
    await vectorize.createMetadataIndex({
      ...at,
      propertyName,
      indexType: "number",
    }),
  );
  expectError(
    await failure(vectorize.deleteMetadataIndex({ ...at, propertyName })),
    CloudflareNotFoundError,
    {
      status: 400,
      code: "40005",
      message: "metadata index with name=price does not exist",
    },
  );
  // Read the progress after the refusal, to show that the create was still
  // queued when Cloudflare refused the delete.
  expect(
    (await vectorize.getIndexInfo(at)).processedUpToMutation,
  ).toBeUndefined();
  expect(await list()).toEqual([]);

  // This create is queued after the refused delete. Once Cloudflare processes
  // it, the delete can no longer remove the property.
  const later = await vectorize.createMetadataIndex({
    ...at,
    propertyName: "active",
    indexType: "boolean",
  });
  await processed(mutation(later));
  await expect.poll(list, polling()).toEqual([
    { propertyName: "active", indexType: "Bool" },
    { propertyName, indexType: "Number" },
  ]);
});

test("a create is refused while the delete of its property is queued, and a second delete is accepted", async () => {
  const { at, processed, polling } = await create();
  const key = { ...at, propertyName };
  const list = async () =>
    (await vectorize.listMetadataIndexes(at)).metadataIndexes;
  const created = mutation(
    await vectorize.createMetadataIndex({ ...key, indexType: "number" }),
  );
  await processed(created);
  const listed = [{ propertyName, indexType: "Number" }];
  await expect.poll(list, polling()).toEqual(listed);

  const first = mutation(await vectorize.deleteMetadataIndex(key));
  for (const indexType of ["number", "string"] as const) {
    expectError(
      await failure(vectorize.createMetadataIndex({ ...key, indexType })),
      CloudflareAlreadyExistsError,
      {
        status: 400,
        code: "40004",
        message: "metadata index already exists for this name",
      },
    );
  }
  const second = mutation(await vectorize.deleteMetadataIndex(key));
  expect(second).not.toBe(first);
  // Read the progress after these calls, to show that the first delete was
  // still queued when Cloudflare answered them.
  expect((await vectorize.getIndexInfo(at)).processedUpToMutation).toBe(
    created,
  );
  await expect.poll(list, polling()).toEqual(listed);

  await processed(second);
  await expect.poll(list, polling()).toEqual([]);
});
