const pascal = (path: string) =>
  path
    .replace(/\[\]/g, "")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((part) => part[0]!.toUpperCase() + part.slice(1))
    .join("");

/**
 * Whether a field has a type of its values in its blueprint's `values`
 * module. A field has one when its `values` lists at least one value. The
 * schema refuses an empty `values`. A field with an empty `values` has no type of its values,
 * as a field without `values` has none.
 */
export function hasValueType(field: { readonly values?: readonly string[] }) {
  return (field.values?.length ?? 0) > 0;
}

/**
 * The name of the type of a field's values in its blueprint's `values`
 * module: the resource's name and the field's path, such as `BucketLocation`
 * for `location` in `Bucket`, or `BucketCorsRulesAllowedMethods` for
 * `cors.rules[].allowed.methods`. The resource's name keeps the type from
 * having the name of a global, such as `Location`. A path whose first word is
 * the resource's name, such as `logGroupClass` in `LogGroup`, isn't given the
 * name twice. A path that only starts with the same letters, such as
 * `bucketing` in `Bucket`, is. A path that is the resource's name, such as
 * `bucket` in `Bucket`, is too, because the resource's type has that name.
 */
export function valueTypeName(resource: string, path: string) {
  const name = pascal(path);
  const next = name.charAt(resource.length);
  const firstWord = name.startsWith(resource) && /[A-Z0-9]/.test(next);
  return firstWord ? name : `${resource}${name}`;
}
