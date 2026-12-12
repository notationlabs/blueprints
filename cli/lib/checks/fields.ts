import { asArray } from "../../utils/array.ts";
import { callsAt } from "../queries/call-refs.ts";
import { isWithin } from "../queries/fields.ts";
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

// The returns of a call in `returnedBy` map the field, a field that contains
// it, or a field inside it. The returns of a call of another blueprint map that
// blueprint's fields, so they map a field of the same path.
export const returningCallsMap: Check = ({ blueprint, fields }, all) =>
  fields.flatMap(({ path, field }) =>
    callsAt(blueprint.id, field.returnedBy).flatMap((ref) => {
      const owner =
        ref.blueprintId === blueprint.id
          ? blueprint
          : all.find((s) => s.blueprint.id === ref.blueprintId)?.blueprint;
      const call = owner?.calls.find((c) => c.name === ref.call);
      if (!call) return [];
      const mapped = call.returns.some(
        (m) =>
          "field" in m && (isWithin(path, m.field) || isWithin(m.field, path)),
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
