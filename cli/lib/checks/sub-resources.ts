import type { Condition, SubResourceMapping } from "../../../schema/index.d.ts";
import { isWithin } from "../queries/fields.ts";
import type { Check, Subject } from "./subject.ts";

// An entry of policies[] can use an enclosing stage's ID, but a path through
// a different list would require a rule for pairing up the two lists.
function inScope(source: string, path: string) {
  const entry = source.lastIndexOf("[]");
  if (entry < 0) return true;
  const collection = source.slice(0, entry);
  return collection === path || path.startsWith(collection + "[].");
}

function conditionErrors(
  subject: Subject,
  path: string,
  at: string,
  when: Condition,
) {
  const field = subject.fields.find((f) => f.path === when.field)?.field;
  if (!field) return [`${at} names an unknown field: ${when.field}`];
  if (!inScope(when.field, path))
    return [`${at} cannot select an entry from ${when.field}`];
  const values = field.type === "boolean" ? ["true", "false"] : field.values;
  const expected = when.is ?? when.not;
  if (!expected) return [];
  if (!expected.length) return [`${at} needs at least one value`];
  return expected
    .filter((v) => values && !values.includes(v))
    .map((v) => `${at} names an invalid value for ${when.field}: ${v}`);
}

// A parent can leave an object opaque or describe an enum as a string.
function wireType(type: string) {
  return type.replace(/\bjson\b/g, "object").replace(/\benum\b/g, "string");
}

function sourceErrors(
  subject: Subject,
  target: Subject,
  path: string,
  at: string,
  mapping: SubResourceMapping,
) {
  const child = target.fields.find((f) => f.path === mapping.child)?.field;
  if (!child)
    return [`${at} names no field of ${target.blueprint.id}: ${mapping.child}`];
  if ("builderFunction" in mapping) {
    const found = target.blueprint.calls.some((call) =>
      call.sends.some(
        (send) =>
          "field" in send &&
          send.field === mapping.child &&
          send.template?.some(
            (t) =>
              t.builderFunction === mapping.builderFunction &&
              t.blueprintId === subject.blueprint.id,
          ),
      ),
    );
    return found
      ? []
      : [
          `${at} needs a template named ${mapping.builderFunction} for ${subject.blueprint.id} on a request mapping to ${mapping.child}`,
        ];
  }
  const { parent, mapKey } = mapping;
  const field = subject.fields.find((f) => f.path === parent)?.field;
  if (!field) return [`${at} names an unknown parent field: ${parent}`];
  if (!inScope(parent, path))
    return [`${at} cannot select an entry from ${parent} for ${path}`];
  const enclosingMap = parent === path || path.startsWith(parent + "[].");
  if (mapKey && (!enclosingMap || !field.type.startsWith("map<")))
    return [`${at}.mapKey requires the linked map or an enclosing map`];

  const entryType = /^(?:list<|map<string, )(.+)>$/.exec(field.type)?.[1];
  const type = mapKey
    ? "string"
    : parent === path && entryType
      ? entryType
      : field.type;
  if (wireType(type) === wireType(child.type)) return [];
  return [`${at} maps ${parent} (${type}) to ${mapping.child} (${child.type})`];
}

/** Check that each parent can identify the sub-resource its field represents. */
export const subResourcesResolve: Check = (subject, all) =>
  subject.fields.flatMap(({ path, field }) => {
    const errors: string[] = [];
    if (field.references?.when)
      errors.push(
        ...conditionErrors(
          subject,
          path,
          `field ${path}.references.when`,
          field.references.when,
        ),
      );
    if (!field.subResource) return errors;
    const { blueprintId, mappings, when } = field.subResource;
    const at = `field ${path}.subResource`;
    if (when)
      errors.push(...conditionErrors(subject, path, at + ".when", when));
    if (blueprintId === subject.blueprint.id)
      return [...errors, `${at} links the blueprint to itself`];
    const target = all.find((s) => s.blueprint.id === blueprintId);
    if (!target)
      return [...errors, `${at} names an unknown blueprint: ${blueprintId}`];

    const identity = target.blueprint.identity.fields;
    const mapped = new Set<string>();
    const fromEntry: string[] = [];
    for (const [i, mapping] of mappings.entries()) {
      const from = `${at}.mappings[${i}]`;
      errors.push(...sourceErrors(subject, target, path, from, mapping));
      if (mapped.has(mapping.child))
        errors.push(`${from} maps ${mapping.child} more than once`);
      mapped.add(mapping.child);
      if ("parent" in mapping && isWithin(mapping.parent, path))
        fromEntry.push(mapping.child);
    }
    if (!fromEntry.length)
      errors.push(`${at} needs a mapping from ${path} or a field inside it`);
    else if (
      /^(list|map)</.test(field.type) &&
      !identity.some((key) => fromEntry.includes(key))
    )
      errors.push(
        `${at} must identify each entry using a field of that entry or its map key`,
      );
    if (
      field.type.startsWith("map<") &&
      mappings.filter((m) => "parent" in m && m.parent === path && !m.mapKey)
        .length > 1
    )
      errors.push(
        `${at} maps the same map value twice. Use mapKey for the key.`,
      );
    for (const name of identity) {
      if (!mapped.has(name))
        errors.push(`${at} omits identity field ${name} of ${blueprintId}`);
    }
    return errors;
  });
