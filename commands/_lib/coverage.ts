import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { Blueprint } from "../../schema/index.d.ts";
import { listBlueprintFiles } from "./blueprints.ts";

const SERVICES_DIR = "services";
const CACHE_DIR = "node_modules/.cache/blueprints";
const CACHE_MS = 24 * 60 * 60 * 1000;

const Service = z.strictObject({
  /** The provider's API model, which the list of operations is read from. */
  model: z.union([
    z.strictObject({
      /** The URL of a Smithy model in its JSON form. */
      smithy: z.url(),
    }),
    z.strictObject({
      /** The URL of an OpenAPI document. */
      openapi: z.url(),
      /**
       * The document describes more services than this one. The service's
       * operations are the ones whose paths begin with one of these.
       */
      paths: z.array(z.string()).min(1),
    }),
  ]),
  /** Operations that no blueprint will have in its `calls`. */
  excluded: z
    .array(
      z.strictObject({
        reason: z.string(),
        operations: z.array(z.string()).min(1),
      }),
    )
    .default([]),
});
type Service = z.infer<typeof Service>;

export type Coverage = {
  /** The first two parts of the ids of the service's blueprints, such as `aws/logs`. */
  id: string;
  /** The service file. It is undefined when the service has blueprints and no file. */
  filePath?: string;
  operations: string[];
  blueprints: { id: string; operations: string[] }[];
  excluded: { reason: string; operations: string[] }[];
  unaccounted: string[];
  problems: string[];
};

// An OpenAPI path parameter's name has no meaning, and two documents can give
// the same parameter different names.
const key = (operation: string) => operation.replace(/\{[^}]*\}/g, "{}");

async function fetchJson(url: string): Promise<any> {
  const hash = crypto.createHash("sha256").update(url).digest("hex");
  const cached = path.join(CACHE_DIR, `${hash.slice(0, 16)}.json`);
  if (
    fs.existsSync(cached) &&
    Date.now() - fs.statSync(cached).mtimeMs < CACHE_MS
  ) {
    return JSON.parse(fs.readFileSync(cached, "utf8"));
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  const text = await response.text();
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(cached, text);
  return JSON.parse(text);
}

type SmithyRef = { target: string };
type SmithyShape = {
  type: string;
  operations?: SmithyRef[];
  collectionOperations?: SmithyRef[];
  resources?: SmithyRef[];
} & { [lifecycle in (typeof SMITHY_LIFECYCLE)[number]]?: SmithyRef };
const SMITHY_LIFECYCLE = [
  "create",
  "put",
  "read",
  "update",
  "delete",
  "list",
] as const;

// A service's operations are the ones bound to the service shape and to the
// resources under it. A model can also hold operation shapes that are bound to
// nothing, and those are not part of the service.
async function smithyOperations(url: string): Promise<string[]> {
  const shapes: Record<string, SmithyShape> = (await fetchJson(url)).shapes;
  const services = Object.values(shapes).filter((s) => s.type === "service");
  if (services.length !== 1) {
    throw new Error(`${url} has ${services.length} service shapes, not 1`);
  }
  const operations = new Set<string>();
  const seen = new Set<SmithyShape>();
  const walk = (shape: SmithyShape) => {
    if (seen.has(shape)) return;
    seen.add(shape);
    const bound = [
      ...(shape.operations ?? []),
      ...(shape.collectionOperations ?? []),
      ...SMITHY_LIFECYCLE.flatMap((name) => shape[name] ?? []),
    ];
    for (const { target } of bound) operations.add(target.split("#")[1]!);
    for (const { target } of shape.resources ?? []) {
      const resource = shapes[target];
      if (!resource) throw new Error(`${url} has no shape ${target}`);
      walk(resource);
    }
  };
  walk(services[0]!);
  return [...operations];
}

const OPENAPI_METHODS = [
  "get",
  "put",
  "post",
  "delete",
  "options",
  "head",
  "patch",
  "trace",
];

async function openapiOperations(
  url: string,
  prefixes: string[],
): Promise<string[]> {
  const paths: Record<string, Record<string, unknown>> = (await fetchJson(url))
    .paths;
  return Object.entries(paths)
    .filter(([route]) => prefixes.some((prefix) => route.startsWith(prefix)))
    .flatMap(([route, item]) =>
      OPENAPI_METHODS.filter((method) => method in item).map(
        (method) => `${method.toUpperCase()} ${route}`,
      ),
    );
}

function listServiceIds(): string[] {
  if (!fs.existsSync(SERVICES_DIR)) return [];
  return fs.readdirSync(SERVICES_DIR).flatMap((provider) => {
    const dir = path.join(SERVICES_DIR, provider);
    if (!fs.statSync(dir).isDirectory()) return [];
    return fs
      .readdirSync(dir)
      .filter((file) => file.endsWith(".json"))
      .map((file) => `${provider}/${file.slice(0, -".json".length)}`);
  });
}

async function serviceCoverage(
  id: string,
  blueprints: Blueprint[],
): Promise<Coverage> {
  const filePath = path.join(SERVICES_DIR, `${id}.json`);
  const called = blueprints.map((bp) => ({
    id: bp.id,
    operations: bp.calls.map((call) => call.name),
  }));
  if (!fs.existsSync(filePath)) {
    return {
      id,
      operations: [],
      blueprints: called,
      excluded: [],
      unaccounted: [],
      problems: [`${filePath} does not exist`],
    };
  }

  const service: Service = Service.parse(
    JSON.parse(fs.readFileSync(filePath, "utf8")),
  );
  const operations = (
    "smithy" in service.model
      ? await smithyOperations(service.model.smithy)
      : await openapiOperations(service.model.openapi, service.model.paths)
  ).sort();

  const problems: string[] = [];
  const known = new Set(operations.map(key));
  const accounted = new Set<string>();
  for (const bp of called) {
    for (const operation of bp.operations) {
      accounted.add(key(operation));
      if (!known.has(key(operation))) {
        problems.push(
          `${bp.id} calls an operation that the provider's list doesn't have: ${operation}`,
        );
      }
    }
  }
  for (const operation of service.excluded.flatMap((e) => e.operations)) {
    if (!known.has(key(operation))) {
      problems.push(
        `excluded operation is not in the provider's list: ${operation}`,
      );
    }
    if (accounted.has(key(operation))) {
      problems.push(
        `excluded operation is in a blueprint's calls, or is excluded twice: ${operation}`,
      );
    }
    accounted.add(key(operation));
  }

  return {
    id,
    filePath,
    operations,
    blueprints: called,
    excluded: service.excluded,
    unaccounted: operations.filter(
      (operation) => !accounted.has(key(operation)),
    ),
    problems,
  };
}

/**
 * For each service, the provider's operations that are in a blueprint's
 * `calls`, the ones the service file excludes, and the ones that are neither.
 * A service is every service file, and every pair of provider and service that
 * a blueprint's id begins with.
 */
export async function coverage(): Promise<Coverage[]> {
  const byService = new Map<string, Blueprint[]>(
    listServiceIds().map((id) => [id, []]),
  );
  for (const filePath of listBlueprintFiles()) {
    const bp: Blueprint = JSON.parse(fs.readFileSync(filePath, "utf8"));
    const id = bp.id.split("/").slice(0, 2).join("/");
    byService.set(id, [...(byService.get(id) ?? []), bp]);
  }
  return Promise.all(
    [...byService]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([id, blueprints]) => serviceCoverage(id, blueprints)),
  );
}
