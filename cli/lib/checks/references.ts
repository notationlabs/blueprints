import type { CallRef, ErrorRef } from "../../../schema/index.d.ts";
import { asArray, repeats } from "../../utils/array.ts";
import { type CallAt, callRefProblem, ownCalls } from "../queries/call-refs.ts";
import { callsOfStep } from "../queries/calls.ts";
import { type Check, errorKey, type Subject } from "./subject.ts";

// A name in one part of a blueprint of a call, field or error in another part.
type Reference = {
  from: string;
  to: "call" | "field" | "error";
  name: string;
  key: string;
};

const call = (from: string, name: string): Reference => ({
  from,
  to: "call",
  name,
  key: name,
});
const field = (from: string, name: string): Reference => ({
  from,
  to: "field",
  name,
  key: name,
});
const error = (from: string, ref: ErrorRef): Reference => ({
  from,
  to: "error",
  name: `${ref.code} ${ref.kind}`,
  key: errorKey(ref),
});

const fromIdentity = ({ blueprint: { identity } }: Subject) => [
  ...asArray(identity.reuseDelay?.error).map((ref) =>
    error("identity.reuseDelay.error", ref),
  ),
  ...asArray(identity.key).map((key) => field("identity.key", key)),
];

const fromFields = ({ fields }: Subject) =>
  fields.flatMap(({ path, field: f }) => {
    const at = (prop: string) => `field ${path}.${prop}`;
    return [
      ...asArray(f.createCall).map((c) => call(at("createCall"), c)),
      ...ownCalls(f.changeCall).map((c) => call(at("changeCall"), c)),
      ...ownCalls(f.readCall).map((c) => call(at("readCall"), c)),
      ...asArray(f.unsetCall).map((c) => call(at("unsetCall"), c)),
      ...asArray(f.precondition?.calls).map((c) =>
        call(at("precondition.calls"), c),
      ),
      ...asArray(f.blocks?.calls).map((c) => call(at("blocks.calls"), c)),
      ...asArray(f.references?.whenMissing?.calls).map((c) =>
        call(at("references.whenMissing.calls"), c),
      ),
      ...asArray(f.refuses).flatMap((refusal, i) =>
        ownCalls(refusal.calls).map((c) => call(at(`refuses[${i}].calls`), c)),
      ),
      ...asArray(f.required).map((entry, i) =>
        call(at(`required[${i}].call`), entry.call),
      ),
      ...asArray(f.requiredWhen).map((c) => field(at("requiredWhen"), c.field)),
      ...asArray(f.acceptedWhen).map((c) => field(at("acceptedWhen"), c.field)),
      ...asArray(f.required).flatMap((entry, i) =>
        asArray(entry.error).map((ref) =>
          error(at(`required[${i}].error`), ref),
        ),
      ),
      ...asArray(f.requiredWhen?.error).map((ref) =>
        error(at("requiredWhen.error"), ref),
      ),
      ...asArray(f.uniqueBy).flatMap((rule, i) =>
        asArray(rule.error).map((ref) =>
          error(at(`uniqueBy[${i}].error`), ref),
        ),
      ),
      ...asArray(f.precondition?.error).map((ref) =>
        error(at("precondition.error"), ref),
      ),
      ...asArray(f.references?.whenMissing?.error).map((ref) =>
        error(at("references.whenMissing.error"), ref),
      ),
      // A refusal's error is an entry in the `errors` of the blueprint that
      // lists each call, which `crossCallsResolve` checks for the calls of
      // other blueprints.
      ...asArray(f.refuses).flatMap((refusal, i) =>
        !refusal.calls || ownCalls(refusal.calls).length > 0
          ? [error(at(`refuses[${i}].error`), refusal.error)]
          : [],
      ),
    ];
  });

const fromOperations = ({ blueprint }: Subject) =>
  blueprint.operations.flatMap((op) => [
    ...asArray(op.whenExists?.error).map((ref) =>
      error(`operation ${op.name}.whenExists.error`, ref),
    ),
    ...op.steps.flatMap((step) => [
      ...callsOfStep(step).map((c) => call(`operation ${op.name}`, c)),
      ...asArray(step.wait).flatMap((wait) => [
        call(`operation ${op.name} wait`, wait.call),
        field(`operation ${op.name} wait`, wait.field),
      ]),
    ]),
  ]);

const fromOtherCalls = ({ blueprint }: Subject) =>
  asArray(blueprint.otherCalls).map((other, i) =>
    call(`otherCalls[${i}].call`, other.call),
  );

const fromCalls = ({ blueprint }: Subject) =>
  blueprint.calls.flatMap((c) => [
    ...asArray(c.notFound?.error).map((ref) =>
      error(`call ${c.name}.notFound.error`, ref),
    ),
    ...[...c.sends, ...c.returns].flatMap((mapping) =>
      "field" in mapping
        ? [field(`call ${c.name} mapping ${mapping.path}`, mapping.field)]
        : [],
    ),
  ]);

const fromErrors = ({ blueprint }: Subject) =>
  blueprint.errors.flatMap((e) =>
    asArray(e.calls).map((c) => call(`error ${e.code ?? "(no code)"}`, c)),
  );

const fromLimits = ({ blueprint }: Subject) =>
  blueprint.limits.flatMap((limit) =>
    asArray(limit.error).map((ref) => error(`limit "${limit.what}"`, ref)),
  );

export const referencesResolve: Check = (subject) => {
  const known = {
    call: subject.callNames,
    field: subject.fieldPaths,
    error: subject.errorKeys,
  };
  return [
    ...fromIdentity(subject),
    ...fromFields(subject),
    ...fromOperations(subject),
    ...fromOtherCalls(subject),
    ...fromCalls(subject),
    ...fromErrors(subject),
    ...fromLimits(subject),
  ]
    .filter((ref) => !known[ref.to].has(ref.key))
    .map((ref) => `${ref.from} references unknown ${ref.to}: ${ref.name}`);
};

// The calls of other blueprints that the fields of `subject` name, each with
// the error of the refusal that names it, if a refusal does.
const crossCalls = ({ fields }: Subject) =>
  fields.flatMap(({ path, field: f }) => {
    const at = (prop: string) => `field ${path}.${prop}`;
    const across = (
      from: string,
      refs: CallRef | CallRef[] | null | undefined,
      error?: ErrorRef,
    ) =>
      asArray(refs)
        .filter((ref): ref is CallAt => typeof ref !== "string")
        .map((ref) => ({ from, ref, error }));
    return [
      ...across(at("changeCall"), f.changeCall),
      ...across(at("readCall"), f.readCall),
      ...asArray(f.refuses).flatMap((refusal, i) =>
        across(at(`refuses[${i}].calls`), refusal.calls, refusal.error),
      ),
    ];
  });

// A field names a call of another blueprint in the same service whose sends
// take the field's resource, as `callRefProblem` says, and a refusal that
// names such a call gives an error in that blueprint's `errors`.
export const crossCallsResolve: Check = (subject, all) =>
  crossCalls(subject).flatMap(({ from, ref, error: errorRef }) => {
    const blueprints = all.map((s) => s.blueprint);
    const problem = callRefProblem(subject.blueprint, ref, blueprints);
    if (problem) return [`${from} ${problem}`];
    const owner = all.find((s) => s.blueprint.id === ref.blueprint)!;
    if (!errorRef || owner.errorKeys.has(errorKey(errorRef))) return [];
    return [
      `${from} names ${ref.call} of ${ref.blueprint}, whose errors have no ${errorRef.code} ${errorRef.kind} for the refusal's error`,
    ];
  });

// Verifies that every entry in `calls` is referenced by a field, an operation,
// or `otherCalls`, of the blueprint or, for a field, of another blueprint.
// References from `errors` alone do not count as usage.
export const callsAreUsed: Check = (subject, all) => {
  const used = new Set([
    ...[
      ...fromFields(subject),
      ...fromOperations(subject),
      ...fromOtherCalls(subject),
    ]
      .filter((ref) => ref.to === "call")
      .map((ref) => ref.key),
    ...all
      .flatMap(crossCalls)
      .filter(({ ref }) => ref.blueprint === subject.blueprint.id)
      .map(({ ref }) => ref.call),
  ]);
  return subject.blueprint.calls
    .filter((c) => !used.has(c.name))
    .map((c) => `unused call in calls[]: ${c.name}`);
};

// Each resource that a field references is in `related`, and a field
// references each resource in `related`.
export const relatedResources: Check = ({ blueprint, fields }) => {
  const related = new Set(blueprint.related.map((r) => r.id));
  const referenced = fields.flatMap(({ path, field: f }) =>
    f.references ? [{ path, resource: f.references.resource }] : [],
  );
  const resources = new Set(referenced.map((r) => r.resource));
  return [
    ...referenced
      .filter((r) => !related.has(r.resource))
      .map(
        (r) =>
          `field ${r.path}.references names a resource that is not in related: ${r.resource}`,
      ),
    ...[...related]
      .filter((id) => !resources.has(id))
      .map((id) => `related resource that no field references: ${id}`),
  ];
};

// A reference to a resource that has a blueprint names one of that
// blueprint's fields.
export const referencedFieldsExist: Check = ({ fields }, all) =>
  fields.flatMap(({ path, field: f }) => {
    if (!f.references) return [];
    const { resource, field: name } = f.references;
    const other = all.find((s) => s.blueprint.id === resource);
    if (!other || other.fieldPaths.has(name)) return [];
    return [`field ${path}.references names no field of ${resource}: ${name}`];
  });

// Verifies that calls in `otherCalls` are unique, do not map any resource
// fields in `returns`, and are not used by any operation step or field
// lifecycle property (`createCall`, `changeCall`, `unsetCall`, `readCall`).
export const otherCallsStandApart: Check = ({ blueprint, fields }) => {
  const others = asArray(blueprint.otherCalls).map((o) => o.call);
  const managing = new Map<string, string>();
  for (const op of blueprint.operations) {
    for (const step of op.steps) {
      for (const c of callsOfStep(step)) {
        managing.set(c, `a step of the operation ${op.name}`);
      }
    }
  }
  for (const { path, field: f } of fields) {
    for (const prop of [
      "createCall",
      "changeCall",
      "unsetCall",
      "readCall",
    ] as const) {
      for (const c of ownCalls(f[prop])) {
        managing.set(c, `the ${prop} of the field ${path}`);
      }
    }
  }
  return [
    ...repeats(others).map(
      (name) => `otherCalls names the call more than once: ${name}`,
    ),
    ...[...new Set(others)].flatMap((name) => {
      const errors: string[] = [];
      const role = managing.get(name);
      if (role) {
        errors.push(
          `otherCalls names ${name}, which is ${role}. A call in otherCalls is not part of an operation or a field.`,
        );
      }
      const found = blueprint.calls.find((c) => c.name === name);
      for (const ret of found?.returns ?? []) {
        if ("field" in ret) {
          errors.push(
            `otherCalls names ${name}, whose returns map ${ret.path} to the field ${ret.field}. A call in otherCalls returns no field.`,
          );
        }
      }
      return errors;
    }),
  ];
};

// Rejects `sensitive: true` on unmapped return values outside `otherCalls`.
// Secrets stored on the resource should be mapped to a sensitive field
// instead, while unmapped secrets are only for transient values generated by
// `otherCalls` (such as short-lived credentials).
export const sensitiveIsInOtherCalls: Check = ({ blueprint }) => {
  const others = new Set(asArray(blueprint.otherCalls).map((o) => o.call));
  return blueprint.calls
    .filter((c) => !others.has(c.name))
    .flatMap((c) =>
      c.returns
        .filter((ret) => "sensitive" in ret && ret.sensitive)
        .map(
          (ret) =>
            `call ${c.name} returns ${ret.path} with sensitive, which only a call in otherCalls has. Map a secret that the resource stores to a field with sensitive.`,
        ),
    );
};
