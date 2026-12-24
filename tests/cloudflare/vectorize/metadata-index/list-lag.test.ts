import { setTimeout as delay } from "node:timers/promises";
import { expect, test } from "vitest";
import { create, mutation, vectorize } from "../helpers.ts";

test("a list with a new change can be followed by lists without it, even after the index reports the mutation", async () => {
  const { at, polling } = await create();
  const key = { ...at, propertyName: "price" };
  const entry = { propertyName: key.propertyName, indexType: "Number" };

  let afterProcessing = 0;

  /** Reads the list until it has stayed the same for 30 seconds, and fails unless the old entries came back. */
  async function watch(id: string, before: unknown[], after: unknown[]) {
    let processed = false;
    let changed = false;
    let returned = 0;
    let settled = Date.now();
    while (!processed || !changed || Date.now() - settled < 30_000) {
      // `polling` counts down to the deadline of the test.
      expect(polling().timeout, "time left").toBeGreaterThan(1);
      // Read the progress before the list, to show that Cloudflare had
      // processed the mutation when it returned the old entries.
      processed ||=
        (await vectorize.getIndexInfo(at)).processedUpToMutation === id;
      const { metadataIndexes } = await vectorize.listMetadataIndexes(at);
      expect([before, after]).toContainEqual(metadataIndexes);
      if (metadataIndexes.length === after.length) changed = true;
      else {
        if (changed) returned++;
        if (changed && processed) afterProcessing++;
        settled = Date.now();
      }
      await delay(300);
    }
    expect(returned).toBeGreaterThan(0);
  }

  // Sometimes the old entries stop coming back just before the index reports
  // the mutation, so repeat the changes until they come back after it.
  do {
    const created = await vectorize.createMetadataIndex({
      ...key,
      indexType: "number",
    });
    await watch(mutation(created), [], [entry]);
    const deleted = await vectorize.deleteMetadataIndex(key);
    await watch(mutation(deleted), [entry], []);
  } while (!afterProcessing);
});
