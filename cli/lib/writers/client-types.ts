import type {
  Blueprint,
  Call,
  Field,
  Mapping,
  Unmapped,
} from "../../../schema/index.d.ts";
import { asArray } from "../../utils/array.ts";
import { nestedFields } from "../queries/fields.ts";

/**
 * Which members of an object type are optional. In the resource, every member
 * is optional. In a call's request, a member is required when the field's
 * `required` names the call. In a response, a member is optional when the read
 * leaves out a field that no caller has set.
 */
export type Mode =
  | { kind: "resource" }
  | { kind: "request"; call: string }
  | { kind: "response" };

const NUMBERS = new Set(["integer", "long", "double", "float", "number"]);

const isIdentifier = (name: string) => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name);

/** A name as an object type's key. */
export const key = (name: string) =>
  isIdentifier(name) ? name : JSON.stringify(name);

/** The member `name` of the object in `object`, as an expression. */
export const member = (object: string, name: string) =>
  isIdentifier(name)
    ? `${object}.${name}`
    : `${object}[${JSON.stringify(name)}]`;

const pascal = (path: string) =>
  path
    .replace(/\[\]/g, "")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((part) => part[0]!.toUpperCase() + part.slice(1))
    .join("");

// The type of a list's or map's entries, such as `string` in `list<string>`.
function entryType(type: string): string | undefined {
  const list = /^list<(.+)>$/.exec(type);
  if (list) return list[1]!.trim();
  const map = /^map<\s*string\s*,(.+)>$/.exec(type);
  if (map) return map[1]!.trim();
  return undefined;
}

/** A named type for each field that has `values`, by the field's path. */
export function valueTypes(blueprint: Blueprint) {
  const types = new Map<string, { name: string; source: string }>();
  for (const { path, field } of nestedFields(blueprint.fields)) {
    if (!field.values) continue;
    let scalar = field.type;
    while (entryType(scalar)) scalar = entryType(scalar)!;
    const literals = field.values.map((value) =>
      NUMBERS.has(scalar) ? String(Number(value)) : JSON.stringify(value),
    );
    types.set(path, { name: pascal(path), source: literals.join(" | ") });
  }
  const names = [...types.values()].map((t) => t.name);
  const repeated = names.find((name, i) => names.indexOf(name) !== i);
  if (repeated) {
    throw new Error(`${blueprint.id}: two fields give the type ${repeated}`);
  }
  return types;
}

export type ValueTypes = ReturnType<typeof valueTypes>;

function isOptional(field: Field, mode: Mode) {
  if (mode.kind === "resource") return true;
  if (mode.kind === "request") {
    return !asArray(field.required).some((r) => r.call === mode.call);
  }
  return field.default?.omitted === true;
}

function objectType(
  fields: Field[],
  prefix: string,
  mode: Mode,
  values: ValueTypes,
): string {
  const members = fields.map((field) => {
    const optional = isOptional(field, mode) ? "?" : "";
    const type = fieldType(field, prefix + field.name, mode, values);
    return `${key(field.name)}${optional}: ${type};`;
  });
  return `{ ${members.join(" ")} }`;
}

// The TypeScript type of a blueprint type such as `list<object>`. `path` is
// the path of the field that has the type, when there is one.
function typeOf(
  type: string,
  field: { path: string; field: Field } | undefined,
  mode: Mode,
  values: ValueTypes,
): string {
  const entry = entryType(type);
  if (entry) {
    const inner = typeOf(
      entry,
      field && { path: `${field.path}[]`, field: field.field },
      mode,
      values,
    );
    return type.startsWith("list<")
      ? `Array<${inner}>`
      : `Record<string, ${inner}>`;
  }
  if (field?.field.values) {
    return values.get(field.path.replace(/(\[\])+$/, ""))!.name;
  }
  if (type === "object") {
    if (!field?.field.fields) return "Record<string, unknown>";
    return objectType(field.field.fields, `${field.path}.`, mode, values);
  }
  if (type === "string" || type === "enum" || type === "timestamp") {
    return "string";
  }
  if (type === "boolean") return "boolean";
  if (NUMBERS.has(type)) return "number";
  throw new Error(`no TypeScript type for the blueprint type ${type}`);
}

export function fieldType(
  field: Field,
  path: string,
  mode: Mode,
  values: ValueTypes,
) {
  return typeOf(field.type, { path, field }, mode, values);
}

/** The resource's type. Only its identity's fields are required. */
export function resourceType(blueprint: Blueprint, values: ValueTypes) {
  const keys = new Set(asArray(blueprint.identity.key));
  const members = blueprint.fields.map((field) => {
    const optional = keys.has(field.name) ? "" : "?";
    const type = fieldType(field, field.name, { kind: "resource" }, values);
    return `${key(field.name)}${optional}: ${type};`;
  });
  return `{ ${members.join(" ")} }`;
}

// A tree of the names in a request or response. A leaf holds a type.
type Node =
  | { kind: "leaf"; type: string; optional: boolean }
  | { kind: "object"; members: Map<string, Node> }
  | { kind: "list"; entry: Node };

function render(node: Node): string {
  if (node.kind === "leaf") return node.type;
  if (node.kind === "list") return `Array<${render(node.entry)}>`;
  const members = [...node.members].map(
    ([name, child]) =>
      `${key(name)}${isOptionalNode(child) ? "?" : ""}: ${render(child)};`,
  );
  return `{ ${members.join(" ")} }`;
}

// An object is optional when each of its members is.
function isOptionalNode(node: Node): boolean {
  if (node.kind === "leaf") return node.optional;
  if (node.kind === "list") return isOptionalNode(node.entry);
  return [...node.members.values()].every(isOptionalNode);
}

// Puts a leaf at a path such as `result.domains[].domain` in the tree.
function insert(root: Node & { kind: "object" }, path: string, leaf: Node) {
  const segments = path.split(".");
  let node: Node = root;
  segments.forEach((segment, i) => {
    const { name, lists } = /^(?<name>[^[\]]+)(?<lists>(\[\])*)$/.exec(segment)
      ?.groups ?? { name: "", lists: "" };
    if (!name || node.kind !== "object") {
      throw new Error(`can't place ${path} in a type`);
    }
    const depth = lists!.length / 2;
    if (i === segments.length - 1) {
      if (node.members.has(name)) throw new Error(`${path} is given twice`);
      node.members.set(name, wrap(leaf, depth));
      return;
    }
    let child = node.members.get(name);
    if (!child) {
      child = wrap({ kind: "object", members: new Map() }, depth);
      node.members.set(name, child);
    }
    for (let d = 0; d < depth; d++) {
      if (child.kind !== "list") throw new Error(`can't place ${path}`);
      child = child.entry;
    }
    node = child;
  });
}

const wrap = (leaf: Node, depth: number): Node =>
  depth === 0 ? leaf : { kind: "list", entry: wrap(leaf, depth - 1) };

function mappingType(
  blueprint: Blueprint,
  mapping: Mapping | Unmapped,
  mode: Mode,
  values: ValueTypes,
) {
  if (!("field" in mapping)) {
    return {
      type: typeOf(mapping.type, undefined, mode, values),
      field: undefined,
    };
  }
  const found = nestedFields(blueprint.fields).find(
    (f) => f.path === mapping.field,
  );
  if (!found) throw new Error(`${mapping.path} maps an unknown field`);
  return {
    type: fieldType(found.field, found.path, mode, values),
    field: found.field,
  };
}

/** The request of a REST call: each member, its place and the input's type. */
export function requestOf(
  blueprint: Blueprint,
  call: Call,
  values: ValueTypes,
) {
  const mode: Mode = { kind: "request", call: call.name };
  const root: Node & { kind: "object" } = {
    kind: "object",
    members: new Map(),
  };
  const places = new Map<string, string>();
  for (const send of call.sends) {
    if (/\[/.test(send.path)) {
      throw new Error(`${call.name} sends a list entry: ${send.path}`);
    }
    const place = send.in ?? "body";
    const top = send.path.split(".")[0]!;
    if (places.has(top) && places.get(top) !== place) {
      throw new Error(`${call.name} sends ${top} in two places`);
    }
    places.set(top, place);
    const { type, field } = mappingType(blueprint, send, mode, values);
    const optional =
      place === "path" ? false : !field || isOptional(field, mode);
    insert(root, send.path, { kind: "leaf", type, optional });
  }
  return { places, type: render(root) };
}

/** The type of a call's response, from its `returns`. */
export function responseOf(
  blueprint: Blueprint,
  call: Call,
  values: ValueTypes,
) {
  const mode: Mode = { kind: "response" };
  const root: Node & { kind: "object" } = {
    kind: "object",
    members: new Map(),
  };
  for (const ret of call.returns) {
    const { type, field } = mappingType(blueprint, ret, mode, values);
    const optional = !!field && isOptional(field, mode);
    insert(root, ret.path, { kind: "leaf", type, optional });
  }
  return render(root);
}
