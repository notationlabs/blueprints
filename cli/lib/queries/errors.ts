import type {
  Blueprint,
  Call,
  Error as SchemaError,
  ErrorRef,
  Field,
} from "../../../schema/index.d.ts";
import type { ErrorEntry } from "../../../core/match.ts";
import { asArray } from "../../utils/array.ts";
import { type CallAt, callsAt, includesCall } from "./call-refs.ts";
import { callsOfStep } from "./calls.ts";

// A reference to an error in `errors`, from another part of the blueprint
// `from`. `calls` is undefined when the reference applies to every call of
// `from`. A call of another blueprint takes the error from that blueprint's
// `errors`.
type Placed = { ref: ErrorRef; calls: CallAt[] | undefined; from: string };

const orEvery = (calls: CallAt[]) => (calls.length > 0 ? calls : undefined);

// A rejected input or rule without `calls` doesn't say which of the calls that
// set the field return the error, unless it has `everySetter`. Each of them may,
// so the error can match an answer of any of them. `requiredWhen` names no call, so its error
// applies to those calls too. A nested field without a `setOnCreateBy` or
// `updatedBy` is set by the calls that set the field that it is inside.
function settingCalls(from: string, field: Field, outer: CallAt[] | undefined) {
  const own = [
    ...callsAt(from, field.setOnCreateBy),
    ...callsAt(from, field.updatedBy),
  ];
  return own.length > 0 ? own : outer;
}

function fieldRefs(
  from: string,
  field: Field,
  setters: CallAt[] | undefined,
): Omit<Placed, "from">[] {
  const at = (calls: Parameters<typeof callsAt>[1]) => callsAt(from, calls);
  return [
    ...asArray(field.requiredBy).flatMap((entry) =>
      entry.error ? [{ ref: entry.error, calls: at([entry.call]) }] : [],
    ),
    ...(field.requiredWhen?.error
      ? [{ ref: field.requiredWhen.error, calls: setters }]
      : []),
    ...asArray(field.rejectedInputs).map((rejected) => ({
      ref: rejected.error,
      calls: rejected.calls ? at(rejected.calls) : setters,
    })),
    ...asArray(field.uniqueBy).flatMap((rule) =>
      rule.error ? [{ ref: rule.error, calls: setters }] : [],
    ),
    ...(field.precondition?.error
      ? [
          {
            ref: field.precondition.error,
            calls: at(field.precondition.calls),
          },
        ]
      : []),
    ...(field.references?.whenMissing?.error
      ? [
          {
            ref: field.references.whenMissing.error,
            calls: field.references.whenMissing.calls
              ? at(field.references.whenMissing.calls)
              : setters,
          },
        ]
      : []),
  ];
}

// The references of each field and of the fields inside it. `outer` is the
// calls that set the field that `fields` are inside.
function allFieldRefs(
  from: string,
  fields: Field[],
  outer?: CallAt[],
): Omit<Placed, "from">[] {
  return fields.flatMap((field) => {
    const setters = settingCalls(from, field, outer);
    return [
      ...fieldRefs(from, field, setters),
      ...allFieldRefs(from, field.fields ?? [], setters),
    ];
  });
}

function placedRefs(blueprint: Blueprint): Placed[] {
  const at = (calls: string[]) => callsAt(blueprint.id, calls);
  const stepCalls = (name: string) =>
    orEvery(
      at(
        blueprint.operations
          .filter((op) => op.name === name)
          .flatMap((op) => op.steps.flatMap(callsOfStep)),
      ),
    );
  const refs: Omit<Placed, "from">[] = [
    ...allFieldRefs(blueprint.id, blueprint.fields),
    ...blueprint.calls.flatMap((call) =>
      call.notFound?.error
        ? [{ ref: call.notFound.error, calls: at([call.name]) }]
        : [],
    ),
    ...blueprint.operations.flatMap((op) =>
      op.onCreateIfExists?.error
        ? [
            {
              ref: op.onCreateIfExists.error,
              calls: orEvery(at(op.steps.flatMap(callsOfStep))),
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
  return refs.map((placed) => ({ ...placed, from: blueprint.id }));
}

const sameError = (ref: ErrorRef, error: SchemaError) =>
  ref.code === error.code && ref.kind === error.kind;

// Whether a reference applies to `call` of `owner`.
const placedOn = ({ calls, from }: Placed, owner: Blueprint, call: Call) =>
  calls ? includesCall(calls, owner.id, call.name) : from === owner.id;

const appliesTo = (calls: string[] | undefined, call: Call) =>
  !calls || calls.includes(call.name);

const entryOf = (error: SchemaError, message = error.message): ErrorEntry => ({
  kind: error.kind,
  code: error.code,
  // With a message, the absent code already says that the error has none.
  ...(error.withoutCode && message === undefined && { withoutCode: true }),
  status: error.status,
  message,
  callMayHaveApplied: error.callMayHaveApplied?.value,
});

/**
 * The entries of `errors` for one call, in the order in which `findErrorEntry`
 * prefers them when two match an error equally well:
 *
 * 1. The errors that another part of the blueprint, such as a field's
 *    `rejectedInputs`, or a field of another blueprint of `service` that names
 *    the call, gives a message of its own. Such an entry has the kind and code
 *    of the reference, the status and `callMayHaveApplied` of the entry in
 *    `errors` that the reference names, and the reference's message. A
 *    reference describes a case of that entry, so what the entry says about the
 *    call holds for the case too. The entry applies to the calls of the part
 *    that references it, and only to those of them that the entry in `errors`
 *    lists.
 * 2. The entries in `errors` that name the call.
 * 3. The entries in `errors` without `calls`, which every call returns or which
 *    aren't recorded to belong to certain calls.
 *
 * A reference without a message, or with the message of its entry in `errors`,
 * adds nothing. An entry that is the same as an earlier one is left out.
 * `service` is the blueprints of the call's service, whose fields can name the
 * call although another blueprint lists it.
 */
export function callErrors(
  blueprint: Blueprint,
  call: Call,
  service: Blueprint[] = [blueprint],
): ErrorEntry[] {
  return unique(callEntries(blueprint, call, service));
}

/**
 * The entries of one call in the order of {@link callErrors}, before the
 * entries that equal an earlier one are left out, so that a check can find
 * two entries in `errors` that describe the same error. Entries that
 * references give the same message are one entry, because they describe the
 * same case of their entry in `errors`.
 */
export function callEntries(
  blueprint: Blueprint,
  call: Call,
  service: Blueprint[] = [blueprint],
): ErrorEntry[] {
  const refs = [blueprint, ...service.filter((b) => b !== blueprint)].flatMap(
    placedRefs,
  );
  const specific = refs.flatMap((placed) => {
    const { ref } = placed;
    if (ref.message === undefined || !placedOn(placed, blueprint, call))
      return [];
    const error = blueprint.errors.find(
      (e) => sameError(ref, e) && appliesTo(e.calls, call),
    );
    if (!error || ref.message === error.message) return [];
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
