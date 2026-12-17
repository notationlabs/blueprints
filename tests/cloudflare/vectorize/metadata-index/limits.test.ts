import { expect, test } from "vitest";
import { CloudflareQuotaExceededError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  create,
  expectError,
  failure,
  mutation,
  vectorize,
} from "../helpers.ts";

test("an index keeps ten metadata indexes, drops an eleventh that was queued with them and then refuses another", async () => {
  const { at, processed, polling } = await create();
  const add = (propertyName: string) =>
    vectorize.createMetadataIndex({ ...at, propertyName, indexType: "string" });
  const names = Array.from({ length: 11 }, (_, i) => "property_" + i);
  // Send the creates together so that Cloudflare queues all of them before it
  // processes the first. Each create returns a mutation ID.
  const queued = await Promise.all(names.map(add));
  expect(new Set(queued.map(mutation)).size).toBe(names.length);

  const list = async () =>
    (await vectorize.listMetadataIndexes(at)).metadataIndexes;
  await expect.poll(async () => (await list()).length, polling()).toBe(10);
  expectError(await failure(add("another")), CloudflareQuotaExceededError, {
    status: 400,
    code: "40003",
    message: "max number of metadata indexes reached",
  });

  // Deleting an index queues a mutation after every create. Once Cloudflare
  // processes it, the dropped create can no longer appear.
  const before = (await list()).map((entry) => entry.propertyName);
  const [removed, ...kept] = before;
  const deletion = await vectorize.deleteMetadataIndex({
    ...at,
    propertyName: removed,
  });
  await processed(mutation(deletion));
  await expect
    .poll(
      async () => (await list()).map((entry) => entry.propertyName).sort(),
      polling(),
    )
    .toEqual(kept.sort());
  expect(names).toEqual(expect.arrayContaining(before));
});
