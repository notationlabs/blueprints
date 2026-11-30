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

type Ref = { target: string };
type Shape = {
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
  const services = Object.values(shapes).filter((s) => s.type === "service");
  if (services.length !== 1) {
    throw new Error(`${url} has ${services.length} service shapes, not 1`);
  }

  const resourcesOf = (shape: Shape) =>
    (shape.resources ?? []).map(({ target }) => {
      const resource = shapes[target];
      if (!resource) throw new Error(`${url} has no shape ${target}`);
      return resource;
    });
  const bound = reachable(services[0]!, resourcesOf).flatMap((shape) => [
    ...(shape.operations ?? []),
    ...(shape.collectionOperations ?? []),
    ...LIFECYCLE.flatMap((name) => shape[name] ?? []),
  ]);

  return [...new Set(bound.map(({ target }) => target.split("#")[1]!))];
}
