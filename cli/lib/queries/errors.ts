import type {
  Blueprint,
  Call,
  Error as SchemaError,
  ErrorRef,
  Field,
} from "../../../schema/index.d.ts";
import type { ErrorEntry } from "../../../core/match.ts";
import { asArray } from "../../utils/array.ts";
import { callsOfStep } from "./calls.ts";

// A reference to an error in `errors`, from another part of the blueprint.
// `calls` is undefined when the reference applies to every call.
type Placed = { ref: ErrorRef; calls: string[] | undefined };

const orEvery = (calls: string[]) => (calls.length > 0 ? calls : undefined);

// The schema says that a refusal or rule without `calls` applies to every call
// that sets the field. `requiredWhen` names no call, so its error applies to
// those calls too. A nested field without a `createCall` or `changeCall` is set
// by the calls that set the field that it is inside.
function settingCalls(field: Field, outer: string[] | undefined) {
  const own = [...asArray(field.createCall), ...asArray(field.changeCall)];
  return own.length > 0 ? own : outer;
}

function fieldRefs(field: Field, setters: string[] | undefined): Placed[] {
  return [
    ...asArray(field.required).flatMap((entry) =>
      entry.error ? [{ ref: entry.error, calls: [entry.call] }] : [],
    ),
    ...(field.requiredWhen?.error
      ? [{ ref: field.requiredWhen.error, calls: setters }]
      : []),
    ...asArray(field.refuses).map((refusal) => ({
      ref: refusal.error,
      calls: refusal.calls ?? setters,
    })),
    ...asArray(field.uniqueBy).flatMap((rule) =>
      rule.error ? [{ ref: rule.error, calls: setters }] : [],
    ),
    ...(field.precondition?.error
      ? [{ ref: field.precondition.error, calls: field.precondition.calls }]
      : []),
    ...(field.references?.whenMissing?.error
      ? [
          {
            ref: field.references.whenMissing.error,
            calls: field.references.whenMissing.calls ?? setters,
          },
        ]
      : []),
  ];
}

// The references of each field and of the fields inside it. `outer` is the
// calls that set the field that `fields` are inside.
function allFieldRefs(fields: Field[], outer?: string[]): Placed[] {
  return fields.flatMap((field) => {
    const setters = settingCalls(field, outer);
    return [
      ...fieldRefs(field, setters),
      ...allFieldRefs(field.fields ?? [], setters),
    ];
  });
}

function placedRefs(blueprint: Blueprint): Placed[] {
  const stepCalls = (name: string) =>
    orEvery(
      blueprint.operations
        .filter((op) => op.name === name)
        .flatMap((op) => op.steps.flatMap(callsOfStep)),
    );
  return [
    ...allFieldRefs(blueprint.fields),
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
              calls: orEvery(op.steps.flatMap(callsOfStep)),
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

const sameError = (ref: ErrorRef, error: SchemaError) =>
  ref.code === error.code && ref.kind === error.kind;

const appliesTo = (calls: string[] | undefined, call: Call) =>
  !calls || calls.includes(call.name);

const entryOf = (error: SchemaError, message = error.message): ErrorEntry => ({
  kind: error.kind,
  code: error.code,
  status: error.status,
  message,
  callMayHaveApplied: error.callMayHaveApplied?.value,
});

/**
 * The entries of `errors` for one call, in the order in which
 * `findErrorEntry` prefers them when two match an error equally well:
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
  return unique(callEntries(blueprint, call));
}

/**
 * The entries of one call in the order of {@link callErrors}, before the
 * entries that equal an earlier one are left out, so that a check can find
 * two entries in `errors` that describe the same error. Entries that
 * references give the same message are one entry, because they describe the
 * same case of their entry in `errors`.
 */
export function callEntries(blueprint: Blueprint, call: Call): ErrorEntry[] {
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
  return [...unique(specific), ...named, ...general];
}

function unique(entries: ErrorEntry[]) {
  const seen = new Set<string>();
  return entries.filter((entry) => {
    const key = JSON.stringify(entry);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
