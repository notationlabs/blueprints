import type { Blueprint, Test } from "../../../schema/index.d.ts";
import { walkObjects } from "../../utils/json.ts";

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
