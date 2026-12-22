import type { Blueprint, Evidence, Test } from "../../../schema/index.d.ts";
import { walkObjects } from "../../utils/json.ts";
import { listCitations } from "../queries/citations.ts";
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
    const { proof } = obj;
    if (
      (proof?.source || proof?.provider || proof?.thirdParty) &&
      !proof.tests?.length
    )
      sourceOnly++;
    const evidence: Evidence | undefined = obj.evidence;
    if (evidence?.claims) {
      for (const claim of Object.values(evidence.claims))
        if (!claim.proof) unprovedClaims++;
      conflicts += evidence.conflicts?.length ?? 0;
    }
  });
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

export function reconcile(
  blueprints: Blueprint[],
  passed: Test[],
  services: string[],
) {
  const key = (t: Test) => JSON.stringify([t.path, t.name, t.verifiedAt]);
  const expected = new Set(
    blueprints.flatMap((bp) => listCitations(bp).map(({ test }) => key(test))),
  );
  const relevant = passed.filter(
    (t) =>
      services.some((service) => t.path.startsWith("tests/" + service + "/")) ||
      expected.has(key(t)),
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
