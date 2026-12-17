import type {
  Blueprint,
  Call,
  Field,
  Mapping,
  RequestPart,
  Unmapped,
} from "../../../schema/index.d.ts";
import { hasValueType, valueTypeName } from "../naming.ts";
import { asArray } from "../../utils/array.ts";
import {
  callProblems,
  isConst,
  isFieldMember,
  isWholeBody,
  memberProblems,
} from "../queries/calls.ts";
import { nestedFields } from "../queries/fields.ts";
import { isInside, objectDepth } from "../queries/paths.ts";
import {
  defaultVariant,
  discriminantOf,
  isRequiredBy,
  type Variant,
  variantsOf,
} from "../queries/variants.ts";

/**
 * Which members of an object type are optional. In the resource, every member
 * is optional. In a call's request, a member is required when the field's
 * `requiredBy` names the call, or, for a name that maps no field, when the name
 * has `required`. In a response, a member is optional when the
 * read can leave the field out, as `readMayOmit` says.
 *
 * For requests, `members` lists nested field paths (such as `policies[].id`)
 * that are explicitly listed in `sends` inside a parent mapped field.
 */
type Mode = (
  | { kind: "resource" }
  | { kind: "request"; call: string; members: Set<string> }
  | { kind: "response"; call: string }
) & { aws: boolean };

const modeOf = (
  blueprint: Blueprint,
  kind: "request" | "response",
  call: Call,
): Mode => {
  const aws = blueprint.id.startsWith("aws/");
  if (kind === "response") return { kind, call: call.name, aws };
  const members = new Set(fieldMembers(call).map((send) => send.field));
  return { kind, call: call.name, members, aws };
};

// Returns `sends` mappings for nested fields that are already covered by a
// parent mapped field (for example, `policies[].id` inside `policies`). These
// are rendered inside the parent object type rather than as separate entries.
function fieldMembers(call: Call): Mapping[] {
  return call.sends.filter((send): send is Mapping =>
    call.sends.some(
      (outer) =>
        outer !== send &&
        "field" in outer &&
        isInside(send.path, outer.path) &&
        isFieldMember(send, outer),
    ),
  );
}

/** A place in a request. A name without `in` is sent in the body. */
export type RequestPlace = RequestPart | "body";

const NUMBERS = new Set(["integer", "long", "number"]);

const isIdentifier = (name: string) => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name);

/** A name as an object type's key. */
export const key = (name: string) =>
  isIdentifier(name) ? name : JSON.stringify(name);

/** The member `name` of the object in `object`, as an expression. */
export const member = (object: string, name: string) =>
  isIdentifier(name)
    ? `${object}.${name}`
    : `${object}[${JSON.stringify(name)}]`;

// The type of a list's or map's entries, such as `string` in `list<string>`.
function entryType(type: string): string | undefined {
  const list = /^list<(.+)>$/.exec(type);
  if (list) return list[1]!.trim();
  const map = /^map<\s*string\s*,(.+)>$/.exec(type);
  if (map) return map[1]!.trim();
  return undefined;
}

/** A named type for each field that has a type of its values, by the field's path. */
export function valueTypes(blueprint: Blueprint) {
  const types = new Map<string, { name: string; literals: string[] }>();
  for (const { path, field } of nestedFields(blueprint.fields)) {
    if (!hasValueType(field)) continue;
    let scalar = field.type;
    while (entryType(scalar)) scalar = entryType(scalar)!;
    const literals = field.values!.map((value) =>
      NUMBERS.has(scalar) ? String(Number(value)) : JSON.stringify(value),
    );
    types.set(path, {
      name: valueTypeName(blueprint.name, path),
      literals,
    });
  }
  return types;
}

export type ValueTypes = ReturnType<typeof valueTypes>;

// Whether the read returns a value for an object field that no caller has
// set, because a field inside it has a default value.
function hasDefaultInside(field: Field): boolean {
  if (field.type !== "object") return false;
  return (field.fields ?? []).some(
    (inner) =>
      inner.readWhenNeverSet?.value !== undefined ||
      inner.readWhenNeverSet?.assigned === true ||
      hasDefaultInside(inner),
  );
}

/**
 * Whether a read can leave a field out. `nested` is true for a field inside
 * another field, where "left out" means left out of the outer field's value.
 *
 * A field with `omittedFromResponseWhen` can be left out, whatever its
 * `readWhenNeverSet` says. Otherwise the field's `readWhenNeverSet` says what
 * the read returns when no caller has set the field. Without a
 * `readWhenNeverSet`:
 * - The read returns a field that the provider sets.
 * - The read returns an object field when a field inside it has a default
 *   value.
 * - A field with `clearedBy` can be removed, so the read can leave it out.
 * - Otherwise the read returns the field when every call that sets it requires
 *   it. For a top-level field these are the calls in its `setOnCreateBy`,
 *   because a call in `updatedBy` that leaves the field out doesn't remove it.
 *   A nested field is written with the outer field's value, so these are the
 *   calls in its `setOnCreateBy` and its `updatedBy`.
 */
export function readMayOmit(field: Field, nested: boolean) {
  if (field.omittedFromResponseWhen !== undefined) return true;
  if (field.readWhenNeverSet) return field.readWhenNeverSet.omitted === true;
  if (field.role === "output") return false;
  if (hasDefaultInside(field)) return false;
  if (field.clearedBy) return true;
  const setters = [
    ...asArray(field.setOnCreateBy),
    ...(nested ? asArray(field.updatedBy) : []),
  ];
  const required = new Set(asArray(field.requiredBy).map((r) => r.call));
  // `requiredBy` names calls of this blueprint only, so a setter that another
  // blueprint lists doesn't require the field.
  return (
    setters.length === 0 ||
    !setters.every((c) => typeof c === "string" && required.has(c))
  );
}

// The values of `field` that a value of its type can be in `mode`. A request
// can't send the field's read-only values.
const sendable = (field: Field, mode: Mode) =>
  mode.kind === "request"
    ? field.values!.filter((v) => !field.readOnlyValues?.values.includes(v))
    : field.values!;

// Whether the type of `field` takes `value`, a JSON value. A list or an
// object is taken to fit, because its entries or members have their own types.
function takes(field: Field, value: unknown, mode: Mode): boolean {
  if (value === null) return false;
  if (typeof value === "object") return true;
  const type = field.type;
  if (type === "json") return true;
  const listed = (literal: string) =>
    !hasValueType(field) || sendable(field, mode).includes(literal);
  if (typeof value === "string") {
    const isString =
      type === "string" ||
      type === "enum" ||
      (type === "timestamp" && !mode.aws);
    return isString && listed(value);
  }
  if (typeof value === "number") {
    return (
      NUMBERS.has(type) &&
      (!hasValueType(field) ||
        sendable(field, mode).some((v) => Number(v) === value))
    );
  }
  return type === "boolean";
}

/**
 * The type of `field` in the request of the call in `mode`, which is `type`.
 * In the field's `clearedBy`, the value that `clearRequest` sends is added
 * when the type doesn't take it, such as `""` for an enum of `"1.0"` and
 * `"2.0"`, or `null` for a timestamp.
 */
function withUnsetValue(type: string, field: Field, mode: Mode) {
  if (mode.kind !== "request") return type;
  if (!asArray(field.clearedBy).includes(mode.call)) return type;
  const sent = field.clearRequest?.value;
  if (sent === undefined) return type;
  const value: unknown = JSON.parse(sent);
  return takes(field, value, mode)
    ? type
    : `${type} | ${JSON.stringify(value)}`;
}

function isOptional(field: Field, nested: boolean, mode: Mode) {
  if (mode.kind === "resource") return true;
  if (mode.kind === "request") {
    return !asArray(field.requiredBy).some((r) => r.call === mode.call);
  }
  return readMayOmit(field, nested);
}

// Whether a request can leave out a name in a call's `sends`.
function sendIsOptional(
  send: Mapping | Unmapped,
  field: Field | undefined,
  nested: boolean,
  mode: Mode,
) {
  if (!field) return !("required" in send && send.required);
  return isOptional(field, nested, mode);
}

/**
 * Returns the variants a request can select by an explicit discriminant or
 * by its default on creation. Reads use variants only with evidence that the
 * service preserves them.
 */
function requestVariants(fields: Field[], prefix: string, mode: Mode) {
  if (mode.kind === "resource") return undefined;
  const discriminant = discriminantOf(fields, prefix);
  if (!discriminant) return undefined;
  if (mode.kind === "response" && !discriminant.preservesVariantsOnRead) {
    return undefined;
  }
  let defaultValue: string | undefined;
  if (mode.kind === "request" && !isRequiredBy(discriminant, mode.call)) {
    defaultValue = defaultVariant(discriminant, mode.call);
    if (defaultValue === undefined) return undefined;
  }
  const values =
    mode.kind === "request"
      ? sendable(discriminant, mode)
      : (discriminant.values ?? []);
  return {
    discriminant,
    defaultValue,
    variants: variantsOf(fields, prefix, discriminant, values),
  };
}

function discriminantMember(
  name: string,
  variant: Variant,
  defaultValue?: string,
) {
  const optional =
    defaultValue !== undefined && variant.values.includes(defaultValue);
  const type = variant.values.map((v) => JSON.stringify(v)).join(" | ");
  return `${key(name)}${optional ? "?" : ""}: ${type};`;
}

// With an optional discriminant, an object containing only a member of
// another variant could otherwise match the default variant.
function excludedMember(name: string, defaultValue?: string) {
  return defaultValue === undefined ? [] : [`${key(name)}?: never;`];
}

// Renders an object type from blueprint fields. Responses include only fields
// whose `returnedBy` includes the call. Requests omit `output` fields unless
// they are explicitly listed in `sends`. A request's object with variants is
// a union of a type for each.
function objectType(
  fields: Field[],
  prefix: string,
  mode: Mode,
  values: ValueTypes,
): string {
  const shown = fields.filter((field) => {
    if (mode.kind === "response") {
      return asArray(field.returnedBy).includes(mode.call);
    }
    if (mode.kind === "request" && field.role === "output") {
      return mode.members.has(prefix + field.name);
    }
    return true;
  });
  const member = (field: Field, required = false) => {
    const optional =
      !required && isOptional(field, prefix !== "", mode) ? "?" : "";
    const type = withUnsetValue(
      typeOf(field.type, prefix + field.name, field, mode, values),
      field,
      mode,
    );
    return `${key(field.name)}${optional}: ${type};`;
  };
  const variants = requestVariants(fields, prefix, mode);
  if (!variants) {
    const shape = (required: Field[] = []) =>
      `{ ${shown.map((f) => member(f, required.includes(f))).join(" ")} }`;
    // An omitted create-only option with no default stays unset. For example,
    // Vectorize needs dimensions and a metric when the caller omits the preset.
    if (mode.kind === "request") {
      const conditional = shown.filter((f) => f.requiredWhen?.unset);
      if (conditional.length) {
        const option = shown.find(
          (f) =>
            f.createOnly &&
            f.setOnCreateBy?.includes(mode.call) &&
            f.readWhenNeverSet?.omitted &&
            conditional.every((g) => g.requiredWhen!.field === prefix + f.name),
        );
        if (option) return `${shape([option])} | ${shape(conditional)}`;
      }
    }
    return shape();
  }
  const { discriminant, defaultValue } = variants;
  return variants.variants
    .map((variant) => {
      const members = shown.flatMap((field) => {
        if (field === discriminant) {
          return [discriminantMember(field.name, variant, defaultValue)];
        }
        if (!variant.accepted.has(field.name))
          return excludedMember(field.name, defaultValue);
        return [member(field, variant.required.has(field.name))];
      });
      return `{ ${members.join(" ")} }`;
    })
    .join(" | ");
}

// The TypeScript type of a blueprint type such as `list<object>`. `path` and
// `field` are those of the field that has the type, when there is one. `path`
// is the field's path as `nestedFields` gives it, which has one `[]` for a
// list or map field however deep its entries are nested.
function typeOf(
  type: string,
  path: string,
  field: Field | undefined,
  mode: Mode,
  values: ValueTypes,
): string {
  const entry = entryType(type);
  if (entry) {
    const inner = typeOf(entry, path, field, mode, values);
    return type.startsWith("list<")
      ? `Array<${inner}>`
      : `Record<string, ${inner}>`;
  }
  if (field && hasValueType(field)) {
    const { name } = values.get(path)!;
    if (mode.kind !== "request" || !field.readOnlyValues) return name;
    const readOnly = field.readOnlyValues.values.map((v) => JSON.stringify(v));
    return `Exclude<${name}, ${readOnly.join(" | ")}>`;
  }
  if (type === "object") {
    if (!field?.fields) return "Record<string, unknown>";
    const entries = entryType(field.type) ? "[]" : "";
    return objectType(field.fields, `${path}${entries}.`, mode, values);
  }
  if (type === "string" || type === "enum") return "string";
  // Cloudflare passes through the timestamp string with its original precision.
  if (type === "timestamp") return mode.aws ? "Date" : "string";
  if (type === "boolean") return "boolean";
  if (NUMBERS.has(type)) return "number";
  // Both AWS SDK blobs and REST binary payloads map to Uint8Array.
  if (type === "binary") return "Uint8Array";
  if (type === "json") return mode.aws ? "AwsDocument" : "unknown";
  throw new Error(`no TypeScript type for the blueprint type ${type}`);
}

/** The resource's type. Only its identity's fields are required. */
export function resourceType(blueprint: Blueprint, values: ValueTypes) {
  const keys = new Set(asArray(blueprint.identity.fields));
  const members = blueprint.fields.map((field) => {
    const optional = keys.has(field.name) ? "" : "?";
    const type = typeOf(
      field.type,
      field.name,
      field,
      { kind: "resource", aws: blueprint.id.startsWith("aws/") },
      values,
    );
    return `${key(field.name)}${optional}: ${type};`;
  });
  return `{ ${members.join(" ")} }`;
}

// Tree representation of a request or response type. Leaves store rendered
// TypeScript types. When `optional` is unset on a container, request objects
// default to optional if all of their members are optional, while response
// objects default to required. `implicit` marks a container created from a
// nested member path before its explicit container entry has been merged in.
// `nullable` adds `| null` to the node's type. A leaf that maps a field has
// the field's path. A request's object whose members map the fields of an
// object with variants, as `requestVariants` gives them, has its variants.
type Node = (
  | { kind: "leaf"; type: string; optional: boolean; field?: string }
  | {
      kind: "object";
      members: Map<string, Node>;
      optional?: boolean;
      implicit?: boolean;
      variants?: NonNullable<ReturnType<typeof requestVariants>>;
    }
  | { kind: "list"; entry: Node; optional?: boolean; implicit?: boolean }
  | { kind: "map"; entry: Node; optional?: boolean; implicit?: boolean }
) & { nullable?: boolean };

// Path container step corresponding to `[]` ("list") or `{}` ("map").
type Step = "list" | "map";

function render(node: Node, mode: Mode): string {
  const type = renderType(node, mode);
  return node.nullable ? `${type} | null` : type;
}

// Intersect independent choices to avoid repeating the rest of the request
// for every combination. An optional never also rules out extra properties
// when the caller passes a variable instead of an object literal.
function renderRequest(
  root: Node & { kind: "object" },
  call: Call,
  mode: Mode,
) {
  const remaining = new Map(root.members);
  const parts = (call.inputChoices ?? []).map(({ oneOf }) => {
    const names = oneOf.flat();
    for (const name of names) remaining.delete(name);
    return oneOf
      .map((group) => {
        const members = new Map<string, Node>();
        for (const name of names) {
          members.set(
            name,
            group.includes(name)
              ? { ...root.members.get(name)!, optional: false }
              : { kind: "leaf", type: "never", optional: true },
          );
        }
        return render({ kind: "object", members }, mode);
      })
      .join(" | ");
  });
  if (call.requiresAtLeastOneOf) {
    parts.push(
      call.requiresAtLeastOneOf
        .map((name) => {
          const members = new Map(remaining);
          members.set(name, { ...members.get(name)!, optional: false });
          return render({ ...root, members }, mode);
        })
        .join(" | "),
    );
  } else if (remaining.size || !parts.length) {
    parts.push(render({ ...root, members: remaining }, mode));
  }
  return parts.length === 1
    ? parts[0]!
    : parts.map((part) => `(${part})`).join(" & ");
}

function renderType(node: Node, mode: Mode): string {
  if (node.kind === "leaf") return node.type;
  if (node.kind === "list") return `Array<${render(node.entry, mode)}>`;
  if (node.kind === "map") return `Record<string, ${render(node.entry, mode)}>`;
  const member = ([name, child]: [string, Node], required = false) =>
    `${key(name)}${!required && isOptionalNode(child, mode) ? "?" : ""}: ${render(child, mode)};`;
  if (!node.variants) {
    return `{ ${[...node.members].map((m) => member(m)).join(" ")} }`;
  }
  const { discriminant, variants, defaultValue } = node.variants;
  // `discriminate` gives an object variants only when each of its members is
  // a leaf that maps one of the object's fields.
  const fieldName = (child: Node) =>
    (child as { field: string }).field.split(".").pop()!;
  return variants
    .map((variant) => {
      const members = [...node.members].flatMap(([name, child]) => {
        const field = fieldName(child);
        if (field === discriminant.name) {
          return [discriminantMember(name, variant, defaultValue)];
        }
        if (!variant.accepted.has(field))
          return excludedMember(name, defaultValue);
        return [member([name, child], variant.required.has(field))];
      });
      return `{ ${members.join(" ")} }`;
    })
    .join(" | ");
}

/**
 * Gives the variants of an object, as `requestVariants` says, to each object
 * in a request's tree whose members are each a leaf that maps a field of the
 * same object field, such as `source.provider` and `source.bucket` for the
 * fields of `sippy.source`.
 */
function discriminate(node: Node, blueprint: Blueprint, mode: Mode) {
  if (node.kind === "leaf") return;
  if (node.kind !== "object") return discriminate(node.entry, blueprint, mode);
  for (const child of node.members.values()) {
    discriminate(child, blueprint, mode);
  }
  const fields = [...node.members.values()].map((child) =>
    child.kind === "leaf" ? child.field : undefined,
  );
  const parents = new Set(
    fields.map((f) => (f?.includes(".") ? f.replace(/\.[^.]*$/, "") : "")),
  );
  const [parent] = parents;
  if (parents.size !== 1 || !parent) return;
  const outer = nestedFields(blueprint.fields).find(
    (f) => f.path === parent.replace(/\[\]$/, ""),
  );
  const variants = requestVariants(
    outer?.field.fields ?? [],
    `${parent}.`,
    mode,
  );
  if (variants) node.variants = variants;
}

function isOptionalNode(node: Node, mode: Mode): boolean {
  if (node.kind === "leaf") return node.optional;
  if (node.optional !== undefined) return node.optional;
  if (node.kind !== "object") return isOptionalNode(node.entry, mode);
  if (mode.kind === "response") return false;
  return [...node.members.values()].every((m) => isOptionalNode(m, mode));
}

// Splits a path into dot-separated segments, rewriting dynamic map segments
// such as `.{key_name}` into `{}` on the preceding segment (for example,
// `result.values.{key_name}.value` -> `["result", "values{}", "value"]`).
const segmentsOf = (path: string) =>
  path.replace(/\.\{[^}]*\}/g, "{}").split(".");

// Inserts `leaf` into `root` at `path` (such as `result.domains[].domain`).
// `optional` overrides whether the containers along `path` are optional,
// including those that wrap `leaf`. Dynamic `{field}` segments turn the
// preceding container into a map.
function insert(
  root: Node & { kind: "object" },
  path: string,
  leaf: Node,
  optional: (boolean | undefined)[] = [],
) {
  const segments = segmentsOf(path);
  let node: Node = root;
  segments.forEach((segment, i) => {
    const { name, steps } = /^(?<name>[^[\]{}]+)(?<steps>(\[\]|\{\})*)$/.exec(
      segment,
    )?.groups ?? {
      name: "",
      steps: "",
    };
    if (!name || node.kind !== "object") {
      throw new Error(`can't place ${path} in a type`);
    }
    const into = (steps!.match(/\[\]|\{\}/g) ?? []).map((step): Step =>
      step === "[]" ? "list" : "map",
    );
    if (i === segments.length - 1) {
      const placed = node.members.get(name);
      const made = wrap(leaf, into);
      // A leaf ending in `[]` or `{}` (such as `urls[]`) implicitly creates its
      // enclosing list or map so an explicit container entry can merge with it.
      if (
        made.kind !== "object" &&
        made.kind !== "leaf" &&
        leaf.kind === "leaf"
      ) {
        made.implicit = true;
      }
      // Merge an implicit container (created by nested members) with its
      // explicit container declaration regardless of declaration order. Only
      // one explicit declaration is allowed, and it controls `optional`.
      if (
        placed &&
        placed.kind !== "leaf" &&
        made.kind !== "leaf" &&
        !placed.implicit !== !made.implicit &&
        sameShape(placed, made)
      ) {
        const [fromMember, container] = placed.implicit
          ? [placed, made]
          : [made, placed];
        fromMember.optional = container.optional;
        fromMember.nullable = container.nullable;
        fromMember.implicit = false;
        node.members.set(name, fromMember);
        return;
      }
      if (placed) throw new Error(`${path} is given twice`);
      if (made.kind !== "leaf" && optional[i] !== undefined) {
        made.optional = optional[i];
      }
      node.members.set(name, made);
      return;
    }
    let child = node.members.get(name);
    if (!child) {
      const made = wrap({ kind: "object", members: new Map() }, into);
      if (made.kind !== "leaf") made.implicit = true;
      child = made;
      node.members.set(name, child);
    }
    if (child.kind !== "leaf" && child.optional === undefined) {
      child.optional = optional[i];
    }
    for (const step of into) {
      if (child.kind !== step) throw new Error(`can't place ${path}`);
      child = child.entry;
    }
    node = child;
  });
}

const wrap = (leaf: Node, steps: Step[]): Node => {
  const [step, ...rest] = steps;
  return step ? { kind: step, entry: wrap(leaf, rest) } : leaf;
};

// Returns true if two container nodes have the same nesting of lists/maps
// around either objects or leaves (so an implicit container can merge with its
// explicit declaration).
function sameShape(a: Node, b: Node, inList = false): boolean {
  if (a.kind === "list" && b.kind === "list") {
    return sameShape(a.entry, b.entry, true);
  }
  if (a.kind === "map" && b.kind === "map") {
    return sameShape(a.entry, b.entry, true);
  }
  if (a.kind === "leaf" && b.kind === "leaf") return inList;
  return a.kind === "object" && b.kind === "object";
}

// Whether another name of `names` is a member of the value of `name`.
const hasMembers = (name: { path: string }, names: { path: string }[]) =>
  names.some((other) => isInside(other.path, name.path));

// Builds a container node for an unmapped entry whose nested members are
// declared separately. Object types produce nested lists around an empty
// object, while scalar lists (such as `list<string>`) produce a list around a
// placeholder leaf that the `<container>[]` entry replaces. Assumes
// `throwOnMemberProblems` has already rejected non-container types.
function containerOf(send: Unmapped, type: string, optional: boolean): Node {
  const depth = objectDepth(send.type);
  const node =
    depth === undefined
      ? wrap(
          {
            kind: "leaf",
            type: /^Array<(.+)>$/.exec(type)![1]!,
            optional: false,
          },
          ["list"],
        )
      : wrap(
          { kind: "object", members: new Map() },
          Array<Step>(depth).fill("list"),
        );
  node.optional = optional;
  return node;
}

// The node of a name in a call's sends or returns: a leaf, or the container
// of an unmapped name whose members other names give.
const nodeOf = (
  name: Mapping | Unmapped,
  names: (Mapping | Unmapped)[],
  type: string,
  optional: boolean,
): Node =>
  !("field" in name) && hasMembers(name, names)
    ? containerOf(name, type, optional)
    : { kind: "leaf", type, optional, field: (name as Mapping).field };

// Renders an unmapped type, substituting literal union members when `enum`
// values are specified (including inside lists and maps).
function unmappedType(
  type: string,
  literals: readonly string[] | undefined,
  mode: Mode,
  values: ValueTypes,
): string {
  if (!literals) return typeOf(type, "", undefined, mode, values);
  const entry = entryType(type);
  if (entry) {
    const inner = unmappedType(entry, literals, mode, values);
    return type.startsWith("list<")
      ? `Array<${inner}>`
      : `Record<string, ${inner}>`;
  }
  if (type === "enum")
    return literals.map((v) => JSON.stringify(v)).join(" | ");
  return typeOf(type, "", undefined, mode, values);
}

function mappingType(
  blueprint: Blueprint,
  mapping: Mapping | Unmapped,
  mode: Mode,
  values: ValueTypes,
) {
  if (!("field" in mapping)) {
    return {
      type: unmappedType(mapping.type, mapping.values, mode, values),
      field: undefined,
    };
  }
  const found = nestedFields(blueprint.fields).find(
    (f) => f.path === mapping.field,
  );
  if (!found) throw new Error(`${mapping.path} maps an unknown field`);
  return {
    type: withUnsetValue(
      typeOf(found.field.type, found.path, found.field, mode, values),
      found.field,
      mode,
    ),
    field: found.field,
    nested: found.path.includes("."),
  };
}

// The field at a path such as `cors.rules[].id`, and each field that it is
// inside, from the outermost.
function fieldChain(blueprint: Blueprint, fieldPath: string) {
  const all = nestedFields(blueprint.fields);
  const segments = fieldPath.split(".");
  return segments.map((_, i) => {
    const prefix = segments
      .slice(0, i + 1)
      .join(".")
      .replace(/(\[\])+$/, "");
    return all.find((f) => f.path === prefix)!.field;
  });
}

// Whether the read can leave out each object or list on a response path, such
// as `result.source.provider`, that maps a field, such as
// `sippy.source.provider`. The path's segments match the field and the fields
// that it is inside, from the end: `source` is `sippy.source`, and `result` is
// `sippy`. A segment that matches a nested field is optional when the read can
// leave that field out. A segment that stands for the top-level field, such as
// `previews_base_config` in `result.previews_base_config.env`, is optional only
// when the field says that it can be omitted, with `omittedFromResponseWhen` or
// an omitted default. The answer's first segment is always required, even when
// it stands for the top-level field, as `result` does for `cors.rules`: a
// successful answer always has it. So are segments that only wrap the answer.
function responseOptional(blueprint: Blueprint, path: string, field: string) {
  const chain = fieldChain(blueprint, field);
  const segments = segmentsOf(path);
  return segments.map((_, i) => {
    const j = chain.length - (segments.length - i);
    if (i === segments.length - 1 || j < 0) return false;
    if (j > 0) return readMayOmit(chain[j]!, true);
    const top = chain[0]!;
    return (
      i > 0 &&
      (top.omittedFromResponseWhen !== undefined ||
        top.readWhenNeverSet?.omitted === true)
    );
  });
}

// Whether a request can leave out each object or list on a path, such as
// `source.provider`, that sends a field, such as `sippy.source.provider`. The
// path's segments match the field and the fields that it is inside, from the
// end, as in `responseOptional`. A segment is required when its field's
// `requiredBy` names the call. A list field's segment is otherwise optional, as
// a required entry only says what each entry must have. Any other segment is
// left undecided, so that the object is optional when each of its members is.
//
// A last segment such as `Layers[]` that sends `Layers[].Arn` sends each entry
// as the field: its list is the field that the sent field is inside.
function requestOptional(
  blueprint: Blueprint,
  path: string,
  field: string,
  call: string,
) {
  const chain = fieldChain(blueprint, field);
  const names = field.split(".");
  const segments = segmentsOf(path);
  return segments.map((segment, i) => {
    const last = i === segments.length - 1;
    const j = chain.length - (segments.length - i) - (last ? 1 : 0);
    const outer = chain[j];
    if (!outer) return undefined;
    const list = segment.endsWith("[]") && names[j]!.endsWith("[]");
    if (last && !list) return undefined;
    if (asArray(outer.requiredBy).some((r) => r.call === call)) return false;
    return list ? true : undefined;
  });
}

// Throws on the first member or call-structure violation (matching the rules
// enforced by `pok check`).
function throwOnMemberProblems(
  blueprint: Blueprint,
  call: Call,
  side: "sends" | "returns",
) {
  const [problem] = [
    ...memberProblems(side, call[side]),
    ...callProblems(blueprint, call),
  ];
  if (problem) throw new Error(`${call.name} ${problem}`);
}

const isBinaryBody = (
  blueprint: Blueprint,
  name: Mapping | Unmapped,
): boolean => name.path === "$" && blueprintType(blueprint, name) === "binary";

const blueprintType = (blueprint: Blueprint, name: Mapping | Unmapped) =>
  "field" in name
    ? nestedFields(blueprint.fields).find((f) => f.path === name.field)?.field
        .type
    : name.type;

// Normalizes a REST `sends` path into the generated input property path,
// mapping the whole-body `$` to `body` and indexed positions (such as `ids[0]`)
// to generic list elements (`ids[]`).
const inputPath = (path: string) =>
  path.replace(/^\$/, "body").replace(/\[\d+\]/g, "[]");

/** Fixed `const` values injected into a REST request without caller input. */
export type Consts = {
  /** Top-level `[name, serializedValue]` pairs grouped by request place. */
  names: Map<RequestPlace, [string, string][]>;
  /**
   * List-element `[member, serializedValue]` pairs grouped by input list name
   * (for example, `base64` from `$[].base64`).
   */
  entries: Map<string, [string, string][]>;
};

function constsOf(call: Call): Consts {
  const consts: Consts = { names: new Map(), entries: new Map() };
  for (const send of call.sends.filter(isConst)) {
    const value = JSON.stringify(send.const);
    const [list, member] = inputPath(send.path).split("[].");
    if (member) {
      consts.entries.set(list!, [
        ...(consts.entries.get(list!) ?? []),
        [member, value],
      ]);
    } else {
      const place = send.in ?? "body";
      consts.names.set(place, [
        ...(consts.names.get(place) ?? []),
        [send.path, value],
      ]);
    }
  }
  return consts;
}

// What a name in a request carries: a field's path, or an unmapped type.
const sourceOf = (send: Mapping | Unmapped) =>
  "field" in send ? `field ${send.field}` : `unmapped ${send.type}`;

/**
 * Builds the generated input type and request-encoding metadata for a REST
 * call.
 *
 * A parameter name may appear in multiple request places (for example,
 * `zone_id` in both `path` and `body`) only when every place maps the same
 * field or unmapped type; otherwise this function throws.
 *
 * Whole-body `$` entries map to a required `body` input property (`whole:
 * "raw"` for binary bodies, `"json"` otherwise). Binary multipart parts accept
 * `Uint8Array | Blob`.
 *
 * `json`-typed parameters sent outside the JSON body are added to `encoded` so
 * the generated client serializes them with `JSON.stringify` (ensuring strings
 * are quoted as JSON text). Query list parameters marked `commaSeparated` are
 * added to `commaSeparated`.
 */
export function requestOf(
  blueprint: Blueprint,
  call: Call,
  values: ValueTypes,
) {
  throwOnMemberProblems(blueprint, call, "sends");
  const mode = modeOf(blueprint, "request", call);
  const root: Node & { kind: "object" } = {
    kind: "object",
    members: new Map(),
  };
  const places = new Map<string, RequestPlace[]>();
  const encoded = new Set<string>();
  const commaSeparated = new Set<string>();
  const members = new Set<Mapping | Unmapped>(fieldMembers(call));
  const inputs = call.sends.filter(
    (send) => !isConst(send) && !members.has(send),
  );
  const byTop = Map.groupBy(
    inputs,
    (send) => inputPath(send.path).split(/[.[]/)[0]!,
  );
  for (const [top, sends] of byTop) {
    const inPlaces = [
      ...new Set(sends.map((send) => (send.in ?? "body") as RequestPlace)),
    ];
    places.set(top, inPlaces);
    if (
      sends.some(
        (s) => s.path === top && blueprintType(blueprint, s) === "json",
      )
    ) {
      encoded.add(top);
    }
    if (sends.some((s) => s.path === top && s.commaSeparated)) {
      commaSeparated.add(top);
    }
    if (inPlaces.length === 1) {
      for (const send of sends) {
        const mapped = mappingType(blueprint, send, mode, values);
        const { field, nested } = mapped;
        const type =
          inPlaces[0] === "part" && mapped.type === "Uint8Array"
            ? "Uint8Array | Blob"
            : mapped.type;
        const optional =
          inPlaces[0] !== "path" &&
          send.path !== "$" &&
          sendIsOptional(send, field, !!nested, mode);
        const path = inputPath(send.path);
        const outer =
          "field" in send
            ? requestOptional(blueprint, path, send.field, call.name)
            : [];
        insert(root, path, nodeOf(send, call.sends, type, optional), outer);
      }
      continue;
    }
    const shared =
      sends.every((send) => send.path === top) &&
      new Set(sends.map(sourceOf)).size === 1;
    if (!shared) {
      throw new Error(
        `${call.name} sends ${top} in the ${inPlaces.join(" and the ")} with different values. A name in two places must send the same field in each.`,
      );
    }
    const { type, field, nested } = mappingType(
      blueprint,
      sends[0]!,
      mode,
      values,
    );
    const optional =
      !inPlaces.includes("path") &&
      sendIsOptional(sends[0]!, field, !!nested, mode);
    insert(root, top, nodeOf(sends[0]!, call.sends, type, optional));
  }
  const sendsWhole = call.sends.some((send) => isWholeBody(send.path));
  discriminate(root, blueprint, mode);
  const whole = !sendsWhole
    ? undefined
    : call.sends.some((send) => isBinaryBody(blueprint, send))
      ? ("raw" as const)
      : ("json" as const);
  if (whole) {
    places.delete("body");
    // Whole-body requests always require `body`, even when all element fields
    // are optional.
    const body = root.members.get("body");
    if (body && body.kind !== "leaf") body.optional = false;
  }
  return {
    places,
    consts: constsOf(call),
    whole,
    encoded,
    commaSeparated,
    type: renderRequest(root, call, mode),
  };
}

/**
 * The input type of an AWS SDK call. The SDK sends the whole input in the
 * body, so a call's `sends` gives no places. A path that names a list entry,
 * such as `logGroupIdentifiers[0]`, makes its member a list.
 */
export function sdkRequestOf(
  blueprint: Blueprint,
  call: Call,
  values: ValueTypes,
) {
  throwOnMemberProblems(blueprint, call, "sends");
  const mode = modeOf(blueprint, "request", call);
  const root: Node & { kind: "object" } = {
    kind: "object",
    members: new Map(),
  };
  const members = new Set<Mapping | Unmapped>(fieldMembers(call));
  for (const send of call.sends) {
    if (send.in !== undefined) {
      throw new Error(
        `${call.name} sends ${send.path} in the ${send.in}. An AWS SDK call takes its whole input as one object.`,
      );
    }
    if (members.has(send)) continue;
    const { type, field, nested } = mappingType(blueprint, send, mode, values);
    const optional = sendIsOptional(send, field, !!nested, mode);
    const path = send.path.replace(/\[\d+\]/g, "[]");
    const outer =
      "field" in send
        ? requestOptional(blueprint, path, send.field, call.name)
        : [];
    insert(root, path, nodeOf(send, call.sends, type, optional), outer);
  }
  discriminate(root, blueprint, mode);
  return renderRequest(root, call, mode);
}

/**
 * Returns the top-level AWS SDK input property names that map to an optional
 * field with `requiredWhen`.
 *
 * AWS SDK command types cannot express conditional requirements and may mark
 * these properties as required, while still allowing `undefined` values (which
 * the SDK omits during serialization). Pre-populating these keys with
 * `undefined` before spreading caller input satisfies the SDK type while
 * keeping the remaining properties type-checked.
 */
export function conditionalMembers(blueprint: Blueprint, call: Call) {
  const mode = modeOf(blueprint, "request", call);
  return call.sends.flatMap((send) => {
    if (!("field" in send) || !isIdentifier(send.path)) return [];
    const field = blueprint.fields.find((f) => f.name === send.field);
    return field?.requiredWhen && isOptional(field, false, mode)
      ? [send.path]
      : [];
  });
}

/**
 * The type of a call's response, from its `returns`. A member that maps a field
 * is optional when the read can leave it out, as `readMayOmit` says. A member
 * that maps no field is optional when it has `omittedFromResponseWhen`, and can
 * be `null` when it has `nullWhen`.
 *
 * With `keep`, the type has only those top-level members of the response, or is
 * the type of the member itself when `keep` names one. A member that the
 * returns don't describe is `unknown`.
 */
export function responseOf(
  blueprint: Blueprint,
  call: Call,
  values: ValueTypes,
  keep?: readonly string[],
) {
  throwOnMemberProblems(blueprint, call, "returns");
  const mode = modeOf(blueprint, "response", call);
  const root: Node & { kind: "object" } = {
    kind: "object",
    members: new Map(),
  };
  for (const ret of call.returns) {
    const { type, field, nested } = mappingType(blueprint, ret, mode, values);
    const optional = field
      ? isOptional(field, !!nested, mode)
      : "omittedFromResponseWhen" in ret &&
        ret.omittedFromResponseWhen !== undefined;
    const outer =
      "field" in ret ? responseOptional(blueprint, ret.path, ret.field) : [];
    const node = nodeOf(ret, call.returns, type, optional);
    if ("nullWhen" in ret && ret.nullWhen !== undefined) node.nullable = true;
    insert(root, ret.path, node, outer);
  }
  if (!keep) return render(root, mode);
  const kept = keep.map((name): [string, Node] => [
    name,
    root.members.get(name) ?? {
      kind: "leaf",
      type: "unknown",
      optional: false,
    },
  ]);
  if (kept.length === 1) {
    const [, node] = kept[0]!;
    const type = render(node, mode);
    return isOptionalNode(node, mode) ? `${type} | undefined` : type;
  }
  return render({ kind: "object", members: new Map(kept) }, mode);
}

// Narrows a rendered TypeScript type to the header parser kind accepted by
// `answerMethod`.
const headerType = (type: string) =>
  type === "boolean" ? "boolean" : type === "number" ? "number" : "string";

/**
 * Builds the output type and header parser map for a REST call that returns a
 * raw binary body (`$`), or returns `undefined` for JSON responses.
 *
 * The output type has the shape `{ body: Uint8Array; ...headers }`. A header
 * property is optional when its mapped field may be omitted on read, or when an
 * unmapped header specifies `omittedFromResponseWhen`. A call that also lists
 * a JSON result returns a union of the two response types.
 */
export function answerOf(blueprint: Blueprint, call: Call, values: ValueTypes) {
  if (!call.returns.some((ret) => isBinaryBody(blueprint, ret))) {
    return undefined;
  }
  throwOnMemberProblems(blueprint, call, "returns");
  const mode = modeOf(blueprint, "response", call);
  const headers: Record<string, string> = {};
  const members = ["body: Uint8Array;"];
  for (const ret of call.returns.filter((r) => r.in === "header")) {
    const { type, field, nested } = mappingType(blueprint, ret, mode, values);
    const optional = field
      ? isOptional(field, !!nested, mode)
      : "omittedFromResponseWhen" in ret &&
        ret.omittedFromResponseWhen !== undefined;
    headers[ret.path] = headerType(type);
    members.push(`${key(ret.path)}${optional ? "?" : ""}: ${type};`);
  }
  const binary = `{ ${members.join(" ")} }`;
  const json = call.returns.filter((r) => r.path !== "$" && !r.in);
  const type = json.length
    ? `${binary} | ${responseOf(blueprint, { ...call, returns: json }, values, ["result"])}`
    : binary;
  return { type, headers, jsonResult: json.length > 0 };
}
