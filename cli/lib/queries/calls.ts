import type {
  Blueprint,
  Call,
  Mapping,
  Step,
  Unmapped,
} from "../../../schema/index.d.ts";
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
 * Returns the candidate call names for an operation step (for example, a
 * single-resource delete call and a batch delete call).
 */
export const callsOfStep = (step: Step): string[] => step.oneOfCalls;

/** Returns true if `path` refers to the whole body (`$`) or a path inside it (such as `$[].key`). */
export const isWholeBody = (path: string) => /^\$(\[|$)/.test(path);

/**
 * Extracts dynamic map-key field names from a path, such as `["key_name"]`
 * from `result.values.{key_name}.value`.
 */
export const mapKeys = (path: string) =>
  [...path.matchAll(/\{([^}]*)\}/g)].map((m) => m[1]!);

/** Returns true if an entry defines a fixed `const` value rather than a caller input. */
export const isConst = (
  name: Mapping | Unmapped,
): name is Unmapped & { const: string | number | boolean } =>
  "const" in name && name.const !== undefined;

/**
 * Returns the batch array path prefix (such as `$[]`) when a call's `sends`
 * maps fields into a list of resources, or `undefined` if the call is not a
 * batch request.
 */
export function batchList(call: Call) {
  const send = call.sends.find((s) => "field" in s && s.path.includes("[]"));
  return send && send.path.slice(0, send.path.indexOf("[]") + 2);
}

/**
 * Validates nested member paths in a call's `sends` or `returns` and returns a
 * description for each violation.
 *
 * Nested members are allowed under unmapped `object` and `list<object>`
 * containers (stepping into each list with `[]`), and a scalar list such as
 * `list<string>` allows only the element path `<container>[]`. In `sends`,
 * unmapped members must have their parent container declared so its `required`
 * flag is explicit, except under the whole-body path `$`.
 *
 * In `sends`, a mapped entry may also appear inside another mapped entry when
 * it maps the corresponding nested field in the same request part (for example,
 * `policies[].id` inside `policies`), which opts that nested output field into
 * the request type.
 *
 * In `returns`, a name that maps a field may be inside an unmapped `object`
 * only when the object has `omittedFromResponseWhen`. Such an object is an
 * envelope that the answer can leave out, and `omittedFromResponseWhen` makes
 * it optional.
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
      if (
        side === "returns" &&
        "field" in name &&
        outer.type === "object" &&
        outer.omittedFromResponseWhen === undefined
      ) {
        problems.push(
          `${at}, which maps a field, inside ${outer.path}, an unmapped object without omittedFromResponseWhen. An unmapped object holds names that map fields only when the answer can leave it out, which its omittedFromResponseWhen says.`,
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
 * Returns true if `name` is in the same request part as `outer` and maps the
 * nested field at the matching relative path (for example, `policies[].id`
 * inside `policies`).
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

// Returns true if a `const` value matches the entry's declared type and enum
// values.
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
 * Validates a call's payload structure, headers, batch lists, `const` values,
 * and dynamic map segments, returning a description for each violation.
 *
 * Enforced rules:
 * - `$` (whole body) must appear alone or followed by `[`. Requests using `$`
 *   cannot also declare body properties, multipart parts, or another parameter
 *   named `body`. In responses, `$` must be `binary` and may appear only
 *   alongside response headers. A conditional binary response can also
 *   describe the JSON result returned for other requests.
 * - Response headers must be scalar types and are only supported alongside a
 *   binary `$` response.
 * - Multipart requests (`in: "part"`) cannot also declare JSON body entries.
 * - Lists and maps of `json` are only allowed in the body or multipart parts.
 * - `commaSeparated` is only valid on list parameters in a request query.
 * - All `sends` mappings using `[]` must belong to the same batch list, and
 *   each identity key field must be sent either inside that list or outside it,
 *   not both.
 * - `const` values are only valid in `sends` at the top level or directly on
 *   list elements, and must match the entry's declared type and enum values.
 * - Dynamic `{field}` map segments are only valid in REST responses and must
 *   reference a string or enum field sent by the call.
 * - `$`, `{field}`, and `in` are only valid on REST calls because AWS SDK calls
 *   accept an input object directly.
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

  const optional = (send: Mapping | Unmapped) => {
    if (send.in === "path" || isConst(send)) return false;
    if (!("field" in send)) return !send.required;
    const field = fields.get(send.field);
    return field && !field.requiredBy?.some((r) => r.call === call.name);
  };
  const used = new Set<string>();
  function checkInputs(rule: string, paths: string[]) {
    for (const path of paths) {
      if (used.has(path)) {
        problems.push(
          `${rule} repeats ${path}. An input can belong to only one alternative.`,
        );
        continue;
      }
      used.add(path);
      const sends = call.sends.filter((s) => s.path === path);
      if (
        !/^[^.$[\]{}]+$/.test(path) ||
        !sends.length ||
        !sends.every(optional)
      ) {
        problems.push(
          `${rule} names ${path}, which must be an optional top-level input in sends.`,
        );
      }
    }
  }
  if (call.requiresAtLeastOneOf) {
    if (call.requiresAtLeastOneOf.length < 2) {
      problems.push("requiresAtLeastOneOf needs at least two names.");
    }
    checkInputs("requiresAtLeastOneOf", call.requiresAtLeastOneOf);
  }
  for (const { oneOf } of call.inputChoices ?? []) {
    if (oneOf.length < 2 || oneOf.some((group) => group.length === 0)) {
      problems.push(
        "Each inputChoices entry needs at least two nonempty alternatives.",
      );
    }
    checkInputs("inputChoices", oneOf.flat());
  }

  // Request body, multipart parts, and query encoding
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
      /^(list|map)<.*json[\s>]*$/.test(type)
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

  // Raw binary responses and response headers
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
      if (
        "omittedFromResponseWhen" in answer &&
        answer.omittedFromResponseWhen &&
        /^result(?:$|\.|\[)/.test(ret.path)
      )
        continue;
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

  // Batch lists (multiple resources per request)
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
    for (const key of blueprint.identity.fields) {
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

  // Fixed const values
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

  // Dynamic response map keys ({field})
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
