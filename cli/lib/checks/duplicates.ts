import type { Error as BlueprintError } from "../../../schema/index.d.ts";
import { repeats } from "../../utils/array.ts";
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
// Two entries that apply to a common call differ in code, status or message,
// because a blueprint describes each error of a call once. An entry without
// `calls` applies to every call.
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
    ...blueprint.calls.flatMap((call) => {
      const entries = blueprint.errors.filter(
        (e) => !e.calls || e.calls.includes(call.name),
      );
      const key = (e: BlueprintError) =>
        JSON.stringify([e.code, e.status, e.message]);
      return [...new Set(repeats(entries, key).map(key))].map((k) => {
        const [code, status, message] = JSON.parse(k);
        const kinds = entries.filter((e) => key(e) === k).map((e) => e.kind);
        return `call ${call.name} has more than one entry for error ${code} with status ${status} and message ${JSON.stringify(message)}, of the kinds ${kinds.map((kind) => `"${kind}"`).join(", ")}`;
      });
    }),
  ];
};
