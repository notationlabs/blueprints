import { findCycle } from "../../../utils/graph.ts";
import type { Check } from "./subject.ts";

export const afterNamesSteps: Check = ({ blueprint }) =>
  blueprint.operations.flatMap((op) => {
    const steps = new Set(op.steps.map((step) => step.call));
    return op.steps.flatMap((step) =>
      (step.after?.calls ?? [])
        .filter((call) => !steps.has(call))
        .map(
          (call) =>
            `operation ${op.name} step ${step.call} is after a call that is not a step of the operation: ${call}`,
        ),
    );
  });

export const stepsAreOrdered: Check = ({ blueprint }) =>
  blueprint.operations.flatMap((op) => {
    const cycle = findCycle(
      new Map(op.steps.map((step) => [step.call, step.after?.calls ?? []])),
    );
    if (!cycle) return [];
    return [
      `operation ${op.name} has steps that are after each other: ${cycle.join(" -> ")}`,
    ];
  });
