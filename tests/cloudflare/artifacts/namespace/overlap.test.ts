import { expect, test } from "vitest";
import { artifacts, reserveNamespace, settle } from "../helpers.ts";

test("overlapping creates and deletes of a namespace can answer 409 until the earlier one ends", async () => {
  const at = reserveNamespace();
  const seen = new Map<string, string>();
  const record = (result: Awaited<ReturnType<typeof settle>>) => {
    if (!result.ok)
      seen.set(
        result.error.message,
        `${result.error.status} ${result.error.code}`,
      );
  };
  const ACTIVATION = "Namespace activation is already in progress";
  const DELETION = "Namespace deletion is already in progress";
  // Whether calls overlap depends on timing, so repeat them.
  for (
    let round = 0;
    round < 40 && !(seen.has(ACTIVATION) && seen.has(DELETION));
    round++
  ) {
    for (const calls of [
      [artifacts.createNamespace, artifacts.createNamespace],
      [artifacts.deleteNamespace, artifacts.createNamespace],
    ]) {
      const results = await Promise.all(calls.map((call) => settle(call(at))));
      results.forEach(record);
    }
  }
  expect([seen.get(ACTIVATION), seen.get(DELETION)]).toEqual([
    "409 10306",
    "409 10305",
  ]);
  // Once no other call runs, the same calls succeed.
  await settle(artifacts.deleteNamespace(at));
  expect((await artifacts.createNamespace(at)).namespace).toBe(at.namespace);
  await artifacts.deleteNamespace(at);
});
