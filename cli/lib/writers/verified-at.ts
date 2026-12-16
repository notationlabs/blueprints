import { today } from "../../utils/date.ts";
import { readBlueprints, writeBlueprint } from "../files/blueprints.ts";
import { listCitations } from "../queries/citations.ts";

/**
 * Sets `verifiedAt` to today on each citation of a test that passed, and
 * returns the blueprints that changed.
 */
export async function recordVerifiedAt(
  passed: Map<string, Set<string>>,
  scope?: string,
) {
  const date = today();
  const updated: { filePath: string; count: number }[] = [];
  for (const { filePath, blueprint } of readBlueprints(scope)) {
    const outdated = listCitations(blueprint).filter(
      ({ test }) =>
        passed.get(test.path)?.has(test.name) && test.verifiedAt !== date,
    );
    if (outdated.length === 0) continue;
    for (const { test } of outdated) test.verifiedAt = date;
    await writeBlueprint(filePath, blueprint);
    updated.push({ filePath, count: outdated.length });
  }
  return { today: date, updated };
}
