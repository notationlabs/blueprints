import type { Blueprint, Test } from "../../../schema/index.d.ts";
import { daysSince, isCalendarDate, today } from "../../utils/date.ts";
import { walkObjects } from "../../utils/json.ts";
import { readBlueprints, writeBlueprint } from "./files.ts";

/** A test that a blueprint cites as proof, at `${pointer}.tests[${index}]`. */
export type Citation = { pointer: string; index: number; test: Test };

export function listCitations(blueprint: Blueprint): Citation[] {
  const citations: Citation[] = [];
  walkObjects(blueprint, (object, pointer) => {
    const tests: Test[] = Array.isArray(object.tests) ? object.tests : [];
    tests.forEach((test, index) => {
      if (typeof test.path === "string") {
        citations.push({ pointer, index, test });
      }
    });
  });
  return citations;
}

/** The cited test files whose `verifiedAt` is more than `days` old, each once. */
export function staleCitations(blueprint: Blueprint, days: number) {
  const stale = new Map<string, { verifiedAt: string; ageDays: number }>();
  for (const { test } of listCitations(blueprint)) {
    if (!isCalendarDate(test.verifiedAt) || stale.has(test.path)) continue;
    const ageDays = daysSince(test.verifiedAt);
    if (ageDays > days)
      stale.set(test.path, { verifiedAt: test.verifiedAt, ageDays });
  }
  return [...stale].map(([testPath, age]) => ({ testPath, ...age }));
}

/**
 * Sets `verifiedAt` to today on each citation of a test file that passed, and
 * returns the blueprints that changed.
 */
export async function recordVerifiedAt(passedPaths: Set<string>) {
  const date = today();
  const updated: { filePath: string; count: number }[] = [];
  for (const { filePath, blueprint } of readBlueprints()) {
    const outdated = listCitations(blueprint).filter(
      ({ test }) => passedPaths.has(test.path) && test.verifiedAt !== date,
    );
    if (outdated.length === 0) continue;
    for (const { test } of outdated) test.verifiedAt = date;
    await writeBlueprint(filePath, blueprint);
    updated.push({ filePath, count: outdated.length });
  }
  return { today: date, updated };
}
