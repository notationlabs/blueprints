import { expect, test } from "vitest";
import {
  CloudflareAlreadyExistsError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { expectLeftOut } from "../../../helpers.ts";
import {
  create,
  expectError,
  failure,
  mutation,
  vectorize,
} from "../helpers.ts";

test(
  "a nested property rejects duplicate creates and can use a different type after its delete mutation",
  { timeout: 20 * 60_000 },
  async ({ task }) => {
    const { at, processed, polling } = await create({}, task.timeout);
    const key = { ...at, propertyName: "product.category" };
    const reads: unknown[] = [];
    const list = async () => {
      const response = await vectorize.listMetadataIndexes(at);
      reads.push(response);
      return response;
    };
    const empty = { metadataIndexes: [] };
    expect(await list()).toEqual(empty);
    const created = await vectorize.createMetadataIndex({
      ...key,
      indexType: "string",
    });
    const progress = await processed(mutation(created));
    expect(progress.vectorCount).toBe(0);
    const listed = {
      metadataIndexes: [
        { propertyName: key.propertyName, indexType: "String" },
      ],
    };
    await expect.poll(list, polling()).toEqual(listed);

    for (const indexType of ["string", "number"] as const) {
      expectError(
        await failure(vectorize.createMetadataIndex({ ...key, indexType })),
        CloudflareAlreadyExistsError,
        {
          status: 400,
          code: "40004",
          message: "metadata index already exists for this name",
        },
      );
      await expect.poll(list, polling()).toEqual(listed);
    }
    const removed = await vectorize.deleteMetadataIndex(key);
    expect(mutation(removed)).not.toEqual(mutation(created));
    await processed(mutation(removed));
    await expect.poll(list, polling()).toEqual(empty);
    expectError(
      await failure(vectorize.deleteMetadataIndex(key)),
      CloudflareNotFoundError,
      {
        status: 400,
        code: "40005",
        message: "metadata index with name=product.category does not exist",
      },
    );
    const recreated = await vectorize.createMetadataIndex({
      ...key,
      indexType: "number",
    });
    await processed(mutation(recreated));
    await expect.poll(list, polling()).toEqual({
      metadataIndexes: [
        { propertyName: key.propertyName, indexType: "Number" },
      ],
    });
    expectLeftOut({ created, reads, removed, recreated }, at);
  },
);
