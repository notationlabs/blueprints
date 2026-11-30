/** A value that may be one item, a list of items, or nothing, as a list. */
export function asArray<T>(value: T | T[] | null | undefined): T[] {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

/** The items that equal an earlier item by `key`, in order. */
export function repeats<T>(items: T[], key: (item: T) => unknown = (i) => i) {
  const seen = new Set<unknown>();
  return items.filter((item) => {
    const k = key(item);
    if (seen.has(k)) return true;
    seen.add(k);
    return false;
  });
}
