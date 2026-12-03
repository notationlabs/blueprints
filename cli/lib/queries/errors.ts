import type {
  Blueprint,
  Call,
  Error as BlueprintError,
  ErrorRef,
  Field,
} from "../../../schema/index.d.ts";
import { asArray } from "../../utils/array.ts";
import { nestedFields } from "./fields.ts";

/** An entry in a client's `errors`. */
export type ErrorEntry = {
  kind: string;
  code?: string;
  status?: number;
  message?: string;
  callMayHaveApplied?: boolean;
};

// A reference to an error in `errors`, from another part of the blueprint.
// `calls` is undefined when the reference applies to every call.
type Placed = { ref: ErrorRef; calls: string[] | undefined };

const orEvery = (calls: string[]) => (calls.length > 0 ? calls : undefined);

// The schema says that a refusal or rule without `calls` applies to every call
// that sets the field.
const settingCalls = (field: Field) =>
  orEvery([...asArray(field.createCall), ...asArray(field.changeCall)]);

function fieldRefs(field: Field): Placed[] {
  return [
    ...asArray(field.required).flatMap((entry) =>
      entry.error ? [{ ref: entry.error, calls: [entry.call] }] : [],
    ),
    ...asArray(field.refuses).map((refusal) => ({
      ref: refusal.error,
      calls: refusal.calls ?? settingCalls(field),
    })),
    ...asArray(field.uniqueBy).flatMap((rule) =>
      rule.error ? [{ ref: rule.error, calls: settingCalls(field) }] : [],
    ),
    ...(field.precondition?.error
      ? [{ ref: field.precondition.error, calls: field.precondition.calls }]
      : []),
    ...(field.references?.whenMissing?.error
      ? [
          {
            ref: field.references.whenMissing.error,
            calls: field.references.whenMissing.calls ?? settingCalls(field),
          },
        ]
      : []),
  ];
}

function placedRefs(blueprint: Blueprint): Placed[] {
  const stepCalls = (name: string) =>
    orEvery(
      blueprint.operations
        .filter((op) => op.name === name)
        .flatMap((op) => op.steps.map((step) => step.call)),
    );
  return [
    ...nestedFields(blueprint.fields).flatMap(({ field }) => fieldRefs(field)),
    ...blueprint.calls.flatMap((call) =>
      call.notFound?.error
        ? [{ ref: call.notFound.error, calls: [call.name] }]
        : [],
    ),
    ...blueprint.operations.flatMap((op) =>
      op.whenExists?.error
        ? [
            {
              ref: op.whenExists.error,
              calls: orEvery(op.steps.map((step) => step.call)),
            },
          ]
        : [],
    ),
    ...(blueprint.identity.reuseDelay?.error
      ? [
          {
            ref: blueprint.identity.reuseDelay.error,
            calls: stepCalls("create"),
          },
        ]
      : []),
    ...blueprint.limits.flatMap((limit) =>
      limit.error ? [{ ref: limit.error, calls: undefined }] : [],
    ),
  ];
}

const sameError = (ref: ErrorRef, error: BlueprintError) =>
  ref.code === error.code && ref.kind === error.kind;

const appliesTo = (calls: string[] | undefined, call: Call) =>
  !calls || calls.includes(call.name);

const entryOf = (
  error: BlueprintError,
  message = error.message,
): ErrorEntry => ({
  kind: error.kind,
  code: error.code,
  status: error.status,
  message,
  callMayHaveApplied: error.callMayHaveApplied?.value,
});

/**
 * The entries of `errors` for one call, in the order in which `match` prefers
 * them when two match an error equally well:
 *
 * 1. The errors that another part of the blueprint, such as a field's
 *    `refuses`, gives a message of its own. Such an entry has the kind and code
 *    of the reference, the status and `callMayHaveApplied` of the entry in
 *    `errors` that the reference names, and the reference's message. A
 *    reference describes a case of that entry, so what the entry says about
 *    the call holds for the case too. The entry applies to the calls of the part
 *    that references it, and only to those of them that the entry in `errors`
 *    lists.
 * 2. The entries in `errors` that name the call.
 * 3. The entries in `errors` for every call.
 *
 * A reference without a message, or with the message of its entry in
 * `errors`, adds nothing. An entry that is the same as an earlier one is left
 * out.
 */
export function callErrors(blueprint: Blueprint, call: Call): ErrorEntry[] {
  const specific = placedRefs(blueprint).flatMap(({ ref, calls }) => {
    const error = blueprint.errors.find((e) => sameError(ref, e));
    if (!error || ref.message === undefined) return [];
    if (ref.message === error.message) return [];
    if (!appliesTo(calls, call) || !appliesTo(error.calls, call)) return [];
    return [entryOf(error, ref.message)];
  });
  const named = blueprint.errors
    .filter((e) => e.calls?.includes(call.name))
    .map((e) => entryOf(e));
  const general = blueprint.errors
    .filter((e) => !e.calls)
    .map((e) => entryOf(e));
  const seen = new Set<string>();
  return [...specific, ...named, ...general].filter((entry) => {
    const key = JSON.stringify(entry);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
