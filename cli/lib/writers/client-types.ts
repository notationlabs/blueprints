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

/**
 * Which members of an object type are optional. In the resource, every member
 * is optional. In a call's request, a member is required when the field's
 * `required` names the call, or, for a name that maps no field, when the name
 * has `required`. In a response, a member is optional when the
 * read can leave the field out, as `readMayOmit` says.
 *
 * A request's `members` are the paths of the fields that its call's `sends`
 * name inside a field that they send, such as `policies[].id`.
 */
type Mode = (
  | { kind: "resource" }
  | { kind: "request"; call: string; members: Set<string> }
  | { kind: "response"; call: string }
) & { timestamp: TimestampType };

/**
 * The TypeScript type of a `timestamp`. An AWS SDK takes and returns a
 * timestamp as a `Date`. A Cloudflare call sends and answers JSON, in which a
 * timestamp is a string, and the client passes the JSON as it is, so a
 * timestamp stays the string that Cloudflare sends, such as
 * `2024-05-01T12:00:00.123456Z`, which a `Date` would cut to milliseconds.
 */
type TimestampType = "Date" | "string";

const timestampOf = (blueprint: Blueprint): TimestampType =>
  blueprint.id.startsWith("aws/") ? "Date" : "string";

const modeOf = (
  blueprint: Blueprint,
  kind: "request" | "response",
  call: Call,
): Mode => {
  const timestamp = timestampOf(blueprint);
  if (kind === "response") return { kind, call: call.name, timestamp };
  const members = new Set(fieldMembers(call).map((send) => send.field));
  return { kind, call: call.name, members, timestamp };
};

// The names of a call's `sends` that map a field inside the field of another
// name that the call sends, such as `policies[].id` inside `policies`. The
// request's type has each of them in the value of the outer name, so they
// aren't placed in it on their own.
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
      inner.default?.value !== undefined ||
      inner.default?.assigned === true ||
      hasDefaultInside(inner),
  );
}

/**
 * Whether a read can leave a field out. `nested` is true for a field inside
 * another field, where "left out" means left out of the outer field's value.
 *
 * The field's `default` says what the read returns when no caller has set the
 * field. Without a `default`:
 * - The read returns a field that the provider sets.
 * - The read returns an object field when a field inside it has a default
 *   value.
 * - A field with an `unsetCall` can be removed, so the read can leave it out.
 * - Otherwise the read returns the field when every call that sets it
 *   requires it. For a top-level field these are its `createCall`s, because a
 *   `changeCall` that leaves the field out doesn't remove it. A nested field
 *   is written with the outer field's value, so these are its `createCall`s
 *   and its `changeCall`s.
 */
export function readMayOmit(field: Field, nested: boolean) {
  if (field.default) return field.default.omitted === true;
  if (field.role === "output") return false;
  if (hasDefaultInside(field)) return false;
  if (field.unsetCall) return true;
  const setters = [
    ...asArray(field.createCall),
    ...(nested ? asArray(field.changeCall) : []),
  ];
  const required = new Set(asArray(field.required).map((r) => r.call));
  return setters.length === 0 || !setters.every((c) => required.has(c));
}

function isOptional(field: Field, nested: boolean, mode: Mode) {
  if (mode.kind === "resource") return true;
  if (mode.kind === "request") {
    return !asArray(field.required).some((r) => r.call === mode.call);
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

// The fields of an object type. A response has only the fields that its call
// returns, which are the fields whose `readCall` names the call. A request
// leaves out a field that only the provider sets, unless the call's `sends`
// name it.
function objectType(
  fields: Field[],
  prefix: string,
  mode: Mode,
  values: ValueTypes,
): string {
  const shown = fields.filter((field) => {
    if (mode.kind === "response") {
      return asArray(field.readCall).includes(mode.call);
    }
    if (mode.kind === "request" && field.role === "output") {
      return mode.members.has(prefix + field.name);
    }
    return true;
  });
  const members = shown.map((field) => {
    const optional = isOptional(field, prefix !== "", mode) ? "?" : "";
    const type = typeOf(field.type, prefix + field.name, field, mode, values);
    return `${key(field.name)}${optional}: ${type};`;
  });
  return `{ ${members.join(" ")} }`;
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
  if (field && hasValueType(field)) return values.get(path)!.name;
  if (type === "object") {
    if (!field?.fields) return "Record<string, unknown>";
    const entries = entryType(field.type) ? "[]" : "";
    return objectType(field.fields, `${path}${entries}.`, mode, values);
  }
  if (type === "string" || type === "enum") return "string";
  if (type === "timestamp") return mode.timestamp;
  if (type === "boolean") return "boolean";
  if (NUMBERS.has(type)) return "number";
  // The AWS SDKs take and return a blob as bytes.
  if (type === "binary") return "Uint8Array";
  if (type === "json") return "unknown";
  throw new Error(`no TypeScript type for the blueprint type ${type}`);
}

/** The resource's type. Only its identity's fields are required. */
export function resourceType(blueprint: Blueprint, values: ValueTypes) {
  const keys = new Set(asArray(blueprint.identity.key));
  const members = blueprint.fields.map((field) => {
    const optional = keys.has(field.name) ? "" : "?";
    const type = typeOf(
      field.type,
      field.name,
      field,
      { kind: "resource", timestamp: timestampOf(blueprint) },
      values,
    );
    return `${key(field.name)}${optional}: ${type};`;
  });
  return `{ ${members.join(" ")} }`;
}

// A tree of the names in a request or response. A leaf holds a type. An
// object or a list is optional when `optional` says so. Else, in a request,
// an object is optional when each of its members is, and in a response it is
// required. `implicit` marks an object or list that a member's path made, and
// that the container's own name hasn't been merged into.
type Node =
  | { kind: "leaf"; type: string; optional: boolean }
  | {
      kind: "object";
      members: Map<string, Node>;
      optional?: boolean;
      implicit?: boolean;
    }
  | { kind: "list"; entry: Node; optional?: boolean; implicit?: boolean }
  | { kind: "map"; entry: Node; optional?: boolean; implicit?: boolean };

// A step into the entries of a list, `[]`, or of a map, `{}`.
type Step = "list" | "map";

function render(node: Node, mode: Mode): string {
  if (node.kind === "leaf") return node.type;
  if (node.kind === "list") return `Array<${render(node.entry, mode)}>`;
  if (node.kind === "map") return `Record<string, ${render(node.entry, mode)}>`;
  const members = [...node.members].map(
    ([name, child]) =>
      `${key(name)}${isOptionalNode(child, mode) ? "?" : ""}: ${render(child, mode)};`,
  );
  return `{ ${members.join(" ")} }`;
}

function isOptionalNode(node: Node, mode: Mode): boolean {
  if (node.kind === "leaf") return node.optional;
  if (node.optional !== undefined) return node.optional;
  if (node.kind !== "object") return isOptionalNode(node.entry, mode);
  if (mode.kind === "response") return false;
  return [...node.members.values()].every((m) => isOptionalNode(m, mode));
}

// The segments of a path, such as `result`, `values{}` and `value` for
// `result.values.{key_name}.value`, where `{}` steps into the entries of a
// map, as `[]` steps into those of a list.
const segmentsOf = (path: string) =>
  path.replace(/\.\{[^}]*\}/g, "{}").split(".");

// Puts a leaf at a path such as `result.domains[].domain` in the tree.
// `optional` gives, for some segments of the path before the last, whether
// the object or list at that segment is optional. A segment `{field}` makes
// the object before it a map, whose entries are keyed by the field's values.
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
      // A leaf at a path such as `urls[]` makes the list that it is the entry
      // of, as a member's path makes its container.
      if (
        made.kind !== "object" &&
        made.kind !== "leaf" &&
        leaf.kind === "leaf"
      ) {
        made.implicit = true;
      }
      // The container that a member made has the member, and the
      // container's own name only sets whether it is optional. Either can be
      // placed first, and the container's name can be placed once.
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
        fromMember.implicit = false;
        node.members.set(name, fromMember);
        return;
      }
      if (placed) throw new Error(`${path} is given twice`);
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

// Whether two nodes are objects, or lists or maps of the same depth of
// objects or of leaves.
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

// The node of an unmapped name whose members other names give: an empty
// object, in as many lists as its type has, or, for a list of a scalar such
// as `list<string>`, a list of a leaf, whose entry the member `urls[]` gives
// in place of this one. `throwOnMemberProblems` has refused a type without
// members.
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
    : { kind: "leaf", type, optional };

// An unmapped enum with values, or a list or map of one, takes only those
// values.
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
    type: typeOf(found.field.type, found.path, found.field, mode, values),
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

// Whether the read can leave out each object or list on a response path,
// such as `result.source.provider`, that maps a field, such as
// `sippy.source.provider`. The path's segments match the field and the fields
// that it is inside, from the end: `source` is `sippy.source`, and `result` is
// `sippy`. Only a segment that matches a nested field can be optional. The
// other segments, such as `result`, wrap the answer or stand for the
// top-level field, and a successful answer always has them.
function responseOptional(blueprint: Blueprint, path: string, field: string) {
  const chain = fieldChain(blueprint, field);
  const segments = segmentsOf(path);
  return segments.map((_, i) => {
    const j = chain.length - (segments.length - i);
    return i < segments.length - 1 && j > 0
      ? readMayOmit(chain[j]!, true)
      : false;
  });
}

// Whether a request can leave out each object or list on a path, such as
// `source.provider`, that sends a field, such as `sippy.source.provider`. The
// path's segments match the field and the fields that it is inside, from the
// end, as in `responseOptional`. A segment is required when its field's
// `required` names the call. Otherwise it is left undecided, so that the
// object is optional when each of its members is.
function requestOptional(
  blueprint: Blueprint,
  path: string,
  field: string,
  call: string,
) {
  const chain = fieldChain(blueprint, field);
  const segments = segmentsOf(path);
  return segments.map((_, i) => {
    const outer = chain[chain.length - (segments.length - i)];
    const required = asArray(outer?.required).some((r) => r.call === call);
    return i < segments.length - 1 && required ? false : undefined;
  });
}

// Throws the first problem with the members of unmapped names in a call's
// `sends` or `returns`, or with the call's other names, which `pok check`
// reports too.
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

// Whether a name of a call's sends or returns is the binary whole body, `$`.
const isBinaryBody = (
  blueprint: Blueprint,
  name: Mapping | Unmapped,
): boolean => name.path === "$" && blueprintType(blueprint, name) === "binary";

// The blueprint type of a name of a call's sends or returns.
const blueprintType = (blueprint: Blueprint, name: Mapping | Unmapped) =>
  "field" in name
    ? nestedFields(blueprint.fields).find((f) => f.path === name.field)?.field
        .type
    : name.type;

// The input's path of a name of a REST call's request: `$`, the whole body,
// is the member `body`, and the entry at a position of a list, such as
// `ids[0]`, is any entry, as in an AWS SDK call's input.
const inputPath = (path: string) =>
  path.replace(/^\$/, "body").replace(/\[\d+\]/g, "[]");

/**
 * The values that a REST call's request sends without its input, as `const`
 * says: the names of each place, and the members of each entry of each list,
 * such as `base64` of `$[].base64`, by the input's member for the list.
 */
export type Consts = {
  names: Map<RequestPlace, [string, string][]>;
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
 * The request of a REST call: the places of each member of the input, the
 * values that it sends without the input, how it sends `$`, the whole body,
 * the members that are sent as JSON text, and the input's type. A call can
 * send one name in two places, such as `zone_id` in the path and in the
 * body, when both places send the same field. The input then has one member, which goes to both places. Throws
 * when a call sends the same name in two places for different values.
 *
 * The input's member for `$` is `body`, which is required. A binary `$` is
 * sent as raw bytes, and any other as the JSON body. A binary part takes a
 * `Blob` too, such as a `File` with its name and type.
 *
 * A member that is a `json` value is sent as its JSON text outside the body,
 * in `encoded`, because the transport sends a string in a part, a query, a
 * header or a path as it is, and a string value must go as `"hello"`. The
 * body is JSON, which encodes the value already.
 *
 * A query list with `commaSeparated` is in `commaSeparated`, which the
 * transport sends as one comma-separated value rather than a parameter for
 * each entry.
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
  const whole = !sendsWhole
    ? undefined
    : call.sends.some((send) => isBinaryBody(blueprint, send))
      ? ("raw" as const)
      : ("json" as const);
  if (whole) {
    places.delete("body");
    // The whole body is always sent, also when each of its entries' members
    // is optional.
    const body = root.members.get("body");
    if (body && body.kind !== "leaf") body.optional = false;
  }
  return {
    places,
    consts: constsOf(call),
    whole,
    encoded,
    commaSeparated,
    type: render(root, mode),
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
  return render(root, mode);
}

/**
 * The top-level members of an AWS SDK call's input that map a field with
 * `requiredWhen` and that the call's request can leave out. The SDK's types
 * can't say that a member is required only under a condition, so they may
 * require it of every request. The SDK's input types let a required member
 * be `undefined`, and the SDK sends a request without the members that are
 * `undefined`, so the client can set these members to `undefined` before the
 * caller's input and keep the rest of the input checked against the SDK's
 * type.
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
 * The type of a call's response, from its `returns`. A member that maps a
 * field is optional when the read can leave it out, as `readMayOmit` says. A
 * member that maps no field is optional when it has `omittedWhen`.
 *
 * With `keep`, the type has only those top-level members of the response, or
 * is the type of the member itself when `keep` names one. A member that the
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
      : "omittedWhen" in ret && ret.omittedWhen !== undefined;
    const outer =
      "field" in ret ? responseOptional(blueprint, ret.path, ret.field) : [];
    insert(root, ret.path, nodeOf(ret, call.returns, type, optional), outer);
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

// The type of a header's value as `answerMethod` reads it.
const headerType = (type: string) =>
  type === "boolean" ? "boolean" : type === "number" ? "number" : "string";

/**
 * The output of a REST call whose response is `$`, the whole answer as
 * bytes: its type, `{ body: Uint8Array; ...headers }`, and the type that
 * each header in its response is read as, by the header's name. A header is
 * optional when the read can leave its field out, or, for a header that maps
 * no field, when it has `omittedWhen`. Undefined for a call whose response
 * isn't `$`.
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
      : "omittedWhen" in ret && ret.omittedWhen !== undefined;
    headers[ret.path] = headerType(type);
    members.push(`${key(ret.path)}${optional ? "?" : ""}: ${type};`);
  }
  return { type: `{ ${members.join(" ")} }`, headers };
}
