import type { Condition } from "../../../schema/index.d.ts";
import { asArray } from "../../utils/array.ts";
import { isWithin } from "../queries/fields.ts";
import { discriminantOf, isRequiredBy, matching } from "../queries/variants.ts";
import type { Check } from "./subject.ts";

// Each condition of a field, with where it is in the field.
const conditionsOf = (field: {
  requiredWhen?: Condition;
  acceptedWhen?: Condition;
  rejectedInputs?: { when?: Condition }[];
}) => [
  ...(field.requiredWhen
    ? [["requiredWhen", field.requiredWhen] as const]
    : []),
  ...(field.acceptedWhen
    ? [["acceptedWhen", field.acceptedWhen] as const]
    : []),
  ...(field.rejectedInputs ?? []).flatMap((rejected, i) =>
    rejected.when
      ? [[`rejectedInputs[${i}].when`, rejected.when] as const]
      : [],
  ),
];

// A condition's `is` or `not` names values of the field that it tests, when
// that field lists its values. The client generator builds a request's
// variants from the values that the conditions name.
export const conditionValuesAreValues: Check = ({ fields }) => {
  const byPath = new Map(fields.map(({ path, field }) => [path, field]));
  return fields.flatMap(({ path, field }) =>
    conditionsOf(field).flatMap(([at, condition]) => {
      const values = byPath.get(condition.field)?.values;
      if (!values) return [];
      const named = [...(condition.is ?? []), ...(condition.not ?? [])];
      const missing = named.filter((value) => !values.includes(value));
      if (missing.length === 0) return [];
      return [
        `field ${path}.${at} names values that aren't in the values of ${condition.field}: ${missing.join(", ")}`,
      ];
    }),
  );
};

// A field that the provider requires under a condition is accepted under it,
// so when both of its conditions test the same field, each value that
// `requiredWhen` matches is one that `acceptedWhen` matches. Otherwise a
// request's variant would require a field that it doesn't accept.
export const requiredWhenIsAccepted: Check = ({ fields }) => {
  const byPath = new Map(fields.map(({ path, field }) => [path, field]));
  return fields.flatMap(({ path, field }) => {
    const { requiredWhen: required, acceptedWhen: accepted } = field;
    if (!required || !accepted || required.field !== accepted.field) return [];
    const values =
      byPath.get(required.field)?.values ??
      (required.is && accepted.is ? required.is : undefined);
    if (!values) return [];
    const acceptedValues = matching(accepted, values);
    const outside = matching(required, values).filter(
      (value) => !acceptedValues.includes(value),
    );
    if (outside.length === 0) return [];
    return [
      `field ${path}.requiredWhen matches values of ${required.field} that its acceptedWhen doesn't: ${outside.join(", ")}`,
    ];
  });
};

// The client generator gives a request's object variants on its discriminant
// only when the call requires the discriminant, and otherwise types the object
// as one object whose conditional fields are all optional. A warning, because a
// call can leave the discriminant out. A discriminant with `readWhenNeverSet`
// is left out of the warning: a call that leaves it out gets that value, so the
// one type is correct.
export const discriminantsAreRequired: Check = ({ blueprint, fields }) =>
  fields.flatMap(({ path, field }) => {
    if (!field.fields) return [];
    const entries = /^(list|map)</.test(field.type) ? "[]" : "";
    const discriminant = discriminantOf(field.fields, `${path}${entries}.`);
    if (!discriminant || discriminant.readWhenNeverSet) return [];
    return blueprint.calls
      .filter(
        (call) =>
          call.sends.some(
            (s) =>
              "field" in s &&
              (isWithin(s.field, path) || isWithin(path, s.field)),
          ) && !isRequiredBy(discriminant, call.name),
      )
      .map(
        (call) =>
          `call ${call.name} sends ${path} and doesn't require its discriminant ${path}${entries}.${discriminant.name}, so the client types the object as one type, without variants`,
      );
  });

// The client generator gives a response's object variants on a field with
// `preservesVariantsOnRead` only when the field is the object's discriminant
// and some call requires it, which are when a request's type has the variants.
export const preservesVariantsOnReadHasVariants: Check = ({ fields }) =>
  fields.flatMap(({ path, field }) => {
    if (!field.fields) return [];
    const entries = /^(list|map)</.test(field.type) ? "[]" : "";
    const discriminant = discriminantOf(field.fields, `${path}${entries}.`);
    return field.fields
      .filter((member) => member.preservesVariantsOnRead)
      .flatMap((member) => {
        const at = `${path}${entries}.${member.name}`;
        if (member !== discriminant) {
          return [
            `field ${at} has preservesVariantsOnRead, and isn't a discriminant that its object's fields' requiredWhen or acceptedWhen test`,
          ];
        }
        if (!asArray(member.requiredBy).length) {
          return [
            `field ${at} has preservesVariantsOnRead, and no call requires it, so no request's type has the variants`,
          ];
        }
        return [];
      });
  });
