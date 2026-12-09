import fs from "node:fs";
import path from "node:path";
import type { Blueprint, Call } from "../../../schema/index.d.ts";
import type { ErrorEntry } from "../../../core/match.ts";
import { formatAs } from "../../utils/prettier.ts";
import { type BlueprintFile, readBlueprints } from "../files/blueprints.ts";
import { type AwsSdk, awsSdk } from "../files/packages.ts";
import { serviceIdOf } from "../files/services.ts";
import { isRestCall, operationKey } from "../queries/calls.ts";
import { callErrors } from "../queries/errors.ts";
import {
  answerOf,
  conditionalMembers,
  type Consts,
  key,
  member,
  type RequestPlace,
  requestOf,
  resourceType,
  responseOf,
  sdkRequestOf,
  type ValueTypes,
  valueTypes,
} from "./client-types.ts";

/** The path of the module that is generated beside a blueprint file. */
export const blueprintModulePath = (blueprintPath: string) =>
  blueprintPath.replace(/\.json$/, ".ts");

/**
 * The path of a service's client module. A Cloudflare service's is a module
 * of the provider's package, such as `blueprints/cloudflare/r2.ts`. Each AWS
 * service is a package, and its client is the package's root module, such as
 * `blueprints/aws/cloudwatch-logs/index.ts`.
 */
export const serviceModulePath = (serviceId: string) =>
  providerOf(serviceId) === "aws"
    ? path.join("blueprints", serviceId, "index.ts")
    : path.join("blueprints", `${serviceId}.ts`);

// The module of the parts of the AWS clients that are the same in every
// service, which each AWS service's package has a copy of.
const AWS_CLIENT = "blueprints/aws/client.ts";

// The error classes of AWS_CLIENT, which each AWS service's package exports.
const awsErrors = () =>
  [
    ...fs
      .readFileSync(AWS_CLIENT, "utf8")
      .matchAll(/^export class (\w+Error) /gm),
  ].map((m) => m[1]!);

// The path of the copy of AWS_CLIENT in an AWS service's package.
const awsClientPath = (serviceId: string) =>
  path.join("blueprints", serviceId, "client.ts");

function awsClientSource(serviceId: string) {
  const target = awsClientPath(serviceId);
  const source = fs.readFileSync(AWS_CLIENT, "utf8");
  const banner = `// Generated from ${AWS_CLIENT} by \`pok generate\`. Do not edit.`;
  return formatAs(target, `${banner}\n\n${source}`);
}

/** The first line of every generated module. */
export const BANNER =
  /^\/\/ Generated from .+ by `pok generate`\. Do not edit\.$/;

const capitalise = (name: string) => name[0]!.toUpperCase() + name.slice(1);
const uncapitalise = (name: string) => name[0]!.toLowerCase() + name.slice(1);

// The relative import of `target` from the file at `from`.
function importPath(from: string, target: string) {
  const relative = path
    .relative(path.dirname(from), target)
    .split(path.sep)
    .join("/");
  return relative.startsWith(".") ? relative : `./${relative}`;
}

function valuesSource(values: ValueTypes) {
  const entries = [...values].map(
    ([fieldPath, { literals }]) =>
      `${key(fieldPath)}: [${literals.join(", ")}],`,
  );
  return [
    "/** The values that each field accepts, by the field's path. */",
    `export const values = { ${entries.join("\n")} } as const;`,
  ].join("\n");
}

function valueTypesSource(values: ValueTypes) {
  return [...values]
    .map(([fieldPath, { name }]) => {
      const type = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(fieldPath)
        ? `(typeof values.${fieldPath})[number]`
        : `(typeof values)[${JSON.stringify(fieldPath)}][number]`;
      return `/** The values of \`${fieldPath}\`. */\nexport type ${name} = ${type};`;
    })
    .join("\n\n");
}

function blueprintSource({ filePath, blueprint }: BlueprintFile) {
  const target = blueprintModulePath(filePath);
  const values = valueTypes(blueprint);
  const sections = [
    `// Generated from ${path.basename(filePath)} by \`pok generate\`. Do not edit.`,
    valuesSource(values),
    valueTypesSource(values),
    `/** The ${blueprint.title}, with the fields of all of its calls. */\nexport type ${blueprint.name} = ${resourceType(blueprint, values)};`,
  ].filter((s) => s !== "");
  return formatAs(target, sections.join("\n\n"));
}

/** A provider whose services have generated clients. */
type Provider = "cloudflare" | "aws";

const providerOf = (serviceId: string): Provider => {
  const provider = serviceId.split("/")[0]!;
  if (provider === "cloudflare" || provider === "aws") return provider;
  throw new Error(`no client is generated for the provider ${provider}`);
};

// Whether a service's client has a method for the call: each REST call of a
// Cloudflare service, and each SDK call of an AWS service.
const hasMethod = (provider: Provider, call: Call) =>
  provider === "cloudflare" ? isRestCall(call) : !isRestCall(call);

// A REST call's method is its `function`. An AWS call's method is its name
// in camelCase, such as `createLogGroup` for `CreateLogGroup`.
const methodName = (call: Call) => call.function ?? uncapitalise(call.name);

// Whether a REST call's answer has `result_info`, the cursor of a list's
// pages, besides `result`. Its method returns both, as the Cloudflare SDK's
// paginated responses do, and any other REST method returns `result`.
const isPaged = (call: Call) =>
  call.returns.some((ret) => /^result_info\b/.test(ret.path));

// The class of the AWS SDK's command that makes a call.
const commandName = (call: Call) => `${call.name}Command`;

/** A method of a service's client. */
type Method = {
  name: string;
  /** The blueprint that lists the call. */
  owner: Blueprint;
  call: Call;
  errors: ErrorEntry[];
};

// The methods of a service's client, in the order of the blueprints and of
// their calls. Throws when two blueprints of the service list the same call,
// so that each method has the types and errors of one blueprint.
function methodsOf(provider: Provider, files: BlueprintFile[]) {
  const methods = files.flatMap(({ blueprint }) =>
    blueprint.calls
      .filter((call) => hasMethod(provider, call))
      .map((call): Method => ({
        name: methodName(call),
        owner: blueprint,
        call,
        errors: callErrors(blueprint, call),
      })),
  );
  methods.forEach((method, i) => {
    for (const other of methods.slice(0, i)) {
      if (operationKey(other.call.name) === operationKey(method.call.name)) {
        throw new Error(
          `${other.owner.id} and ${method.owner.id} both list the call ${method.call.name}. A call can have only one blueprint in its service.`,
        );
      }
      if (other.name === method.name) {
        throw new Error(
          `calls ${other.call.name} and ${method.call.name} have the same method name ${method.name}`,
        );
      }
    }
  });
  return methods;
}

const PLACES = ["path", "query", "header", "part", "body"] as const;

// The value of the input's member `name`, as an expression of `input`, with
// the `const` members of its entries, when it is a list that has them.
function valueSource(name: string, consts: Consts) {
  const value = member("input", name);
  const entries = consts.entries.get(name);
  if (!entries) return value;
  const members = entries.map(([n, v]) => `${key(n)}: ${v},`).join(" ");
  return `${value}?.map((entry) => ({ ...entry, ${members} }))`;
}

// The request that a REST method sends, as an expression of `input`. A call
// with body members always sends a body, `{}` when the input sets none of
// them, and a call without body members sends none. A `const` is sent as its
// value. `$`, the whole body, is the input's `body`, sent as `raw` when it is
// bytes. A member in `encoded` is sent as its JSON text outside the body.
// `JSON.stringify` gives undefined for undefined, so a member that the input
// leaves out isn't sent. The query lists in `commaSeparated` are named in the
// request's `commaSeparated`.
function requestSource(
  places: Map<string, RequestPlace[]>,
  consts: Consts,
  whole: "raw" | "json" | undefined,
  encoded: Set<string>,
  commaSeparated: Set<string>,
) {
  const parts = PLACES.flatMap((place) => {
    const names = [...places]
      .filter(([, inPlaces]) => inPlaces.includes(place))
      .map(([n]) => n);
    const fixed = consts.names.get(place) ?? [];
    if (names.length === 0 && fixed.length === 0) return [];
    const valueOf = (n: string) =>
      place !== "body" && encoded.has(n)
        ? `JSON.stringify(${valueSource(n, consts)})`
        : valueSource(n, consts);
    const members = [
      ...names.map((n) => `${key(n)}: ${valueOf(n)},`),
      ...fixed.map(([n, v]) => `${key(n)}: ${v},`),
    ];
    return [`${place}: { ${members.join(" ")} },`];
  });
  if (commaSeparated.size > 0) {
    parts.push(`commaSeparated: ${JSON.stringify([...commaSeparated])},`);
  }
  if (whole === "raw") parts.push("raw: input.body,");
  if (whole === "json") parts.push(`body: ${valueSource("body", consts)},`);
  return `({ ${parts.join("\n")} })`;
}

// The words that can't name a namespace import.
const RESERVED = new Set(
  "break case catch class const continue debugger default delete do else enum export extends false finally for function if import in instanceof new null return super switch this throw true try typeof var void while with yield let static implements interface package private protected public await".split(
    " ",
  ),
);

// The namespace that a service's client imports a blueprint's module as,
// such as `customDomain` for `CustomDomain`, or `function_` for `Function`,
// whose name in camelCase is a reserved word.
const namespaceOf = (blueprint: Blueprint) => {
  const name = uncapitalise(blueprint.name);
  return RESERVED.has(name) ? `${name}_` : name;
};

// The function of `client.ts` that makes a Cloudflare call's method:
// `answerMethod` for a call whose answer is bytes, `pagedMethod` for one
// whose answer has the cursor of a list's pages, and `method` for any other.
function methodKind(
  provider: Provider,
  call: Call,
  values: ValueTypes,
  owner: Blueprint,
) {
  if (provider !== "cloudflare") return "method";
  if (answerOf(owner, call, values)) return "answerMethod";
  return isPaged(call) ? "pagedMethod" : "method";
}

// The types and class member of a method. A value type is named in the
// namespace of its blueprint's module.
function methodSource(provider: Provider, method: Method) {
  const { name, owner, call } = method;
  const values: ValueTypes = new Map(
    [...valueTypes(owner)].map(([fieldPath, value]) => [
      fieldPath,
      { ...value, name: `${namespaceOf(owner)}.${value.name}` },
    ]),
  );
  const type = capitalise(name);
  const inputDoc = `/** The input of the method \`${name}\`. */`;
  const outputDoc = `/** What the method \`${name}\` returns. */`;
  const paged = provider === "cloudflare" && isPaged(call);
  const answer =
    provider === "cloudflare" ? answerOf(owner, call, values) : undefined;
  const head = [
    `/** \`${call.name}\` */`,
    `readonly ${name} = ${methodKind(provider, call, values, owner)}<${type}Input, ${type}Output, Errors<${JSON.stringify(name)}>>(this, ${JSON.stringify(call.name)}, errors.${name}, `,
  ].join("\n");
  const keep =
    provider === "aws"
      ? undefined
      : paged
        ? ["result", "result_info"]
        : ["result"];
  const output = `${outputDoc}\nexport type ${type}Output = ${answer?.type ?? responseOf(owner, call, values, keep)};`;
  if (provider === "cloudflare") {
    const {
      places,
      consts,
      whole,
      encoded,
      commaSeparated,
      type: input,
    } = requestOf(owner, call, values);
    const request = requestSource(
      places,
      consts,
      whole,
      encoded,
      commaSeparated,
    );
    const tail = answer
      ? `, { headers: ${JSON.stringify(answer.headers)} }`
      : "";
    return {
      types: [`${inputDoc}\nexport type ${type}Input = ${input};`, output],
      member: `${head}(input) => ${request}${tail});`,
    };
  }
  const unset = conditionalMembers(owner, call).map(
    (name) => `${key(name)}: undefined,`,
  );
  const sent = unset.length > 0 ? `{ ${unset.join(" ")} ...input }` : "input";
  return {
    types: [
      `${inputDoc}\nexport type ${type}Input = ${sdkRequestOf(owner, call, values)};`,
      output,
    ],
    member: `${head}(input) => new ${commandName(call)}(${sent}));`,
  };
}

// The class name of a service's client: the blueprints' `service` without
// spaces, such as `CloudWatchLogs` for `CloudWatch Logs`.
function className(serviceId: string, files: BlueprintFile[]) {
  const names = new Set(files.map((f) => f.blueprint.service));
  if (names.size > 1) {
    throw new Error(
      `the blueprints of ${serviceId} give different services: ${[...names].join(", ")}`,
    );
  }
  const name = [...names][0]!.replace(/\s+/g, "");
  if (!/^[A-Z][A-Za-z0-9]*$/.test(name)) {
    throw new Error(`the service ${name} isn't a class name`);
  }
  return name;
}

// The class of a service's client, with its document comment. An AWS service
// has `sdk`, the SDK client that the class sends its calls with; a Cloudflare
// service has none.
function classSource(
  name: string,
  title: string,
  members: string[],
  sdk: AwsSdk | undefined,
  bytes = false,
) {
  if (!sdk) {
    const answers = bytes
      ? `\n * the cursor of a list's pages, or \`{ body, ...headers }\` when the\n * answer is bytes, such as a stored value. A failed call throws its own`
      : `\n * the cursor of a list's pages. A failed call throws its own`;
    return `/**
 * A client of ${title}. Each method makes one call, as \`call\` from the
 * package's \`transport\` module does, and returns the \`result\` of
 * Cloudflare's answer, or \`{ result, result_info }\` when the answer has${answers}
 * \`CloudflareError\`, of the class of the kind of the call's blueprint
 * error that it matched, such as \`CloudflareNotFoundError\`, or a
 * \`CloudflareNetworkError\` when no answer arrived. The error has the
 * blueprint error, which \`matchError\` reads, and the details of the call,
 * which \`errorMetadata\` reads. A call that its signal stops throws a
 * \`CloudflareCancelledError\`, and one whose token function throws throws
 * that function's error as it is.
 */\nexport class ${name} extends CloudflareClient {\n${members.join("\n\n")}\n}`;
  }
  const doc = `/**
 * A client of ${title}, such as \`new ${name}({ region })\`. It sends each
 * call with the AWS SDK v3's \`${sdk.client}\`. A method returns the SDK's
 * response as it is, so it also has the SDK's \`$metadata\`, which its type
 * leaves out. A failed call throws its own \`AwsError\`, of the class of
 * the kind of the call's blueprint error that it matched, such as
 * \`AwsNotFoundError\`, or an \`AwsNetworkError\` when no answer arrived.
 * The error has the SDK's error as its \`cause\`, the blueprint error,
 * which \`matchError\` reads, and the details of the call, which
 * \`errorMetadata\` reads. A call that its signal stops throws an
 * \`AwsCancelledError\`. A call without credentials throws the error of
 * the client's credentials function, or the SDK's own when it finds none,
 * as it is.
 */`;
  const constructor = `constructor(options: AwsClientOptions = {}) {\n super(new ${sdk.client}(sdkOptions(options)), options);\n }`;
  return `${doc}\nexport class ${name} extends AwsClient {\n${[constructor, ...members].join("\n\n")}\n}`;
}

async function serviceSource(
  serviceId: string,
  files: BlueprintFile[],
  sdkOf: (serviceId: string) => AwsSdk,
) {
  const provider = providerOf(serviceId);
  const sdk = provider === "aws" ? sdkOf(serviceId) : undefined;
  const service = serviceId.split("/")[1]!;
  const target = serviceModulePath(serviceId);
  const name = className(serviceId, files);
  const methods = methodsOf(provider, files);
  const written = methods.map((m) => methodSource(provider, m));

  const client = importPath(
    target,
    provider === "aws"
      ? awsClientPath(serviceId)
      : path.join("blueprints", provider, "client.ts"),
  );
  const kinds = new Set(
    methods.map((m) =>
      methodKind(provider, m.call, valueTypes(m.owner), m.owner),
    ),
  );
  const imports = !sdk
    ? [
        `import type { ErrorEntry } from "@notation/blueprints-core";`,
        `import { ${[
          "CloudflareClient",
          ...(["answerMethod", "method", "pagedMethod"] as const).filter((k) =>
            kinds.has(k),
          ),
        ].join(", ")} } from "${client}";`,
      ]
    : [
        `import { ${[sdk.client, ...methods.map((m) => commandName(m.call))].join(", ")} } from "${sdk.package}";`,
        `import type { ErrorEntry } from "@notation/blueprints-core";`,
        `import { AwsClient, type AwsClientOptions, sdkOptions, serviceMethod } from "${client}";`,
      ];
  const owners = new Set(methods.map((m) => m.owner));
  for (const { filePath, blueprint } of files) {
    if (!owners.has(blueprint) || valueTypes(blueprint).size === 0) continue;
    const from = importPath(target, blueprintModulePath(filePath));
    imports.push(`import type * as ${namespaceOf(blueprint)} from "${from}";`);
  }
  // The client is the root module of its service's package, which
  // re-exports core, as the provider packages' root modules do.
  const exports =
    provider === "aws"
      ? [
          `export * from "@notation/blueprints-core";`,
          `export { ${[...awsErrors(), "type AwsClientOptions", "type CallOptions", "type Credentials"].join(", ")} } from "${client}";`,
        ].join("\n")
      : "";

  const errorGroups = methods.map(
    (m) =>
      `${key(m.name)}: [${m.errors.map((e) => JSON.stringify(e)).join(", ")}],`,
  );
  const title = `${files[0]!.blueprint.provider} ${files[0]!.blueprint.service}`;
  const sections = [
    `// Generated from the blueprints of ${serviceId} by \`pok generate\`. Do not edit.`,
    imports.join("\n"),
    exports,
    [
      "// The errors that the blueprints list for each call. A method looks up",
      "// the error that its call throws in them.",
      `const errors = { ${errorGroups.join("\n")} } as const satisfies Record<string, readonly ErrorEntry[]>;`,
    ].join("\n"),
    "type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];",
    written.flatMap((w) => w.types).join("\n\n"),
    sdk ? `const method = serviceMethod(${JSON.stringify(service)});` : "",
    classSource(
      name,
      title,
      written.map((w) => w.member),
      sdk,
      kinds.has("answerMethod"),
    ),
  ].filter((s) => s !== "");
  return formatAs(target, sections.join("\n\n"));
}

/**
 * The generated modules by their paths: the module beside each blueprint, with
 * its values and resource type, the client module of each service, and each
 * AWS service's copy of `blueprints/aws/client.ts`. Also
 * gives the error of each module that can't be generated, by its path. A
 * service's client can't be generated when the module of one of its
 * blueprints can't be. `sdkOf` gives the AWS SDK of an AWS service, which is
 * read from the service's package by default.
 */
export async function clients(
  files: BlueprintFile[] = readBlueprints(),
  sdkOf: (serviceId: string) => AwsSdk = (serviceId) =>
    awsSdk(path.join("blueprints", serviceId)),
) {
  const generated = new Map<string, string>();
  const failed = new Map<string, string>();
  for (const file of files) {
    const target = blueprintModulePath(file.filePath);
    try {
      generated.set(target, await blueprintSource(file));
    } catch (error) {
      failed.set(target, (error as Error).message);
    }
  }
  const byService = Map.groupBy(files, (f) => serviceIdOf(f.blueprint.id));
  for (const [serviceId, serviceFiles] of byService) {
    const target = serviceModulePath(serviceId);
    const broken = serviceFiles
      .map((f) => blueprintModulePath(f.filePath))
      .filter((p) => failed.has(p));
    if (broken.length > 0) {
      failed.set(
        target,
        `it imports from ${broken.join(", ")}, which can't be generated`,
      );
      continue;
    }
    try {
      generated.set(
        target,
        await serviceSource(serviceId, serviceFiles, sdkOf),
      );
    } catch (error) {
      failed.set(target, (error as Error).message);
    }
    if (providerOf(serviceId) === "aws") {
      generated.set(awsClientPath(serviceId), await awsClientSource(serviceId));
    }
  }
  return { generated, failed };
}
