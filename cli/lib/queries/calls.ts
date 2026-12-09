import type { Call, Mapping, Unmapped } from "../../../schema/index.d.ts";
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

// A generated function takes the request in parts, and a multipart body is not
// one of them. Such a call's function is written by hand.
export function hasGeneratedFunction(call: Call) {
  return isRestCall(call) && !call.sends.some((s) => s.in === "part");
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
 * request can leave it out. In a request, `[]` gives a member of each entry
 * of an unmapped list, and a name that maps a field gives its position in a
 * list instead, such as `[0]`.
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
      !names.some((o) => o.path === container.path)
    ) {
      problems.push(
        `${at}, a member of ${container.path}, which sends doesn't list. List ${container.path} with the type ${container.type}.`,
      );
    }
    if (side === "sends" && "field" in name && name.path.includes("[]")) {
      problems.push(
        `${at}, which maps a field with []. A request gives the field's position in a list, such as [0].`,
      );
    }
    return problems;
  });
}
