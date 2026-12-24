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
  // A later read can return an older list, so keep the one that has all ten.
  let before: string[] = [];
  await expect
    .poll(async () => {
      before = (await list()).map((entry) => entry.propertyName);
      return before.length;
    }, polling())
    .toBe(10);
  expectError(await failure(add("another")), CloudflareQuotaExceededError, {
    status: 400,
    code: "40003",
    message: "max number of metadata indexes reached",
  });

  // Deleting an index queues a mutation after every create. Once Cloudflare
  // processes it, the dropped create can no longer appear.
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

test("at the limit, a create returns the quota error for an indexed property, and for any property while a delete is queued", async () => {
  const { at, processed, polling } = await create();
  const add = (propertyName: string, indexType: "string" | "number") =>
    vectorize.createMetadataIndex({ ...at, propertyName, indexType });
  const names = Array.from({ length: 10 }, (_, i) => "property_" + i);
  const list = async () =>
    (await vectorize.listMetadataIndexes(at)).metadataIndexes
      .map((entry) => entry.propertyName)
      .sort();
  const refused = async (request: Promise<unknown>) =>
    expectError(await failure(request), CloudflareQuotaExceededError, {
      status: 400,
      code: "40003",
      message: "max number of metadata indexes reached",
    });

  let last = "";
  for (const name of names) last = mutation(await add(name, "string"));
  await processed(last);
  await expect.poll(list, polling()).toEqual(names);
  await refused(add(names[0], "string"));
  await refused(add(names[0], "number"));

  const removed = mutation(
    await vectorize.deleteMetadataIndex({ ...at, propertyName: names[0] }),
  );
  await refused(add(names[0], "string"));
  await refused(add("another", "string"));
  // Read the progress after the refusals, to show that the delete was still
  // queued when Cloudflare refused the creates.
  expect((await vectorize.getIndexInfo(at)).processedUpToMutation).toBe(last);
  await expect.poll(list, polling()).toEqual(names);

  await processed(removed);
  await expect.poll(list, polling()).toEqual(names.slice(1));
  mutation(await add("another", "string"));
});
