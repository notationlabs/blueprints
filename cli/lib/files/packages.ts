import fs from "node:fs";
import path from "node:path";
import { readJson } from "../../utils/json.ts";
import { sdkPackage } from "../writers/clients.ts";
import type { BlueprintFile } from "./blueprints.ts";
import { serviceIdOf } from "./services.ts";

export type PackageJson = {
  name: string;
  version: string;
  dependencies?: Record<string, string>;
};

export const readPackage = (dir: string): PackageJson =>
  readJson(path.join(dir, "package.json"));

/**
 * The directories of the provider packages, such as `blueprints/cloudflare`,
 * and of the AWS packages, one for each service, such as `blueprints/aws/logs`.
 */
export function providerPackageDirs() {
  return fs
    .globSync(["blueprints/*/package.json", "blueprints/*/*/package.json"], {
      exclude: ["blueprints/**/node_modules/**"],
    })
    .map((file) => path.dirname(file))
    .sort();
}

/**
 * The package in `dir`, and the name and version of each workspace package
 * that it depends on. Publishing replaces `workspace:^` with the version that
 * the dependency has in the workspace.
 */
export function workspaceDependencies(dir: string) {
  const pkg = readPackage(dir);
  // pnpm links each workspace dependency into the package's node_modules.
  const dependencies = Object.entries(pkg.dependencies ?? {})
    .filter(([, spec]) => spec.startsWith("workspace:"))
    .map(([name]) => {
      const { version } = installedPackage(dir, pkg.name, name);
      return { name, version };
    });
  return { name: pkg.name, dependencies };
}

// The package `name` that pnpm linked into the node_modules of `dependent`,
// which is in `dir`.
function installedPackage(dir: string, dependent: string, name: string) {
  try {
    return readPackage(path.join(dir, "node_modules", name));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    throw new Error(
      `${dependent} depends on ${name}, which isn't installed: run pnpm install`,
      { cause: error },
    );
  }
}

/**
 * The errors of the package of each AWS service, such as `blueprints/aws/logs`
 * for `aws/logs`: the package must exist, be named for the service, such as
 * `@notation/blueprints-aws-logs`, and depend on the service's SDK package.
 * `read` gives the package in a directory, or undefined when it has none.
 */
export function awsPackageErrors(
  files: BlueprintFile[],
  read: (dir: string) => PackageJson | undefined = readPackageIfExists,
) {
  const byService = Map.groupBy(
    files.filter((f) => f.blueprint.id.startsWith("aws/")),
    (f) => serviceIdOf(f.blueprint.id),
  );
  return [...byService].flatMap(([serviceId, [first]]) => {
    const dir = path.join("blueprints", serviceId);
    const pkg = read(dir);
    if (!pkg) return [`${dir} has no package.json`];
    const errors: string[] = [];
    const name = `@notation/blueprints-${serviceId.replace("/", "-")}`;
    if (pkg.name !== name) {
      errors.push(`${dir}/package.json is named ${pkg.name}, not ${name}`);
    }
    const sdk = sdkPackage(first!.blueprint.service);
    if (!pkg.dependencies?.[sdk]) {
      errors.push(`${dir}/package.json doesn't depend on ${sdk}`);
    }
    return errors;
  });
}

function readPackageIfExists(dir: string) {
  try {
    return readPackage(dir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}
