import { z } from "zod";
import { reachable } from "../../utils/graph.ts";
import { fetchJsonCached } from "../../utils/http.ts";

export const Model = z.strictObject({
  /** The URL of a Smithy model in its JSON form. */
  smithy: z.url(),
});

const LIFECYCLE = [
  "create",
  "put",
  "read",
  "update",
  "delete",
  "list",
] as const;

type Ref = { target: string; traits?: Record<string, unknown> };
export type Shape = {
  input?: Ref;
  output?: Ref;
  errors?: Ref[];
  members?: Record<string, Ref>;
  identifiers?: Record<string, Ref>;
  type: string;
  operations?: Ref[];
  collectionOperations?: Ref[];
  resources?: Ref[];
} & { [lifecycle in (typeof LIFECYCLE)[number]]?: Ref };

// A service's operations are the ones bound to the service shape and to the
// resources under it. A model can also hold operation shapes that are bound to
// nothing, and those are not part of the service.
export async function operations({
  smithy: url,
}: z.infer<typeof Model>): Promise<string[]> {
  const { shapes } = await fetchJsonCached<{ shapes: Record<string, Shape> }>(
    url,
  );
  return [...bindings(shapes, url).keys()];
}

export function bindings(shapes: Record<string, Shape>, url = "model") {
  const services = Object.keys(shapes).filter(
    (id) => shapes[id]!.type === "service",
  );
  if (services.length !== 1)
    throw new Error(`${url} has ${services.length} service shapes, not 1`);
  const bound = new Map<string, { target: string; resources: Set<string> }>();
  const ids = reachable(services[0]!, (id) => {
    const shape = shapes[id];
    if (!shape) throw new Error(`${url} has no shape ${id}`);
    return (shape.resources ?? []).map((ref) => ref.target);
  });
  for (const id of ids) {
    const shape = shapes[id]!;
    const refs = [
      ...(shape.operations ?? []),
      ...(shape.collectionOperations ?? []),
      ...LIFECYCLE.flatMap((name) => shape[name] ?? []),
    ];
    for (const { target } of refs) {
      const name = target.split("#").at(-1)!;
      const entry = bound.get(name) ?? { target, resources: new Set<string>() };
      if (entry.target !== target)
        throw new Error("Ambiguous operation name: " + name);
      if (shape.type === "resource") entry.resources.add(id);
      bound.set(name, entry);
    }
  }
  return bound;
}
