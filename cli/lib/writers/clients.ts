import fs from "node:fs";
import path from "node:path";
import type { Blueprint, Call } from "../../../schema/index.d.ts";
import { formatAs } from "../../utils/prettier.ts";
import { type BlueprintFile, readBlueprints } from "../files/blueprints.ts";
import { serviceIdOf } from "../files/services.ts";
import { hasGeneratedFunction, operationKey } from "../queries/calls.ts";
import {
  key,
  member,
  requestOf,
  resourceType,
  responseOf,
  type ValueTypes,
  valueTypes,
} from "./client-types.ts";

/** The path of the client that is generated beside a blueprint file. */
export const clientPath = (blueprintPath: string) =>
  blueprintPath.replace(/\.json$/, ".ts");

const pascal = (name: string) => name[0]!.toUpperCase() + name.slice(1);

// The relative import of `target` from the file at `from`.
function importPath(from: string, target: string) {
  const relative = path
    .relative(path.dirname(from), target)
    .split(path.sep)
    .join("/");
  return relative.startsWith(".") ? relative : `./${relative}`;
}

// Errors are keyed by the call's function name, when it has one, and else by
// the call's name.
const errorsKey = (call: Call) => call.function ?? call.name;

// When two entries match an error equally well, `match` takes the earlier one.
// An entry that names the call comes before an entry for every call, so the
// more specific entry wins.
function errorsSource(blueprint: Blueprint) {
  const groups = blueprint.calls.map((call) => {
    const named = blueprint.errors.filter((e) => e.calls?.includes(call.name));
    const general = blueprint.errors.filter((e) => !e.calls);
    const entries = [...named, ...general].map((e) => {
      const entry = {
        kind: e.kind,
        code: e.code,
        status: e.status,
        message: e.message,
      };
      return JSON.stringify(entry);
    });
    return `${key(errorsKey(call))}: [${entries.join(", ")}],`;
  });
  return [
    "/** The errors that the blueprint lists for each call. Look one up with `match`. */",
    `export const errors = { ${groups.join("\n")} } as const satisfies Record<string, readonly BlueprintError[]>;`,
  ].join("\n");
}

function valuesSource(values: ValueTypes) {
  return [...values]
    .map(
      ([fieldPath, { name, source }]) =>
        `/** The values of \`${fieldPath}\`. */\nexport type ${name} = ${source};`,
    )
    .join("\n\n");
}

/** The input type of a REST call's function and the code that sends it. */
export function functionOf(
  blueprint: Blueprint,
  call: Call,
  values: ValueTypes,
) {
  const name = call.function!;
  const { places, type } = requestOf(blueprint, call, values);
  const parts = ["path", "query", "header", "body"].flatMap((place) => {
    const names = [...places].filter(([, p]) => p === place).map(([n]) => n);
    if (names.length === 0) return [];
    const members = names.map((n) => `${key(n)}: ${member("input", n)},`);
    return [`${place}: { ${members.join(" ")} },`];
  });
  return {
    inputType: type,
    source: [
      `export type ${pascal(name)}Input = ${type};`,
      "",
      `export type ${pascal(name)}Output = ${responseOf(blueprint, call, values)};`,
      "",
      `/** \`${call.name}\` */`,
      `export function ${name}(input: ${pascal(name)}Input, options?: CallOptions) {`,
      `  return call<${pascal(name)}Output>(${JSON.stringify(call.name)}, { ${parts.join("\n")} }, options);`,
      "}",
    ].join("\n"),
  };
}

// Each REST call of a service has its function in one file. That is the file
// of the first blueprint, by id, that lists the call.
function functionOwners(files: BlueprintFile[]) {
  const owners = new Map<string, string>();
  const sorted = [...files].sort((a, b) =>
    a.blueprint.id.localeCompare(b.blueprint.id),
  );
  for (const { filePath, blueprint } of sorted) {
    for (const call of blueprint.calls.filter(hasGeneratedFunction)) {
      const owner = `${serviceIdOf(blueprint.id)} ${operationKey(call.name)}`;
      if (!owners.has(owner)) owners.set(owner, filePath);
    }
  }
  return (blueprint: Blueprint, call: Call) =>
    owners.get(`${serviceIdOf(blueprint.id)} ${operationKey(call.name)}`)!;
}

function clientSource(
  { filePath, blueprint }: BlueprintFile,
  ownerOf: ReturnType<typeof functionOwners>,
) {
  const target = clientPath(filePath);
  const values = valueTypes(blueprint);
  const functions = blueprint.calls.filter(hasGeneratedFunction);
  const own = functions.filter((c) => ownerOf(blueprint, c) === filePath);
  const shared = functions.filter((c) => ownerOf(blueprint, c) !== filePath);

  const imports = [
    `import type { BlueprintError } from "${importPath(target, "blueprints/errors.ts")}";`,
  ];
  if (own.length > 0) {
    const transport = path.join(
      "blueprints",
      blueprint.id.split("/")[0]!,
      "transport.ts",
    );
    if (!fs.existsSync(transport)) {
      throw new Error(
        `${blueprint.id} has REST calls, and ${transport} doesn't exist`,
      );
    }
    imports.push(
      `import { call, type CallOptions } from "${importPath(target, transport)}";`,
    );
  }
  const reexports = shared.map((c) => {
    const name = c.function!;
    const from = importPath(target, clientPath(ownerOf(blueprint, c)));
    return `export { ${name}, type ${pascal(name)}Input, type ${pascal(name)}Output } from "${from}";`;
  });

  const sections = [
    `// Generated from ${path.basename(filePath)} by \`pok generate\`. Do not edit.`,
    imports.join("\n"),
    ...reexports,
    valuesSource(values),
    `/** The ${blueprint.title}, with the fields of all of its calls. */\nexport type ${blueprint.name} = ${resourceType(blueprint, values)};`,
    errorsSource(blueprint),
    ...own.map((c) => functionOf(blueprint, c, values).source),
  ].filter((s) => s !== "");
  return formatAs(target, sections.join("\n\n"));
}

/** The generated client of each blueprint, by its path. */
export async function clients(): Promise<Map<string, string>> {
  const files = readBlueprints();
  const ownerOf = functionOwners(files);
  const result = new Map<string, string>();
  for (const file of files) {
    try {
      result.set(clientPath(file.filePath), await clientSource(file, ownerOf));
    } catch (error) {
      throw new Error(`${file.filePath}: ${(error as Error).message}`);
    }
  }
  return result;
}
