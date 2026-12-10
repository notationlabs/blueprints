import { findCycle } from "../../utils/graph.ts";
import { callsOfStep } from "../queries/calls.ts";
import { isWithin } from "../queries/fields.ts";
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

// A wait reads its field from each poll's answer, so the wait's call returns
// the field, or a field that the field is inside.
export const waitCallsReturn: Check = ({ blueprint }) =>
  blueprint.operations.flatMap((op) =>
    op.steps.flatMap((step) => {
      if (!step.wait) return [];
      const { call: name, field } = step.wait;
      const call = blueprint.calls.find((c) => c.name === name);
      if (!call) return [];
      const returned = call.returns.some(
        (m) => "field" in m && isWithin(field, m.field),
      );
      if (returned) return [];
      return [
        `operation ${op.name} step ${callsOfStep(step).join(" or ")} waits on ${field}, which its wait's call ${name} doesn't return`,
      ];
    }),
  );
