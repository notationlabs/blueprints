import { fetchJsonCached } from "../../utils/http.ts";
import { listOperations, type ApiModel } from "../providers/index.ts";

type Ref = { target: string; traits?: Record<string, unknown> };
type Shape = {
  type: string;
  input?: Ref;
  output?: Ref;
  errors?: Ref[];
  members?: Record<string, Ref>;
  identifiers?: Record<string, Ref>;
  operations?: Ref[];
  collectionOperations?: Ref[];
} & Partial<
  Record<"create" | "read" | "put" | "update" | "delete" | "list", Ref>
>;

const short = (id: string) => id.split("#").at(-1)!;

export function smithyInventory(
  shapes: Record<string, Shape>,
  operations: string[],
  selected?: string,
) {
  const owners = new Map<string, string[]>();
  const byName = new Map<string, Shape>();
  for (const [id, shape] of Object.entries(shapes)) {
    if (shape.type === "operation") byName.set(short(id), shape);
    if (shape.type !== "resource") continue;
    const label =
      short(id) + "(" + Object.keys(shape.identifiers ?? {}).join(", ") + ")";
    for (const ref of [
      ...(shape.operations ?? []),
      ...(shape.collectionOperations ?? []),
      shape.create,
      shape.put,
      shape.read,
      shape.update,
      shape.delete,
      shape.list,
    ]) {
      if (!ref) continue;
      const name = short(ref.target);
      owners.set(name, [...(owners.get(name) ?? []), label]);
    }
  }
  function members(ref?: Ref) {
    if (!ref) return {};
    return Object.fromEntries(
      Object.entries(shapes[ref.target]?.members ?? {}).map(([name, value]) => [
        name,
        short(value.target),
      ]),
    );
  }
  const groups = new Map<string, string[]>();
  for (const operation of operations) {
    const shape = byName.get(operation);
    if (!shape) throw new Error("Missing operation shape for " + operation);
    const input = members(shape.input);
    const parameters = shape.input
      ? (shapes[shape.input.target]?.members ?? {})
      : {};
    const marked = (trait: string) =>
      Object.keys(parameters)
        .filter(
          (key) =>
            parameters[key]?.traits?.["smithy.api#" + trait] !== undefined,
        )
        .sort();
    if (operation === selected)
      return {
        operation,
        resources: owners.get(operation) ?? [],
        input,
        required: marked("required"),
        output: members(shape.output),
        errors: shape.errors?.map((e) => short(e.target)) ?? [],
      };
    const labels = marked("httpLabel");
    const candidates = Object.keys(input)
      .filter(
        (name) =>
          /(Id|ID|Arn|ARN|Name|Identifier|Key)$/.test(name) ||
          /(Name|Identifier|Key)$/.test(input[name]!),
      )
      .sort();
    const required = marked("required").filter((key) =>
      candidates.includes(key),
    );
    const ids = labels.length
      ? labels
      : required.length
        ? required
        : candidates;
    const label =
      owners.get(operation)?.join(", ") ??
      (ids.length ? "Input: " + ids.join(", ") : "Other operations");
    groups.set(label, [...(groups.get(label) ?? []), operation]);
  }
  return Object.fromEntries(groups);
}

export async function discover(model: ApiModel, selected?: string) {
  const names = (await listOperations(model)).sort();
  if (selected !== undefined && !names.includes(selected))
    throw new Error("Unknown operation: " + selected);
  if ("smithy" in model) {
    const { shapes } = await fetchJsonCached<{ shapes: Record<string, Shape> }>(
      model.smithy,
    );
    return smithyInventory(shapes, names, selected);
  }
  if (!selected)
    return Object.groupBy(names, (op) =>
      model.paths.find((prefix) =>
        op.slice(op.indexOf(" ") + 1).startsWith(prefix),
      )!,
    );
  const [method, route] = selected.split(" ");
  const { paths } = await fetchJsonCached<{
    paths: Record<string, Record<string, unknown>>;
  }>(model.openapi);
  return {
    operation: selected,
    parameters: paths[route!]!.parameters,
    definition: paths[route!]![method!.toLowerCase()],
  };
}
