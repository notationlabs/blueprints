import type { Blueprint } from "../../../schema/index.d.ts";
import { daysSince, isCalendarDate } from "../../utils/date.ts";
import { listCitations } from "../queries/citations.ts";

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
