import { repeats } from "../../../utils/array.ts";
import { type Check, errorKey } from "./subject.ts";

export const uniqueNames: Check = ({ blueprint, fields }) => [
  ...repeats(blueprint.calls.map((c) => c.name)).map(
    (name) => `duplicate call name: ${name}`,
  ),
  ...repeats(fields.map((f) => f.path)).map(
    (fieldPath) => `duplicate field: ${fieldPath}`,
  ),
  ...repeats(blueprint.operations.map((op) => op.name)).map(
    (name) => `duplicate operation name: ${name}`,
  ),
  ...repeats(blueprint.related.map((r) => r.id)).map(
    (id) => `duplicate related id: ${id}`,
  ),
];

// `after` names calls, so a call can be a step of an operation only once.
export const uniqueSteps: Check = ({ blueprint }) =>
  blueprint.operations.flatMap((op) =>
    repeats(op.steps.map((step) => step.call)).map(
      (call) => `operation ${op.name} has more than one step for call: ${call}`,
    ),
  );

// Entries that share a code differ in kind. At most one of them has no message.
export const uniqueErrors: Check = ({ blueprint }) => {
  const coded = blueprint.errors.filter((e) => e.code);
  const byCode = Map.groupBy(coded, (e) => e.code);
  return [
    ...repeats(coded, errorKey).map(
      (e) => `error ${e.code} has more than one entry of the kind "${e.kind}"`,
    ),
    ...[...byCode].flatMap(([code, entries]) => {
      const withoutMessage = entries.filter((e) => !e.message).length;
      if (entries.length < 2 || withoutMessage < 2) return [];
      return [
        `error ${code} has ${withoutMessage} entries that have no message, and only one entry can have no message`,
      ];
    }),
  ];
};
