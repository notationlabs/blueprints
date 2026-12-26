import fs from "node:fs";
import type { Blueprint, Test } from "../../../schema/index.d.ts";
import { walkObjects } from "../../utils/json.ts";
import { claimGroups, listCitations } from "../queries/citations.ts";
import { uncitedTests } from "../checks/proofs.ts";

export function evidenceSummary(bp: Blueprint) {
  const citations = listCitations(bp);
  const tests = new Set(
    citations.map(({ test }) => JSON.stringify([test.path, test.name])),
  );
  let assumed = 0,
    unverified = 0,
    sourceOnly = 0,
    unprovedClaims = 0,
    conflicts = 0;
  walkObjects(bp, (obj) => {
    if (obj.status === "assumed") assumed++;
    if (obj.status === "unverified") unverified++;
  });
  for (const { subject } of claimGroups(bp)) {
    for (const claim of Object.values(subject.claims)) {
      if (claim.tests) continue;
      if (claim.provider || claim.thirdParty) sourceOnly++;
      else unprovedClaims++;
    }
    conflicts += subject.conflicts?.length ?? 0;
  }
  const uncited = uncitedTests(bp);
  return {
    tests: tests.size,
    sourceOnly,
    assumed,
    unverified,
    unprovedClaims,
    conflicts,
    uncited,
  };
}

/**
 * Compares the citations of blueprints with the passes of a run. The run keeps
 * the passes of a test file that was deleted since, which count for nothing.
 */
export function reconcile(
  blueprints: Blueprint[],
  passed: Test[],
  services: string[],
  exists: (path: string) => boolean = fs.existsSync,
) {
  const key = (t: Test) => JSON.stringify([t.path, t.name, t.verifiedAt]);
  const expected = new Set(
    blueprints.flatMap((bp) => listCitations(bp).map(({ test }) => key(test))),
  );
  const relevant = passed.filter(
    (t) =>
      exists(t.path) &&
      (services.some((service) =>
        t.path.startsWith("tests/" + service + "/"),
      ) ||
        expected.has(key(t))),
  );
  const actual = new Set(relevant.map(key));
  return {
    matched: expected.intersection(actual).size,
    missing: [...expected.difference(actual)],
    uncited: [...actual.difference(expected)],
    /** The test files behind the passes that were compared. */
    relevant: [...new Set(relevant.map((t) => t.path))],
  };
}
