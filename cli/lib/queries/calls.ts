import type {
  Blueprint,
  Call,
  Mapping,
  Step,
  Unmapped,
} from "../../../schema/index.d.ts";
import { asArray } from "../../utils/array.ts";
import { nestedFields } from "./fields.ts";
import {
  isInside,
  memberContainer,
  objectDepth,
  scalarEntry,
} from "./paths.ts";

/** A REST call's name is its method and path, such as `GET /accounts/{account_id}`. */
export function isRestCall(call: Call) {
  return /^[A-Z]+ \//.test(call.name);
}

// An OpenAPI path parameter's name has no meaning, and two documents can give
// the same parameter different names.
export const operationKey = (operation: string) =>
  operation.replace(/\{[^}]*\}/g, "{}");

/**
 * The calls that a step of an operation names, of which the caller makes one,
 * such as a call that deletes one resource and a call that deletes many.
 */
export const callsOfStep = (step: Step) => asArray(step.call);

/** Whether a path is the whole body, `$`, or a path inside it, such as `$[].key`. */
export const isWholeBody = (path: string) => /^\$(\[|$)/.test(path);

/**
 * The fields that key the maps on a path, such as `key_name` for
 * `result.values.{key_name}.value`.
 */
export const mapKeys = (path: string) =>
  [...path.matchAll(/\{([^}]*)\}/g)].map((m) => m[1]!);

/** Whether a name of a call's `sends` is a `const`, which the input doesn't take. */
export const isConst = (
  name: Mapping | Unmapped,
): name is Unmapped & { const: string | number | boolean } =>
  "const" in name && name.const !== undefined;

/**
 * The list of a call's request that carries one resource in each entry, such
 * as `$[]`, from the first of its names that maps a field with `[]`, or
 * undefined when no name does.
 */
export function batchList(call: Call) {
  const send = call.sends.find((s) => "field" in s && s.path.includes("[]"));
  return send && send.path.slice(0, send.path.indexOf("[]") + 2);
}

/**
 * What is wrong with the members of unmapped names in a call's `sends` or
 * `returns`, one sentence for each problem, starting with the side and path.
 * A name inside an unmapped name is a member of its value, so the value is an
 * object or a list of objects, and the path steps into each list with `[]`.
 * A list of a scalar, such as `list<string>`, has one member instead, the
 * path with `[]`, which gives each entry. A member may map a field. Only an
 * unmapped name has members. An unmapped member in a request needs its
 * container listed, because the container's own name says whether the
 * request can leave it out, except for a member of `$`, the whole body,
 * which a request always sends.
 *
 * In a request, a name inside a name that maps a field may map the field at
 * the same place inside that field, in the same part of the request, such as
 * `policies[].id` for the field `policies[].id` inside `policies`. The request
 * then offers that member, which it leaves out of the field's value when only
 * the provider sets it.
 */
export function memberProblems(
  side: "sends" | "returns",
  names: (Mapping | Unmapped)[],
): string[] {
  return names.flatMap((name) => {
    const problems: string[] = [];
    const at = `${side} ${name.path}`;
    const outer = names
      .filter((o) => o !== name && isInside(name.path, o.path))
      .sort((a, b) => b.path.length - a.path.length)[0];
    if (outer && "field" in outer) {
      if (side === "sends" && isFieldMember(name, outer)) return problems;
      problems.push(
        `${at} inside ${outer.path}, which maps a field. Only an unmapped object or list<object> has members.`,
      );
    } else if (outer && scalarEntry(outer.type)) {
      const entries = names.filter((o) => isInside(o.path, outer.path));
      if (name.path !== `${outer.path}[]` || entries.length > 1) {
        problems.push(
          `${at} inside ${outer.path}, a ${outer.type}. Its only member is ${outer.path}[].`,
        );
      }
    } else if (outer) {
      const depth = objectDepth(outer.type);
      const prefix = `${outer.path}${"[]".repeat(depth ?? 0)}.`;
      if (depth === undefined) {
        problems.push(
          `${at} inside ${outer.path}, whose type ${outer.type} has no members. Give ${outer.path} the type object or list<object>.`,
        );
      } else if (!name.path.startsWith(prefix)) {
        problems.push(
          `${at} inside ${outer.path}, a ${outer.type}. Its members' paths start with ${prefix}`,
        );
      }
    }
    const container = memberContainer(name.path);
    if (
      side === "sends" &&
      !("field" in name) &&
      container &&
      container.path !== "$" &&
      !names.some((o) => o.path === container.path)
    ) {
      problems.push(
        `${at}, a member of ${container.path}, which sends doesn't list. List ${container.path} with the type ${container.type}.`,
      );
    }
    return problems;
  });
}

/**
 * Whether a name of a call's `sends` maps the field at the same place inside
 * the field of `outer`, a name that it is inside, and is sent in the same
 * part of the request: `policies[].id` for the field `policies[].id` inside
 * `policies`, which maps `policies`.
 */
export function isFieldMember(name: Mapping | Unmapped, outer: Mapping) {
  if (!("field" in name) || name.in !== outer.in) return false;
  const rest = name.path.slice(outer.path.length).replace(/\[\d+\]/g, "[]");
  return name.field === `${outer.field}${rest}`;
}

const SCALARS = new Set([
  "string",
  "integer",
  "long",
  "number",
  "boolean",
  "enum",
]);

// Whether a value fits the type and values of an unmapped name.
function fits(value: string | number | boolean, name: Unmapped) {
  switch (name.type) {
    case "string":
      return typeof value === "string";
    case "enum":
      return typeof value === "string" && !!name.values?.includes(value);
    case "boolean":
      return typeof value === "boolean";
    case "integer":
    case "long":
      return Number.isInteger(value);
    case "number":
      return typeof value === "number";
    default:
      return false;
  }
}

/**
 * What is wrong with a call's use of the whole body, `$`, of headers in its
 * response, of a multipart body, of a list that carries one resource in each
 * entry, of `const` and of map segments such as `{key_name}`, one sentence
 * for each problem, starting with the side and path when the problem has
 * one.
 *
 * - `$` is only on its own or followed by `[`. A request with `$` has no
 *   other body names and no parts, and none of its other names is `body`,
 *   which is the input's member for `$`. Only a binary `$` is in a response,
 *   which is the answer as bytes, beside nothing but headers.
 * - A header in a response maps a scalar, and is read beside a binary `$`.
 * - A request with parts has no body names.
 * - A list or map of `json` is only in the body or a part. The query sends
 *   each entry of a list as its text, and a `json` value is sent as its JSON
 *   text only on its own.
 * - `commaSeparated` is only on a list that a request sends in the query.
 * - The names that map a field with `[]` share one list, and each field of
 *   the resource's key is sent either outside the list, once for every
 *   entry, or in each entry, never both.
 * - A `const` is only in a request, as a name of the request or a member of
 *   the entries of a list that it sends, and fits its `type` and `values`.
 * - A segment `{field}` is only in a REST call's response, and names a
 *   string field that the call sends.
 * - `$`, `{field}` and `in` are only in a REST call, since an AWS SDK call
 *   takes one input object.
 */
export function callProblems(blueprint: Blueprint, call: Call): string[] {
  const problems: string[] = [];
  const both = [
    ...call.sends.map((name) => ({ side: "sends", name })),
    ...call.returns.map((name) => ({ side: "returns", name })),
  ];
  for (const { side, name } of both) {
    if (name.path.includes("$") && !/^\$(\[[^$]*)?$/.test(name.path)) {
      problems.push(
        `${side} ${name.path}, whose $ isn't on its own or followed by [. $ is the whole body.`,
      );
    }
  }

  if (!isRestCall(call)) {
    for (const { side, name } of both) {
      if (isWholeBody(name.path) || mapKeys(name.path).length > 0) {
        problems.push(
          `${side} ${name.path}, which only a REST call has. An AWS SDK call takes one input object.`,
        );
      }
      if (name.in !== undefined) {
        problems.push(
          `${side} ${name.path} in the ${name.in}, which only a REST call has. An AWS SDK call takes one input object.`,
        );
      }
    }
  }

  const fields = new Map(
    nestedFields(blueprint.fields).map(({ path, field }) => [path, field]),
  );
  const typeOf = (name: Mapping | Unmapped) =>
    "field" in name ? fields.get(name.field)?.type : name.type;

  // The request's body.
  const whole = call.sends.filter((s) => isWholeBody(s.path));
  const body = call.sends.filter(
    (s) => s.in === undefined && !s.path.startsWith("$"),
  );
  const parts = call.sends.filter((s) => s.in === "part");
  if (whole.length > 0) {
    for (const send of [...body, ...parts]) {
      problems.push(
        `sends ${send.path}${send.in ? " in the part" : " in the body"} beside $, the whole body. A request with $ has no other body names or parts.`,
      );
    }
    for (const send of call.sends) {
      if (send.in !== undefined && send.path === "body") {
        problems.push(
          `sends body in the ${send.in}, the name of the input's member for $, the whole body.`,
        );
      }
    }
  } else if (parts.length > 0) {
    for (const send of body) {
      problems.push(
        `sends ${send.path} in the body beside parts. A multipart body has no body names.`,
      );
    }
  }

  for (const send of call.sends) {
    const type = typeOf(send) ?? "";
    if (
      send.in !== undefined &&
      send.in !== "part" &&
      /^(list|map)<.*json\s*>$/.test(type)
    ) {
      problems.push(
        `sends ${send.path} in the ${send.in}, a ${type}. A list or map of json is sent only in the body or a part.`,
      );
    }
    if (send.commaSeparated && (send.in !== "query" || !/^list</.test(type))) {
      problems.push(
        `sends ${send.path} with commaSeparated, which isn't a list in the query. Only a list in the query is sent as one comma-separated value.`,
      );
    }
  }
  for (const ret of call.returns.filter((r) => r.commaSeparated)) {
    problems.push(
      `returns ${ret.path} with commaSeparated, which only a name in the sends has.`,
    );
  }

  // The response.
  const answer = call.returns.find((r) => r.path === "$");
  for (const ret of call.returns) {
    if (
      isWholeBody(ret.path) &&
      (ret.path !== "$" || typeOf(ret) !== "binary")
    ) {
      problems.push(
        `returns ${ret.path}, which isn't a binary $. Only the whole answer as bytes is in a response's $.`,
      );
    }
  }
  if (answer && typeOf(answer) === "binary") {
    for (const ret of call.returns) {
      if (ret !== answer && ret.in === undefined) {
        problems.push(
          `returns ${ret.path} in the body beside $, the whole answer as bytes, which has no envelope.`,
        );
      }
    }
  }
  for (const ret of call.returns.filter((r) => r.in === "header")) {
    if (!SCALARS.has(typeOf(ret) ?? "")) {
      problems.push(
        `returns ${ret.path} in the header, a ${typeOf(ret)}. A header maps only a string, integer, long, number, boolean or enum.`,
      );
    }
    if (!answer) {
      problems.push(
        `returns ${ret.path} in the header without $. A header is read only beside the whole answer as bytes.`,
      );
    }
  }

  // A list with one resource in each entry.
  const list = batchList(call);
  if (list) {
    const mapped = call.sends.filter(
      (s): s is Mapping => "field" in s && s.path.includes("[]"),
    );
    for (const send of mapped) {
      if (!send.path.startsWith(list)) {
        problems.push(
          `sends ${send.path}, which maps a field with [] in another list than ${list}. A call's names that map a field with [] share one list.`,
        );
      }
    }
    for (const key of asArray(blueprint.identity.key)) {
      const maps = call.sends.filter(
        (s): s is Mapping => "field" in s && s.field === key,
      );
      const inside = maps.filter((s) => s.path.startsWith(list));
      if (inside.length > 0 && inside.length < maps.length) {
        problems.push(
          `sends the key field ${key} both in each entry of ${list} and outside it. A key field is sent once for every entry or in each entry.`,
        );
      }
    }
  }

  // Values that every request sends.
  for (const ret of call.returns) {
    if (isConst(ret)) {
      problems.push(
        `returns ${ret.path} with const, which only a name in sends has`,
      );
    }
  }
  for (const send of call.sends.filter(isConst)) {
    if (!/^(\$|[^.[$]+)(\[\]\.[^.[]+)?$/.test(send.path) || send.path === "$") {
      problems.push(
        `sends ${send.path} with const. A const is a name of the request or a member of the entries of a list, such as type or $[].base64.`,
      );
    }
    if (!fits(send.const, send)) {
      problems.push(
        `sends ${send.path} with const ${JSON.stringify(send.const)}, which isn't a value of its type ${send.type}${send.values ? ` and values ${send.values.join(", ")}` : ""}.`,
      );
    }
  }

  // Maps keyed by a field that the call sends.
  for (const { side, name } of both) {
    for (const key of mapKeys(name.path)) {
      if (side === "sends") {
        problems.push(
          `sends ${name.path}, whose {${key}} only a response has.`,
        );
        continue;
      }
      const field = fields.get(key);
      const sent = call.sends.some((s) => "field" in s && s.field === key);
      if (!field || !["string", "enum"].includes(field.type) || !sent) {
        problems.push(
          `returns ${name.path}, whose {${key}} isn't a string field that the call sends.`,
        );
      }
    }
  }
  return problems;
}
