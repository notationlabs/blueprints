import { asArray } from "../../utils/array.ts";
import { isWithin } from "../queries/fields.ts";
import type { Check } from "./subject.ts";

// A required call is one that sends the field.
export const requiredCallsSend: Check = ({ fields }) =>
  fields.flatMap(({ path, field }) => {
    const sending = new Set([
      ...asArray(field.createCall),
      ...asArray(field.changeCall),
    ]);
    return asArray(field.required).flatMap((entry, i) =>
      sending.has(entry.call)
        ? []
        : [
            `field ${path}.required[${i}].call is not a createCall or changeCall of the field: ${entry.call}`,
          ],
    );
  });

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
