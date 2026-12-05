import fs from "node:fs";
import path from "node:path";
import type { Blueprint, Call } from "../../../schema/index.d.ts";
import type { BlueprintError } from "../../../core/match.ts";
import { formatAs } from "../../utils/prettier.ts";
import { type BlueprintFile, readBlueprints } from "../files/blueprints.ts";
import { serviceIdOf } from "../files/services.ts";
import {
  hasGeneratedFunction,
  isRestCall,
  operationKey,
} from "../queries/calls.ts";
import { callErrors } from "../queries/errors.ts";
import {
  key,
  member,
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

/** The path of a service's client module, such as `blueprints/cloudflare/r2.ts`. */
export const serviceModulePath = (serviceId: string) =>
  path.join("blueprints", `${serviceId}.ts`);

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
  const names = [
    "values",
    blueprint.name,
    ...[...values.values()].map((v) => v.name),
  ];
  const clashes = [
    ...new Set(names.filter((name, i) => names.indexOf(name) !== i)),
  ];
  if (clashes.length > 0) {
    throw new Error(
      `the module would declare ${clashes.join(", ")} more than once`,
    );
  }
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

// Whether a service's client has a method for the call. A Cloudflare call
// has one when the generator writes its function. Every AWS call has one.
const hasMethod = (provider: Provider, call: Call) =>
  provider === "cloudflare" ? hasGeneratedFunction(call) : !isRestCall(call);

// A REST call's method is its `function`. An AWS call's method is its name
// in camelCase, as on the SDK's aggregate client.
const methodName = (call: Call) => call.function ?? uncapitalise(call.name);

/** A method of a service's client. */
type Method = {
  name: string;
  /** The first blueprint, by path, that lists the call. Its types are the method's. */
  owner: Blueprint;
  call: Call;
  /** The errors that each blueprint that lists the call gives it. */
  errors: BlueprintError[];
};

// The methods of a service's client, in the order of the blueprints and of
// their calls. A call that several blueprints list has one method, with the
// errors of each blueprint.
function methodsOf(provider: Provider, files: BlueprintFile[]) {
  const methods = new Map<string, Method>();
  for (const { blueprint } of files) {
    for (const call of blueprint.calls.filter((c) => hasMethod(provider, c))) {
      const name = methodName(call);
      const method = methods.get(name);
      if (!method) {
        methods.set(name, {
          name,
          owner: blueprint,
          call,
          errors: callErrors(blueprint, call),
        });
        continue;
      }
      if (operationKey(method.call.name) !== operationKey(call.name)) {
        throw new Error(
          `calls ${method.call.name} and ${call.name} have the same method name ${name}`,
        );
      }
      const seen = new Set(method.errors.map((e) => JSON.stringify(e)));
      for (const error of callErrors(blueprint, call)) {
        if (!seen.has(JSON.stringify(error))) method.errors.push(error);
      }
    }
  }
  return [...methods.values()];
}

const PLACES = ["path", "query", "header", "body"] as const;

// The request that a REST method sends, as an expression of `input`. A call
// with body members always sends a body, `{}` when the input sets none of
// them, and a call without body members sends none.
function requestSource(places: Map<string, string[]>) {
  const parts = PLACES.flatMap((place) => {
    const names = [...places]
      .filter(([, inPlaces]) => inPlaces.includes(place))
      .map(([n]) => n);
    if (names.length === 0) return [];
    const members = names.map((n) => `${key(n)}: ${member("input", n)},`);
    return [`${place}: { ${members.join(" ")} },`];
  });
  return `({ ${parts.join("\n")} })`;
}

// The types and class member of a method.
function methodSource(provider: Provider, method: Method) {
  const { name, owner, call } = method;
  const values = valueTypes(owner);
  const type = capitalise(name);
  const errorsType = `Errors<${JSON.stringify(name)}>`;
  const typeArgs = `${type}Input, ${type}Output, ${errorsType}`;
  const doc = `/** \`${call.name}\` */`;
  const output = `type ${type}Output = ${responseOf(owner, call, values)};`;
  if (provider === "cloudflare") {
    const { places, type: input } = requestOf(owner, call, values);
    return {
      types: [`type ${type}Input = ${input};`, output],
      member: [
        doc,
        `readonly ${name} = this.#method<${typeArgs}>(${JSON.stringify(call.name)}, errors.${name}, (input) => ${requestSource(places)});`,
      ].join("\n"),
      sdk: undefined,
    };
  }
  return {
    types: [
      `type ${type}Input = ${sdkRequestOf(owner, call, values)};`,
      output,
    ],
    member: [
      doc,
      `readonly ${name} = this.#method<${typeArgs}>(${JSON.stringify(call.name)}, errors.${name}, (input, options) => this.#client.${name}(input as never, options));`,
    ].join("\n"),
    sdk: `${name}(input: never, options?: CallOptions): Promise<unknown>;`,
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

function cloudflareClass(
  serviceId: string,
  name: string,
  title: string,
  members: string[],
) {
  const service = serviceId.split("/")[1]!;
  return `/** The options of one call. \`signal\` stops it, as it stops fetch. */
type CallOptions = { signal?: AbortSignal };

// The details of a failed call. An error that came before the request was
// sent, such as a missing token, has the call's path with its names.
function metadata(name: string, error: unknown): HttpCallMetadata {
  const space = name.indexOf(" ");
  const sent =
    error instanceof CloudflareError || error instanceof CloudflareNetworkError;
  const answered = error instanceof CloudflareError;
  return {
    provider: "Cloudflare",
    service: ${JSON.stringify(service)},
    call: name,
    method: name.slice(0, space),
    path: sent ? error.path : name.slice(space + 1),
    ...(answered && { status: error.status }),
    ...(answered && error.code !== undefined && { code: error.code }),
  };
}

/**
 * A client of ${title}. Each method makes one call, as the transport's
 * \`call\` does, and throws what \`call\` throws. A thrown error is tagged with
 * the call's blueprint error, which \`matchError\` reads, and the details of
 * the call, which \`errorMetadata\` reads.
 */
export class ${name} {
  readonly #token: string | (() => string) | undefined;
  readonly #baseUrl: string | undefined;
  readonly #timeoutMs: number | undefined;

  /**
   * @param options.token The API token, or a function that gives it before
   * each call. \`CLOUDFLARE_API_TOKEN\` from the environment by default.
   * @param options.baseUrl The API's URL. Cloudflare's API by default.
   * @param options.timeoutMs How long one request may take, as the
   * transport's \`timeoutMs\` says.
   */
  constructor(
    options: {
      token?: string | (() => string);
      baseUrl?: string;
      timeoutMs?: number;
    } = {},
  ) {
    this.#token = options.token;
    this.#baseUrl = options.baseUrl;
    this.#timeoutMs = options.timeoutMs;
  }

  #method<Input, Output, E extends BlueprintError>(
    name: string,
    errors: readonly BlueprintError[],
    request: (input: Input) => CallRequest,
  ) {
    const id = \`${serviceId} \${name}\`;
    return clientMethod<Input, Output, E, CallOptions>(id, (input, options) =>
      tagged(id, errors, (error) => metadata(name, error), () => {
        const token = this.#token;
        return call<Output>(name, request(input), {
          token: typeof token === "function" ? token() : token,
          baseUrl: this.#baseUrl,
          timeoutMs: this.#timeoutMs,
          signal: options?.signal,
        });
      }),
    );
  }

${members.join("\n\n")}
}`;
}

function awsClass(
  serviceId: string,
  name: string,
  title: string,
  members: string[],
  sdk: string[],
) {
  const service = serviceId.split("/")[1]!;
  return `/** The options of one call, as the AWS SDK takes them. */
type CallOptions = { abortSignal?: AbortSignal; requestTimeout?: number };

// The input is \`never\`, so that the SDK's input types aren't compared with
// the blueprints'. A blueprint doesn't say which members a call requires
// unless the call creates or changes the field, and the SDK requires more,
// such as the identifier in a call that deletes the resource.
/** The methods of an AWS SDK v3 \`${name}\` client that {@link ${name}} calls. */
type SdkClient = {
  ${sdk.join("\n")}
};

// The details of a failed call. An AWS SDK error has \`$metadata\`. Any other
// error, such as a missing credential, has no code or status.
function metadata(name: string, error: unknown): AwsCallMetadata {
  const e = error as {
    name?: unknown;
    $metadata?: { httpStatusCode?: unknown };
  } | null;
  const answered = typeof e === "object" && e !== null && "$metadata" in e;
  const status = e?.$metadata?.httpStatusCode;
  return {
    provider: "AWS",
    service: ${JSON.stringify(service)},
    call: name,
    command: \`\${name}Command\`,
    ...(answered && typeof e.name === "string" && { code: e.name }),
    ...(answered && typeof status === "number" && { status }),
  };
}

/**
 * A client of ${title}. It sends each call with an AWS SDK v3 \`${name}\`
 * client, such as \`new ${name}({ client: new AwsSdk${name}({ region }) })\`,
 * and throws what the SDK throws. A thrown error is tagged with the call's
 * blueprint error, which \`matchError\` reads, and the details of the call,
 * which \`errorMetadata\` reads.
 */
export class ${name} {
  readonly #client: SdkClient;

  constructor(options: { client: SdkClient }) {
    this.#client = options.client;
  }

  #method<Input, Output, E extends BlueprintError>(
    name: string,
    errors: readonly BlueprintError[],
    send: (input: Input, options?: CallOptions) => Promise<unknown>,
  ) {
    const id = \`${serviceId} \${name}\`;
    return clientMethod<Input, Output, E, CallOptions>(id, (input, options) =>
      tagged(id, errors, (error) => metadata(name, error), () =>
        send(input, options) as Promise<Output>,
      ),
    );
  }

${members.join("\n\n")}
}`;
}

// The names of `names` that `source` uses.
const usedNames = (names: string[], source: string) =>
  names.filter((name) => new RegExp(`\\b${name}\\b`).test(source));

async function serviceSource(serviceId: string, files: BlueprintFile[]) {
  const provider = providerOf(serviceId);
  const target = serviceModulePath(serviceId);
  const name = className(serviceId, files);
  const methods = methodsOf(provider, files);
  const written = methods.map((m) => methodSource(provider, m));
  const types = written.flatMap((w) => w.types).join("\n\n");

  const imports = [
    `import type { BlueprintError } from "@notation/blueprints-core";`,
    provider === "cloudflare"
      ? `import { clientMethod, type HttpCallMetadata, tagged } from "@notation/blueprints-core/internal";`
      : `import { type AwsCallMetadata, clientMethod, tagged } from "@notation/blueprints-core/internal";`,
  ];
  const declared = [
    "BlueprintError",
    "clientMethod",
    "tagged",
    provider === "cloudflare" ? "HttpCallMetadata" : "AwsCallMetadata",
    name,
    "errors",
    "Errors",
    "metadata",
    "CallOptions",
    ...methods.flatMap((m) => [
      `${capitalise(m.name)}Input`,
      `${capitalise(m.name)}Output`,
    ]),
  ];
  if (provider === "cloudflare") {
    const transport = path.join("blueprints", "cloudflare", "transport.ts");
    if (!fs.existsSync(transport)) {
      throw new Error(
        `${serviceId} has REST calls, and ${transport} doesn't exist`,
      );
    }
    imports.push(
      `import { call, CloudflareError, CloudflareNetworkError, type CallRequest } from "${importPath(target, transport)}";`,
    );
    declared.push(
      "call",
      "CloudflareError",
      "CloudflareNetworkError",
      "CallRequest",
    );
  } else {
    declared.push("SdkClient");
  }
  for (const { filePath, blueprint } of files) {
    const valueNames = [...valueTypes(blueprint).values()].map((v) => v.name);
    const used = usedNames(valueNames, types);
    if (used.length === 0) continue;
    const from = importPath(target, blueprintModulePath(filePath));
    imports.push(`import type { ${used.join(", ")} } from "${from}";`);
    declared.push(...used);
  }
  const clashes = [
    ...new Set(declared.filter((n, i) => declared.indexOf(n) !== i)),
  ];
  if (clashes.length > 0) {
    throw new Error(
      `the client would declare ${clashes.join(", ")} more than once`,
    );
  }

  const errorGroups = methods.map(
    (m) =>
      `${key(m.name)}: [${m.errors.map((e) => JSON.stringify(e)).join(", ")}],`,
  );
  const title = `${files[0]!.blueprint.provider} ${files[0]!.blueprint.service}`;
  const members = written.map((w) => w.member);
  const sections = [
    `// Generated from the blueprints of ${serviceId} by \`pok generate\`. Do not edit.`,
    imports.join("\n"),
    [
      "// The errors that the blueprints list for each call. A method looks up",
      "// the error that its call throws in them.",
      `const errors = { ${errorGroups.join("\n")} } as const satisfies Record<string, readonly BlueprintError[]>;`,
    ].join("\n"),
    "type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];",
    types,
    provider === "cloudflare"
      ? cloudflareClass(serviceId, name, title, members)
      : awsClass(
          serviceId,
          name,
          title,
          members,
          written.map((w) => w.sdk!),
        ),
  ].filter((s) => s !== "");
  return formatAs(target, sections.join("\n\n"));
}

/**
 * The generated modules by their paths: the module beside each blueprint, with
 * its values and resource type, and the client module of each service. Also
 * gives the error of each module that can't be generated, by its path. A
 * service's client can't be generated when the module of one of its
 * blueprints can't be.
 */
export async function clients(files: BlueprintFile[] = readBlueprints()) {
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
      generated.set(target, await serviceSource(serviceId, serviceFiles));
    } catch (error) {
      failed.set(target, (error as Error).message);
    }
  }
  return { generated, failed };
}
