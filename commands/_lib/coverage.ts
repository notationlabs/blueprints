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
  /** Where the list of the provider's operations comes from. */
  operations: z.union([
    z.strictObject({
      /** An installed SDK package that exports one `<Operation>Command` per operation. */
      sdk: z.string(),
    }),
    z.strictObject({
      /** The URL of the provider's OpenAPI document. */
      openapi: z.url(),
      /** The service's operations are the ones whose paths begin with one of these. */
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

// Two documents can give the same path parameter different names.
const key = (operation: string) => operation.replace(/\{[^}]*\}/g, "{}");

async function sdkOperations(pkg: string): Promise<string[]> {
  const exports = Object.keys(await import(pkg));
  return exports
    .filter((name) => /^[A-Z]\w*Command$/.test(name))
    .map((name) => name.slice(0, -"Command".length));
}

async function openapiOperations(url: string, prefixes: string[]) {
  const hash = crypto.createHash("sha256").update(url).digest("hex");
  const cached = path.join(CACHE_DIR, `${hash.slice(0, 16)}.json`);
  let all: string[];
  if (
    fs.existsSync(cached) &&
    Date.now() - fs.statSync(cached).mtimeMs < CACHE_MS
  ) {
    all = JSON.parse(fs.readFileSync(cached, "utf8"));
  } else {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} returned ${response.status}`);
    const doc = (await response.json()) as {
      paths: Record<string, Record<string, unknown>>;
    };
    all = Object.entries(doc.paths).flatMap(([route, methods]) =>
      Object.keys(methods)
        .filter((method) => /^(get|put|post|delete|patch)$/.test(method))
        .map((method) => `${method.toUpperCase()} ${route}`),
    );
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    fs.writeFileSync(cached, JSON.stringify(all));
  }
  return all.filter((operation) =>
    prefixes.some((prefix) => operation.split(" ")[1]!.startsWith(prefix)),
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
    "sdk" in service.operations
      ? await sdkOperations(service.operations.sdk)
      : await openapiOperations(
          service.operations.openapi,
          service.operations.paths,
        )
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
