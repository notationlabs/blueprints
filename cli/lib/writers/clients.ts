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

// The expression of the body. A call without `needsBody` sends no body when
// the input has none of the body's members, and else sends the members that
// the input has. A call with `needsBody` always sends a body, which is `{}`
// when the input has none of its members.
function bodyOf(call: Call, names: string[], optional: Set<string>) {
  const object = `{ ${names.map((n) => `${key(n)}: ${member("input", n)},`).join(" ")} }`;
  if (call.needsBody || names.some((n) => !optional.has(n))) return object;
  if (names.length === 0) return undefined;
  const absent = names.map((n) => `${member("input", n)} === undefined`);
  return `${absent.join(" && ")} ? undefined : ${object}`;
}

// The code of a REST call's function, with its input and output types.
function functionOf(blueprint: Blueprint, call: Call, values: ValueTypes) {
  const name = call.function!;
  const { places, optional, type } = requestOf(blueprint, call, values);
  const parts = PLACES.flatMap((place) => {
    const names = [...places]
      .filter(([, inPlaces]) => inPlaces.includes(place))
      .map(([n]) => n);
    if (place === "body") {
      const body = bodyOf(call, names, optional);
      return body === undefined ? [] : [`body: ${body},`];
    }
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
  const names = [
    "BlueprintError",
    ...(own.length > 0 ? ["call", "CallOptions"] : []),
    ...[...values.values()].map((v) => v.name),
    blueprint.name,
    "errors",
    ...functions.flatMap((c) => [
      c.function!,
      `${capitalise(c.function!)}Input`,
      `${capitalise(c.function!)}Output`,
    ]),
  ];
  const clashes = [
    ...new Set(names.filter((name, i) => names.indexOf(name) !== i)),
  ];
  if (clashes.length > 0) {
    throw new Error(
      `the client would declare ${clashes.join(", ")} more than once`,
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

// The blueprint files whose clients a blueprint's client re-exports functions
// from.
function reexportedFrom(
  { filePath, blueprint }: BlueprintFile,
  ownerOf: ReturnType<typeof functionOwners>,
) {
  const owners = blueprint.calls
    .filter(hasGeneratedFunction)
    .map((c) => ownerOf(blueprint, c))
    .filter((owner) => owner !== filePath);
  return [...new Set(owners)];
}

/**
 * The generated client of each blueprint, by its path, and the error of each
 * blueprint whose client can't be generated. A client that re-exports a
 * function from a client that can't be generated can't be generated either.
 */
export async function clients(files: BlueprintFile[] = readBlueprints()) {
  const ownerOf = functionOwners(files);
  const sources = new Map<BlueprintFile, string>();
  const failed = new Map<string, string>();
  for (const file of files) {
    try {
      sources.set(file, await clientSource(file, ownerOf));
    } catch (error) {
      failed.set(file.filePath, (error as Error).message);
    }
  }
  // A failure can make a client fail that another client re-exports from, so
  // this repeats until no more clients fail.
  for (let more = true; more;) {
    more = false;
    for (const file of sources.keys()) {
      const broken = reexportedFrom(file, ownerOf).filter((o) => failed.has(o));
      if (broken.length === 0) continue;
      failed.set(
        file.filePath,
        `it re-exports functions from the clients of ${broken.join(", ")}, which can't be generated`,
      );
      sources.delete(file);
      more = true;
    }
  }
  const generated = new Map(
    [...sources].map(([file, source]) => [clientPath(file.filePath), source]),
  );
  return { generated, failed };
}
