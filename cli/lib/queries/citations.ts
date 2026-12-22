import type {
  Blueprint,
  Claims,
  Conflict,
  Source,
  Test,
} from "../../../schema/index.d.ts";
import { childPointer, type JsonObject } from "../../utils/json.ts";

export type ClaimGroup = {
  claims: Claims;
  conflicts?: [Conflict, ...Conflict[]];
};

export function* claimGroups(
  value: unknown,
  pointer = "",
): Generator<{ subject: ClaimGroup; pointer: string }> {
  if (Array.isArray(value)) {
    for (const [i, child] of value.entries())
      yield* claimGroups(child, childPointer(pointer, i));
  } else if (value && typeof value === "object") {
    const object = value as JsonObject;
    if (object.claims) yield { subject: object as ClaimGroup, pointer };
    for (const [key, child] of Object.entries(object)) {
      if (
        key !== "claims" &&
        key !== "conflicts" &&
        key !== "sources" &&
        key !== "tests"
      )
        yield* claimGroups(child, childPointer(pointer, key));
    }
  }
}

export function sourceIndex(bp: Blueprint) {
  const index = new Map<string, Source>();
  for (const source of bp.sources ?? [])
    for (const id of Object.keys(source.locations)) index.set(id, source);
  return index;
}

export type Citation = { pointer: string; index: number; test: Test };

export function listCitations(blueprint: Blueprint): Citation[] {
  const citations: Citation[] = [];
  for (const { subject, pointer } of claimGroups(blueprint)) {
    for (const [key, claim] of Object.entries(subject.claims)) {
      claim.tests?.forEach((id, index) => {
        const test = blueprint.tests?.[id];
        if (!test) throw new Error(`${blueprint.id}: unknown test ${id}`);
        citations.push({
          pointer: childPointer(pointer, "claims") + "." + key,
          index,
          test,
        });
      });
    }
  }
  return citations;
}
