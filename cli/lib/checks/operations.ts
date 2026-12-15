import { findCycle } from "../../utils/graph.ts";
import { callsOfStep } from "../queries/calls.ts";
import { isWithin } from "../queries/fields.ts";
import type { Check } from "./subject.ts";

export const dependsOnNamesSteps: Check = ({ blueprint }) =>
  blueprint.operations.flatMap((op) => {
    const steps = new Set(op.steps.flatMap(callsOfStep));
    return op.steps.flatMap((step) =>
      (step.dependsOn?.calls ?? [])
        .filter((call) => !steps.has(call))
        .map(
          (call) =>
            `operation ${op.name} step ${callsOfStep(step).join(" or ")} depends on a call that is not a step of the operation: ${call}`,
        ),
    );
  });

// Detects dependency cycles in the `dependsOn` ordering of an operation's
// steps. When a step lists multiple alternative calls, each alternative depends
// on those calls.
export const stepsAreOrdered: Check = ({ blueprint }) =>
  blueprint.operations.flatMap((op) => {
    const cycle = findCycle(
      new Map(
        op.steps.flatMap((step) =>
          callsOfStep(step).map((call) => [call, step.dependsOn?.calls ?? []]),
        ),
      ),
    );
    if (!cycle) return [];
    return [
      `operation ${op.name} has steps that depend on each other: ${cycle.join(" -> ")}`,
    ];
  });

// A poll reads its field from each answer, so the poll's call returns
// the field, or a field that the field is inside.
export const pollCallsReturn: Check = ({ blueprint }) =>
  blueprint.operations.flatMap((op) =>
    op.steps.flatMap((step) => {
      if (!step.poll) return [];
      const { call: name, field } = step.poll;
      const call = blueprint.calls.find((c) => c.name === name);
      if (!call) return [];
      const returned = call.returns.some(
        (m) => "field" in m && isWithin(field, m.field),
      );
      if (returned) return [];
      return [
        `operation ${op.name} step ${callsOfStep(step).join(" or ")} polls ${field}, which its poll's call ${name} doesn't return`,
      ];
    }),
  );

// Each lookup locates candidates through a `read` or `list` operation, so the
// blueprint must define that operation.
export const lookupsMatchOperations: Check = ({ blueprint }) => {
  const operations = new Set(blueprint.operations.map((op) => op.name));
  return (blueprint.identity.lookups ?? []).flatMap((lookup, i) =>
    operations.has(lookup.via)
      ? []
      : [
          `identity.lookups[${i}] uses via "${lookup.via}", and the blueprint has no ${lookup.via} operation`,
        ],
  );
};
