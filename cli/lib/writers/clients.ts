import fs from "node:fs";
import path from "node:path";
import type { Blueprint, Call } from "../../../schema/index.d.ts";
import { formatAs } from "../../utils/prettier.ts";
import { type BlueprintFile, readBlueprints } from "../files/blueprints.ts";
import { serviceIdOf } from "../files/services.ts";
import { hasGeneratedFunction, operationKey } from "../queries/calls.ts";
import { callErrors } from "../queries/errors.ts";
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

const capitalise = (name: string) => name[0]!.toUpperCase() + name.slice(1);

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

function errorsSource(blueprint: Blueprint) {
  const groups = blueprint.calls.map((call) => {
    const entries = callErrors(blueprint, call).map((e) => JSON.stringify(e));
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

const PLACES = ["path", "query", "header", "body"] as const;

// The code of a REST call's function, with its input and output types.
function functionOf(blueprint: Blueprint, call: Call, values: ValueTypes) {
  const name = call.function!;
  const { places, type } = requestOf(blueprint, call, values);
  const parts = PLACES.flatMap((place) => {
    const names = [...places]
      .filter(([, inPlaces]) => inPlaces.includes(place))
      .map(([n]) => n);
    if (names.length === 0) return [];
    const members = names.map((n) => `${key(n)}: ${member("input", n)},`);
    return [`${place}: { ${members.join(" ")} },`];
  });
  return [
    `export type ${capitalise(name)}Input = ${type};`,
    "",
    `export type ${capitalise(name)}Output = ${responseOf(blueprint, call, values)};`,
    "",
    `/** \`${call.name}\` */`,
    `export function ${name}(input: ${capitalise(name)}Input, options?: CallOptions) {`,
    `  return call<${capitalise(name)}Output>(${JSON.stringify(call.name)}, { ${parts.join("\n")} }, options);`,
    "}",
  ].join("\n");
}

export type ClientName = {
  name: string;
  what: string;
  kind: "import" | "resource" | "generated";
};

/**
 * Each name that a blueprint's client declares, imports or re-exports, with
 * what it is. The resource's type has the provider's name for the resource,
 * and the generator makes up the other names that the client declares. The
 * client of a blueprint that lists a REST call has the call's function and its
 * input and output types, whether it owns the call or re-exports them from the
 * owner.
 */
export function clientNames(blueprint: Blueprint): ClientName[] {
  const named = (name: string, what: string, kind: ClientName["kind"]) => ({
    name,
    what,
    kind,
  });
  const functions = blueprint.calls.filter(hasGeneratedFunction);
  return [
    named("BlueprintError", "the import of BlueprintError", "import"),
    ...(functions.length > 0
      ? [
          named("call", "the import of the transport's call", "import"),
          named("CallOptions", "the import of CallOptions", "import"),
        ]
      : []),
    ...[...valueTypes(blueprint)].map(([fieldPath, { name }]) =>
      named(name, `the type of the values of ${fieldPath}`, "generated"),
    ),
    named(blueprint.name, "the resource's type", "resource"),
    named("errors", "the errors", "generated"),
    ...functions.flatMap((c) => {
      const fn = c.function!;
      return [
        named(fn, `the function of ${c.name}`, "generated"),
        named(`${capitalise(fn)}Input`, `the input of ${c.name}`, "generated"),
        named(
          `${capitalise(fn)}Output`,
          `the output of ${c.name}`,
          "generated",
        ),
      ];
    }),
  ];
}

/**
 * The types of a blueprint's client, without its functions' code. It throws
 * when a type can't be written.
 */
export function clientTypes(blueprint: Blueprint) {
  const values = valueTypes(blueprint);
  resourceType(blueprint, values);
  for (const call of blueprint.calls.filter(hasGeneratedFunction)) {
    try {
      requestOf(blueprint, call, values);
      responseOf(blueprint, call, values);
    } catch (error) {
      throw new Error(`call ${call.name}: ${(error as Error).message}`);
    }
  }
}

// Each REST call of a service has its function in one file. That is the file
// of the first blueprint, by path, that lists the call.
function functionOwners(files: BlueprintFile[]) {
  const owners = new Map<string, string>();
  for (const { filePath, blueprint } of files) {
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
    return `export { ${name}, type ${capitalise(name)}Input, type ${capitalise(name)}Output } from "${from}";`;
  });

  const sections = [
    `// Generated from ${path.basename(filePath)} by \`pok generate\`. Do not edit.`,
    imports.join("\n"),
    ...reexports,
    valuesSource(values),
    `/** The ${blueprint.title}, with the fields of all of its calls. */\nexport type ${blueprint.name} = ${resourceType(blueprint, values)};`,
    errorsSource(blueprint),
    ...own.map((c) => functionOf(blueprint, c, values)),
  ].filter((s) => s !== "");
  return formatAs(target, sections.join("\n\n"));
}

/**
 * The generated client of each blueprint, by its path, and the error of each
 * blueprint whose client can't be generated.
 */
export async function clients(files: BlueprintFile[] = readBlueprints()) {
  const ownerOf = functionOwners(files);
  const generated = new Map<string, string>();
  const failed = new Map<string, string>();
  for (const file of files) {
    try {
      generated.set(
        clientPath(file.filePath),
        await clientSource(file, ownerOf),
      );
    } catch (error) {
      failed.set(file.filePath, (error as Error).message);
    }
  }
  return { generated, failed };
}
