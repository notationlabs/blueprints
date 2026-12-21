import { asArray } from "../../utils/array.ts";
import { callsAt, ownCalls } from "../queries/call-refs.ts";
import { isWithin, type NestedField } from "../queries/fields.ts";
import type { Check } from "./subject.ts";

// A call that requires a field sends it, so its sends map the field, a field
// that the field is inside, or a field inside it. A nested field is sent in
// the value of the field that it is inside, and an object field is sent as
// the fields inside it.
export const requiredCallsSend: Check = ({ blueprint, fields }) =>
  fields.flatMap(({ path, field }) =>
    asArray(field.requiredBy).flatMap((entry, i) => {
      const call = blueprint.calls.find((c) => c.name === entry.call);
      if (!call) return [];
      const sent = call.sends.some(
        (m) =>
          "field" in m && (isWithin(path, m.field) || isWithin(m.field, path)),
      );
      if (sent) return [];
      return [
        `field ${path}.requiredBy[${i}].call names ${entry.call}, and its sends don't map the field`,
      ];
    }),
  );

// Each uniqueBy field is a field inside the list's entries.
export const uniqueByFieldsExist: Check = ({ fields, fieldPaths }) =>
  fields.flatMap(({ path, field }) =>
    asArray(field.uniqueBy).flatMap((rule, i) =>
      rule.fields
        .filter((inner) => !fieldPaths.has(`${path}[].${inner}`))
        .map(
          (inner) =>
            `field ${path}.uniqueBy[${i}] names a field that is not in its entries: ${inner}`,
        ),
    ),
  );

// A call on a sub-resource returns fields under their names in that blueprint.
// A mapping of an entire object also maps the fields inside it.
function returnedPaths(fields: NestedField[], owner: string, path: string) {
  const links = fields.flatMap(({ field }) =>
    field.subResource?.blueprintId === owner ? [field.subResource] : [],
  );
  if (!links.length) return [path];
  return links.flatMap((link) =>
    link.mappings.flatMap((mapping) => {
      if (!("parent" in mapping)) return [];
      if (isWithin(mapping.parent, path)) return [mapping.child];
      if (isWithin(path, mapping.parent) && !mapping.mapKey)
        return [mapping.child + path.slice(mapping.parent.length)];
      return [];
    }),
  );
}

export const returningCallsMap: Check = ({ blueprint, fields }, all) =>
  fields.flatMap(({ path, field }) =>
    callsAt(blueprint.id, field.returnedBy).flatMap((ref) => {
      const owner =
        ref.blueprintId === blueprint.id
          ? blueprint
          : all.find((s) => s.blueprint.id === ref.blueprintId)?.blueprint;
      const call = owner?.calls.find((c) => c.name === ref.call);
      if (!call) return [];
      const paths =
        ref.blueprintId === blueprint.id
          ? [path]
          : returnedPaths(fields, ref.blueprintId, path);
      const mapped = call.returns.some(
        (m) =>
          "field" in m &&
          paths.some((p) => isWithin(p, m.field) || isWithin(m.field, p)),
      );
      if (mapped) return [];
      const name =
        ref.blueprintId === blueprint.id
          ? ref.call
          : `${ref.call} of ${ref.blueprintId}`;
      return [
        `field ${path}.returnedBy names ${name}, and its returns don't map the field`,
      ];
    }),
  );

// A field that a call's returns map is returned, so it names a call in
// `returnedBy`. Without it, the blueprint would say that reads of the field
// aren't recorded.
export const mappedFieldsAreReturned: Check = ({ blueprint, fields }) =>
  fields.flatMap(({ path, field }) => {
    if (field.returnedBy) return [];
    const call = blueprint.calls.find((c) =>
      c.returns.some((m) => "field" in m && m.field === path),
    );
    return call
      ? [
          `field ${path} has no returnedBy, and the returns of ${call.name} map it`,
        ]
      : [];
  });

// `neverReturned` says that no answer has the field, so the returns of the
// blueprint's calls don't map the field, or a field inside it.
export const neverReturnedIsNotMapped: Check = ({ blueprint, fields }) =>
  fields.flatMap(({ path, field }) =>
    field.neverReturned
      ? blueprint.calls
          .filter((call) =>
            call.returns.some((m) => "field" in m && isWithin(m.field, path)),
          )
          .map(
            (call) =>
              `field ${path} has neverReturned, and the returns of ${call.name} map it`,
          )
      : [],
  );

// `everySetter` is about the calls that set the field, or the field that it is
// inside, so the blueprint must record such a call.
export const everySetterHasSetters: Check = ({ fields }) =>
  fields.flatMap(({ path, field }) => {
    const hasSetter = fields.some(
      (outer) =>
        isWithin(path, outer.path) &&
        (outer.field.setOnCreateBy || outer.field.updatedBy),
    );
    if (hasSetter) return [];
    const claims = [
      ...asArray(field.rejectedInputs).map((r, i) => ({
        at: `rejectedInputs[${i}]`,
        claim: r.everySetter,
      })),
      {
        at: "references.whenMissing",
        claim: field.references?.whenMissing?.everySetter,
      },
    ];
    return claims
      .filter(({ claim }) => claim)
      .map(
        ({ at }) =>
          `field ${path}.${at} has everySetter, and no call is recorded to set the field`,
      );
  });

// The client generator requires a field on each call that its `requiredBy`
// names and ignores its conditions, so a nested field with both is required in
// every entry of its container. A nested field that the provider requires only
// under a condition says so with `requiredWhen` alone. A top-level field can
// have both, because its `requiredBy` can name a call that sets only that
// field, such as PutRetentionPolicy for a log group's retentionInDays, while
// its condition limits the values that the other calls accept.
export const conditionalFieldsAreNotRequired: Check = ({ fields }) =>
  fields
    .filter(({ path }) => path.includes("."))
    .flatMap(({ path, field }) => {
      if (asArray(field.requiredBy).length === 0) return [];
      const conditions = (["requiredWhen", "acceptedWhen"] as const).filter(
        (key) => field[key] !== undefined,
      );
      if (conditions.length === 0) return [];
      return [
        `nested field ${path} has requiredBy and ${conditions.join(" and ")}, so the client requires it on each call that requiredBy names. Give a nested field that the provider requires only under a condition requiredWhen and no requiredBy.`,
      ];
    });

// The client generator leaves a field's read-only values out of the type of
// its values in requests, so they are values of an enum field's `values`.
export const readOnlyValuesAreValues: Check = ({ fields }) =>
  fields.flatMap(({ path, field }) => {
    if (!field.readOnlyValues) return [];
    if (!/(^|<\s*|,\s*)enum(\s*>)*$/.test(field.type)) {
      return [
        `field ${path} has readOnlyValues, and its type ${field.type} isn't an enum or a list or map of one`,
      ];
    }
    const missing = field.readOnlyValues.values.filter(
      (value) => !field.values?.includes(value),
    );
    return missing.length === 0
      ? []
      : [
          `field ${path}.readOnlyValues names values that aren't in its values: ${missing.join(", ")}`,
        ];
  });

// A field inside a list or map changes when a call replaces the entries, and
// a field inside an object that a call can remove goes with the object.
export const immutableIsNotReplaced: Check = ({ fields }) =>
  fields.flatMap(({ path, field }) => {
    if (!field.immutable) return [];
    if (path.includes("[]")) {
      return [
        `field ${path} has immutable, and is inside a list or map, whose entries can be replaced`,
      ];
    }
    return fields
      .filter(
        (outer) =>
          outer.path !== path &&
          isWithin(path, outer.path) &&
          outer.field.clearedBy,
      )
      .map(
        (outer) =>
          `field ${path} has immutable, and is inside ${outer.path}, which a call in its clearedBy removes`,
      );
  });

// Each call in `ignoredOnUpdateBy.calls` sets the field on create and ignores
// it on update, so it must be in `setOnCreateBy` and not in `updatedBy` or
// `clearedBy`.
export const ignoredOnUpdateByFits: Check = ({ fields }) =>
  fields.flatMap(({ path, field }) =>
    asArray(field.ignoredOnUpdateBy?.calls).flatMap((call) => [
      ...(asArray(field.setOnCreateBy).includes(call)
        ? []
        : [
            `field ${path} has ${call} in ignoredOnUpdateBy.calls, but not in setOnCreateBy`,
          ]),
      ...(["updatedBy", "clearedBy"] as const)
        .filter((prop) => ownCalls(field[prop]).includes(call))
        .map(
          (prop) =>
            `field ${path} has ${call} in both ignoredOnUpdateBy.calls and ${prop}`,
        ),
    ]),
  );

// A field's `rotation.call` returns a replacement credential, so it must be in
// the field's `returnedBy`.
export const rotationCallsReturn: Check = ({ fields }) =>
  fields.flatMap(({ path, field }) => {
    if (!field.rotation) return [];
    return ownCalls(field.returnedBy).includes(field.rotation.call)
      ? []
      : [
          `field ${path}.rotation.call names ${field.rotation.call}, which is not in its returnedBy`,
        ];
  });
