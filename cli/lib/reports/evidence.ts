import type { Blueprint } from "../../../schema/index.d.ts";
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
    sourceOnly = 0;
  walkObjects(bp, (obj) => {
    if (obj.status === "assumed") assumed++;
    if (obj.status === "unverified") unverified++;
    if (obj.proof?.source && !obj.proof.tests?.length) sourceOnly++;
  });
  const uncited = uncitedTests(bp);
  return { tests: tests.size, sourceOnly, assumed, unverified, uncited };
}
