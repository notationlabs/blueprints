import type { Condition, Field } from "../../../schema/index.d.ts";
import { asArray } from "../../utils/array.ts";
import { hasValueType } from "../naming.ts";

/**
 * The values of `values` that `condition` matches. A condition that tests
 * whether the field is set matches every value, and one that tests whether it
 * is unset matches none.
 */
export function matching(condition: Condition, values: readonly string[]) {
  if (condition.is) return values.filter((v) => condition.is!.includes(v));
  if (condition.not) return values.filter((v) => !condition.not!.includes(v));
  return condition.set ? [...values] : [];
}

// The conditions of `field` that test a value, as a discriminant's are.
const valueConditions = (field: Field) =>
  [field.requiredWhen, field.acceptedWhen].filter(
    (c): c is Condition => !!c && (!!c.is || !!c.not),
  );

/**
 * The field of an object's `fields` that the others' conditions test for its
 * value, such as `type` in a Worker version's bindings, or undefined when no
 * condition of the fields tests an `enum` field among them. When the
 * conditions test more than one, the discriminant is the one that the most
 * conditions test. `prefix` is the path of the object's fields, such as
 * `bindings[].`.
 */
export function discriminantOf(fields: Field[], prefix: string) {
  const counts = new Map<string, number>();
  for (const condition of fields.flatMap(valueConditions)) {
    counts.set(condition.field, (counts.get(condition.field) ?? 0) + 1);
  }
  const count = (field: Field) => counts.get(prefix + field.name) ?? 0;
  return fields
    .filter((f) => f.type === "enum" && hasValueType(f) && count(f) > 0)
    .sort((a, b) => count(b) - count(a))[0];
}

/** Whether `field`'s `requiredBy` names `call`. */
export const isRequiredBy = (field: Field, call: string) =>
  asArray(field.requiredBy).some((r) => r.call === call);

// On creation, an omitted discriminant can select a known variant. On an
// update the same omission could keep a value chosen by an earlier request.
export function defaultVariant(field: Field, call: string) {
  const value = field.readWhenNeverSet?.value;
  if (
    field.createOnly &&
    field.setOnCreateBy?.includes(call) &&
    value !== undefined &&
    field.values?.includes(value) &&
    !field.readOnlyValues?.values.includes(value)
  )
    return value;
}

/**
 * A variant of an object: the discriminant's `values` that it is for, and the
 * names of the object's other fields that it accepts and of those that it
 * requires besides those that their `requiredBy` makes required.
 */
export type Variant = {
  values: string[];
  accepted: Set<string>;
  required: Set<string>;
};

/**
 * The variants of an object whose `fields` have the discriminant
 * `discriminant`, one for each set of values with the same fields. A field
 * whose `acceptedWhen` tests the discriminant is in the variants of the values
 * that it matches, and any other field is in every variant. A field whose
 * `requiredWhen` tests the discriminant is required in the variants of the
 * values that it matches. A condition on another field leaves the field
 * optional. `values` are the discriminant's values that a request can send.
 */
export function variantsOf(
  fields: Field[],
  prefix: string,
  discriminant: Field,
  values: readonly string[],
): Variant[] {
  const path = prefix + discriminant.name;
  const matches = (condition: Condition | undefined, value: string) =>
    condition?.field === path && matching(condition, [value]).length > 0;
  const variants = new Map<string, Variant>();
  for (const value of values) {
    const others = fields.filter((f) => f !== discriminant);
    const accepted = others
      .filter(
        (f) => f.acceptedWhen?.field !== path || matches(f.acceptedWhen, value),
      )
      .map((f) => f.name);
    const required = others
      .filter((f) => matches(f.requiredWhen, value))
      .map((f) => f.name);
    const key = JSON.stringify([accepted, required]);
    const variant = variants.get(key);
    if (variant) variant.values.push(value);
    else {
      variants.set(key, {
        values: [value],
        accepted: new Set(accepted),
        required: new Set(required),
      });
    }
  }
  return [...variants.values()];
}
