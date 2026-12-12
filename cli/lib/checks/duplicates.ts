import type { ErrorEntry } from "../../../core/match.ts";
import { repeats } from "../../utils/array.ts";
import { callsOfStep } from "../queries/calls.ts";
import { serviceIdOf } from "../files/services.ts";
import { callEntries } from "../queries/errors.ts";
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
  ...repeats(blueprint.referencedResources.map((r) => r.id)).map(
    (id) => `duplicate referenced resource id: ${id}`,
  ),
];

// Step `dependsOn` entries reference calls by name, so a call can appear in an
// operation only once, even when a step lists multiple alternative calls.
export const uniqueSteps: Check = ({ blueprint }) =>
  blueprint.operations.flatMap((op) =>
    repeats(op.steps.flatMap(callsOfStep)).map(
      (call) => `operation ${op.name} has more than one step for call: ${call}`,
    ),
  );

// Entries that share a code differ in kind, and at most one of them has no
// message. The entries of a call describe each error once, including those that
// a reference such as a field's `rejectedInputs` gives a message of its own:
// two entries with the same code and message must both have a status, and
// differ in it, because `findErrorEntry` takes an entry without `status` to
// match any status. This holds for entries without a code too, including two
// that are the same apart from `calls`, and two entries with only a status,
// which `findErrorEntry` takes to match any code: of two such entries with the
// same status on a call, only one can ever match.
export const uniqueErrors: Check = ({ blueprint }, all) => {
  const service = all
    .map((s) => s.blueprint)
    .filter((b) => serviceIdOf(b.id) === serviceIdOf(blueprint.id));
  const coded = blueprint.errors.filter((e) => e.code);
  const byCode = Map.groupBy(coded, (e) => e.code);
  // The calls of each set of entries that describe the same error.
  const duplicates = new Map<
    string,
    { entries: ErrorEntry[]; calls: string[] }
  >();
  for (const call of blueprint.calls) {
    // Entries with only a status are grouped by it too, so that each status
    // is reported on its own.
    const groups = Map.groupBy(callEntries(blueprint, call, service), (e) =>
      JSON.stringify([
        e.code,
        e.message,
        withoutCodeOrMessage(e) ? e.status : null,
      ]),
    );
    for (const group of groups.values()) {
      const entries = group
        .filter((a) => group.some((b) => a !== b && duplicate(a, b)))
        .sort((a, b) => a.kind.localeCompare(b.kind));
      if (entries.length === 0) continue;
      const key = JSON.stringify(entries);
      const found = duplicates.get(key) ?? { entries, calls: [] };
      found.calls.push(call.name);
      duplicates.set(key, found);
    }
  }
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
    ...[...duplicates.values()].map(({ entries, calls }) => {
      const { code, message, status } = entries[0];
      const error =
        code === undefined && message === undefined
          ? `error with status ${status} and neither a code nor a message`
          : [
              "error",
              code ?? "without a code",
              message !== undefined &&
                `with message ${JSON.stringify(message)}`,
            ]
              .filter(Boolean)
              .join(" ");
      const kinds = entries
        .map((e) =>
          e.status === undefined
            ? `"${e.kind}" (any status)`
            : `"${e.kind}" (status ${e.status})`,
        )
        .join(", ");
      return `${error} has more than one entry, of the kinds ${kinds}, on the calls ${calls.join(", ")}`;
    }),
  ];
};

// Whether two entries with the same code and message can match one error.
// Entries with the same code and kind are left to the check of `repeats`, so
// that they are reported once.
const duplicate = (a: ErrorEntry, b: ErrorEntry) =>
  (a.code === undefined || a.code !== b.code || a.kind !== b.kind) &&
  (a.status === undefined || b.status === undefined || a.status === b.status);

const withoutCodeOrMessage = (e: ErrorEntry) =>
  e.code === undefined && e.message === undefined;
