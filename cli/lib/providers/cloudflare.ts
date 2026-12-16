import { z } from "zod";
import { listServiceIds, readService } from "../files/services.ts";
import { fetchJsonCached } from "../../utils/http.ts";
import { matchesRoute, operationsFrom, type Document } from "./openapi.ts";

export const cloudflareId = z
  .string()
  .regex(/^cloudflare\/[a-z0-9]+(?:-[a-z0-9]+)*$/);
const openapi =
  "https://raw.githubusercontent.com/cloudflare/api-schemas/main/openapi.json";

export function cloudflareScope(
  id: string,
  paths: Document["paths"],
  prefixes: string[],
) {
  const name = cloudflareId.parse(id).split("/")[1]!;
  const routes = Object.keys(paths);
  const candidates = new Set<string>();
  for (const route of routes) {
    const match = route.match(
      /^\/(?:accounts\/\{account_id\}|zones\/\{zone_id\}|user)\/([^/]+)/,
    );
    if (match && match[1]!.replaceAll("_", "-") === name)
      candidates.add(match[0]);
  }
  if (!prefixes.length) {
    const [root] = candidates;
    if (!root || candidates.size !== 1)
      throw new Error(
        "Specify OpenAPI path prefixes after " +
          id +
          ". Matches: " +
          ([...candidates].join(", ") || "none"),
      );
    prefixes = [Object.hasOwn(paths, root) ? root : root + "/"];
  }
  const model = { openapi, paths: prefixes };
  for (const [index, prefix] of prefixes.entries()) {
    if (!prefix.startsWith("/") || !operationsFrom(paths, [prefix]).length)
      throw new Error("Unknown OpenAPI prefix: " + prefix);
    if (prefixes.some((other, i) => i !== index && matchesRoute(prefix, other)))
      throw new Error("Overlapping prefixes: " + prefix);
  }
  const operations = operationsFrom(paths, prefixes);
  for (const other of listServiceIds().filter((s) =>
    s.startsWith("cloudflare/"),
  )) {
    const existing = readService(other)!.model;
    if (!("openapi" in existing)) continue;
    const conflict = operations.find((op) =>
      existing.paths.some((p) =>
        matchesRoute(op.slice(op.indexOf(" ") + 1), p),
      ),
    );
    if (conflict) throw new Error(conflict + " already belongs to " + other);
  }
  return { model, operations };
}

export async function cloudflareModel(id: string, prefixes: string[]) {
  const { paths } = await fetchJsonCached<Document>(openapi);
  return cloudflareScope(id, paths, prefixes);
}
