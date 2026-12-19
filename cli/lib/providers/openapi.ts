import { z } from "zod";
import { fetchJsonCached } from "../../utils/http.ts";

export const Model = z.strictObject({
  /** The URL of an OpenAPI document. */
  openapi: z.url(),
  /** Each path includes its descendants. A trailing slash excludes the parent route, and a trailing `$` the descendants. */
  paths: z.array(z.string()).min(1),
});

const METHODS = [
  "get",
  "put",
  "post",
  "delete",
  "options",
  "head",
  "patch",
  "trace",
];

export type Document = { paths: Record<string, Record<string, unknown>> };

/** Each operation is named by its method and path, such as `GET /accounts/{account_id}/r2/buckets`. */
export async function operations({
  openapi: url,
  paths: prefixes,
}: z.infer<typeof Model>): Promise<string[]> {
  const { paths } = await fetchJsonCached<Document>(url);
  return operationsFrom(paths, prefixes);
}

export function matchesRoute(route: string, prefix: string) {
  if (prefix.endsWith("$")) return route === prefix.slice(0, -1);
  return (
    route === prefix ||
    route.startsWith(prefix.endsWith("/") ? prefix : prefix + "/")
  );
}

export function operationsFrom(paths: Document["paths"], prefixes: string[]) {
  return Object.entries(paths)
    .filter(([route]) => prefixes.some((prefix) => matchesRoute(route, prefix)))
    .flatMap(([route, item]) =>
      METHODS.filter((method) => method in item).map(
        (method) => `${method.toUpperCase()} ${route}`,
      ),
    );
}
