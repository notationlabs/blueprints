import type { Field } from "../../../schema/index.d.ts";

export type NestedField = { path: string; field: Field };

/**
 * Every field, including the fields inside other fields, each with its path,
 * such as `cors.rules[].allowed.origins`.
 */
export function nestedFields(fields: Field[], prefix = ""): NestedField[] {
  return fields.flatMap((field) => {
    const fieldPath = prefix + field.name;
    const entries = /^(list|map)</.test(field.type) ? "[]" : "";
    return [
      { path: fieldPath, field },
      ...nestedFields(field.fields ?? [], `${fieldPath}${entries}.`),
    ];
  });
}

/** Whether the field at `inner` is the field at `outer` or a field inside it. */
export function isWithin(inner: string, outer: string) {
  return (
    inner === outer ||
    inner.startsWith(`${outer}.`) ||
    inner.startsWith(`${outer}[].`)
  );
}
