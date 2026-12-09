import { findCycle } from "../../utils/graph.ts";
import { callsOfStep } from "../queries/calls.ts";
import type { Check } from "./subject.ts";

export const afterNamesSteps: Check = ({ blueprint }) =>
  blueprint.operations.flatMap((op) => {
    const steps = new Set(op.steps.flatMap(callsOfStep));
    return op.steps.flatMap((step) =>
      (step.after?.calls ?? [])
        .filter((call) => !steps.has(call))
        .map(
          (call) =>
            `operation ${op.name} step ${callsOfStep(step).join(" or ")} is after a call that is not a step of the operation: ${call}`,
        ),
    );
  });

// Detects dependency cycles in an operation's step `after` ordering. When a
// step lists multiple alternative calls, each alternative depends on `after`.
export const stepsAreOrdered: Check = ({ blueprint }) =>
  blueprint.operations.flatMap((op) => {
    const cycle = findCycle(
      new Map(
        op.steps.flatMap((step) =>
          callsOfStep(step).map((call) => [call, step.after?.calls ?? []]),
        ),
      ),
    );
    if (!cycle) return [];
    return [
      `operation ${op.name} has steps that are after each other: ${cycle.join(" -> ")}`,
    ];
  });
