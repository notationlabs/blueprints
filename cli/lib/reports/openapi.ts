import type { Blueprint } from "../../../schema/index.d.ts";
import { sourceIndex } from "../queries/citations.ts";
import type { Document } from "../providers/openapi.ts";
import { operationKey } from "../queries/calls.ts";

// Decode the URI fragment before splitting the JSON pointer and unescaping its keys.
function pointer(source: unknown, url: string) {
  if (typeof source !== "string" || !source.startsWith(url + "#")) return;
  try {
    const decoded = decodeURIComponent(source.slice(url.length + 1));
    if (!decoded) return [];
    if (decoded.startsWith("/") && !/~(?![01])/.test(decoded))
      return decoded
        .slice(1)
        .split("/")
        .map((key) => key.replaceAll("~1", "/").replaceAll("~0", "~"));
  } catch (error) {
    if (!(error instanceof URIError)) throw error;
  }
  return null;
}

function resolves(doc: unknown, keys: string[]) {
  for (const key of keys) {
    if (!doc || typeof doc !== "object" || !Object.hasOwn(doc, key))
      return false;
    doc = (doc as Record<string, unknown>)[key];
  }
  return true;
}

export function openApiProblems(
  blueprints: Blueprint[],
  url: string,
  doc: Document,
) {
  const paths = new Map(
    Object.keys(doc.paths).map((route) => [operationKey(route), route]),
  );
  const problems: string[] = [];
  for (const bp of blueprints) {
    const sources = sourceIndex(bp);
    bp.sources?.forEach((value, index) => {
      const parts = pointer(value.url, url);
      if (parts === null || (parts && !resolves(doc, parts)))
        problems.push(
          `${bp.id} sources[${index}].url: invalid OpenAPI pointer ${value.url}`,
        );
    });
    for (const call of bp.calls) {
      if (call.missingFromApiModel) continue;
      const [verb, route] = call.name.split(" ");
      if (!route || !verb) continue;
      const actual = Object.hasOwn(doc.paths, route)
        ? route
        : paths.get(operationKey(route));
      const method = verb.toLowerCase();
      const entry = actual && doc.paths[actual]?.[method];
      if (!entry || typeof entry !== "object") continue;
      const at = bp.id + " " + call.name;
      for (const claim of Object.values(call.claims ?? {})) {
        for (const id of claim.provider ?? []) {
          const ref = pointer(sources.get(id)?.url, url);
          if (ref?.[0] === "paths" && (ref[1] !== actual || ref[2] !== method))
            problems.push(at + ": proof points to another OpenAPI operation");
        }
      }
      const groups = "x-api-token-group" in entry && entry["x-api-token-group"];
      if (Array.isArray(groups)) {
        for (const group of groups) {
          if (typeof group === "string" && !call.permission?.includes(group))
            problems.push(at + ": missing permission " + group);
        }
      }
    }
  }
  return problems;
}
