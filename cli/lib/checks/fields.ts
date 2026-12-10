import { asArray } from "../../utils/array.ts";
import { isWithin } from "../queries/fields.ts";
import type { Check } from "./subject.ts";

// A call that requires a field sends it, so its sends map the field, a field
// that the field is inside, or a field inside it. A nested field is sent in
// the value of the field that it is inside, and an object field is sent as
// the fields inside it.
export const requiredCallsSend: Check = ({ blueprint, fields }) =>
  fields.flatMap(({ path, field }) =>
    asArray(field.required).flatMap((entry, i) => {
      const call = blueprint.calls.find((c) => c.name === entry.call);
      if (!call) return [];
      const sent = call.sends.some(
        (m) =>
          "field" in m && (isWithin(path, m.field) || isWithin(m.field, path)),
      );
      if (sent) return [];
      return [
        `field ${path}.required[${i}].call names ${entry.call}, and its sends don't map the field`,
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

// A read call's returns map the field, a field that contains it, or a field
// inside it.
export const readCallsMap: Check = ({ blueprint, fields }) =>
  fields.flatMap(({ path, field }) =>
    asArray(field.readCall).flatMap((name) => {
      const call = blueprint.calls.find((c) => c.name === name);
      if (!call) return [];
      const mapped = call.returns.some(
        (m) =>
          "field" in m && (isWithin(path, m.field) || isWithin(m.field, path)),
      );
      if (mapped) return [];
      return [
        `field ${path}.readCall names ${name}, and its returns don't map the field`,
      ];
    }),
  );

// The client generator requires a field on each call that its `required`
// names and ignores its conditions, so a nested field with both is required in
// every entry of its container. A nested field that the provider requires only
// under a condition says so with `requiredWhen` alone. A top-level field can
// have both, because its `required` can name a call that sets only that field,
// such as PutRetentionPolicy for a log group's retentionInDays, while its
// condition limits the values that the other calls accept.
export const conditionalFieldsAreNotRequired: Check = ({ fields }) =>
  fields
    .filter(({ path }) => path.includes("."))
    .flatMap(({ path, field }) => {
      if (asArray(field.required).length === 0) return [];
      const conditions = (["requiredWhen", "acceptedWhen"] as const).filter(
        (key) => field[key] !== undefined,
      );
      if (conditions.length === 0) return [];
      return [
        `nested field ${path} has required and ${conditions.join(" and ")}, so the client requires it on each call that required names. Give a nested field that the provider requires only under a condition requiredWhen and no required.`,
      ];
    });
