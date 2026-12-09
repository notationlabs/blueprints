/**
 * Whether `path` continues `outer` as a member of its value, such as
 * `filters[].key` or `owner.id` for `filters` or `owner`.
 */
export const isInside = (path: string, outer: string) =>
  path.startsWith(`${outer}.`) || path.startsWith(`${outer}[`);

/**
 * The number of lists around the object in a type such as `list<object>`, or
 * undefined when the type isn't an object or a list of them.
 */
export function objectDepth(type: string): number | undefined {
  const match = /^((?:list<\s*)*)object((?:\s*>)*)$/.exec(type.trim());
  if (!match) return undefined;
  const depth = (match[1]!.match(/list</g) ?? []).length;
  return (match[2]!.match(/>/g) ?? []).length === depth ? depth : undefined;
}

/**
 * Returns the element type for a list of non-object values (such as `"string"`
 * for `"list<string>"`), or `undefined` for object lists and non-list types.
 */
export function scalarEntry(type: string): string | undefined {
  const entry = /^list<\s*([a-z]+)\s*>$/.exec(type.trim())?.[1];
  return entry === "object" ? undefined : entry;
}

/**
 * The name whose value a member path such as `filters[].key` is in, and that
 * value's type, such as `filters` and `list<object>`. Undefined for a path
 * with no `.`, which is a member of no name.
 */
export function memberContainer(path: string) {
  const dot = path.lastIndexOf(".");
  if (dot === -1) return undefined;
  const steps = /(\[\d*\])*$/.exec(path.slice(0, dot))![0];
  const depth = (steps.match(/\[/g) ?? []).length;
  return {
    path: path.slice(0, dot - steps.length),
    type: `${"list<".repeat(depth)}object${">".repeat(depth)}`,
  };
}
