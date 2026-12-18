import { readBlueprints, writeBlueprint } from "../files/blueprints.ts";
import type { Passed } from "../files/tests.ts";
import { listCitations } from "../queries/citations.ts";

/**
 * Sets `verifiedAt` on each citation of a test that passed to the date of its
 * evidence, and returns the blueprints that changed.
 */
export async function recordVerifiedAt(passed: Passed) {
  const updated: { filePath: string; count: number }[] = [];
  for (const { filePath, blueprint } of readBlueprints()) {
    let count = 0;
    for (const { test } of listCitations(blueprint)) {
      const date = passed.get(test.path)?.get(test.name);
      if (!date || test.verifiedAt === date) continue;
      test.verifiedAt = date;
      count++;
    }
    if (count === 0) continue;
    await writeBlueprint(filePath, blueprint);
    updated.push({ filePath, count });
  }
  return updated;
}
