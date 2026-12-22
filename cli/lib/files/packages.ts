import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { readJson } from "../../utils/json.ts";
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
 * The globs of the directories of the provider packages: Cloudflare's
 * directory is its package, and each AWS service's directory is its own
 * package. `pnpm-workspace.yaml` lists the same globs. They name the
 * directories in place of globbing for `package.json`, which would find a
 * blueprint named `package.json`, such as `blueprints/cloudflare/r2/package.json`.
 */
export const PROVIDER_PACKAGE_DIRS = [
  "blueprints/cloudflare",
  "blueprints/aws/*",
];

/** Whether `dir` is the directory of a provider package. */
export const isProviderPackageDir = (dir: string) =>
  PROVIDER_PACKAGE_DIRS.some((glob) => path.matchesGlob(dir, glob));

/**
 * The directories of the provider packages, such as `blueprints/cloudflare`,
 * and of the AWS packages, one for each service, such as `blueprints/aws/cloudwatch-logs`.
 */
export function providerPackageDirs() {
  return (
    fs
      .globSync(PROVIDER_PACKAGE_DIRS.map((dir) => `${dir}/package.json`))
      .map((file) => path.dirname(file))
      // An AWS scaffold has no build or release until its first client exists.
      .filter(
        (dir) =>
          dir === "blueprints/cloudflare" ||
          fs.existsSync(path.join(dir, "index.ts")),
      )
      .sort()
  );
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

/** The AWS SDK v3's package of a service and the class of its client. */
export type AwsSdk = {
  /** Such as `@aws-sdk/client-sfn`. */
  package: string;
  /** Such as `SFNClient`. */
  client: string;
  /**
   * The package that gives the SDK its SigV4A signer, for a service such as
   * CloudFront KeyValueStore whose requests can't be signed with SigV4.
   */
  signer?: string;
};

/** Gives the exports of the package `name`, or undefined when it isn't installed. */
export type LoadPackage = (name: string) => Record<string, unknown> | undefined;

const SDK_PACKAGE = /^@aws-sdk\/client-/;
const SIGV4A = "@aws-sdk/signature-v4a";

// The `@aws-sdk/client-*` packages that `pkg` depends on.
const sdkDependencies = (pkg: PackageJson) =>
  Object.keys(pkg.dependencies ?? {}).filter((name) => SDK_PACKAGE.test(name));

/**
 * Gives the AWS SDK of the service whose package is `pkg`, in `dir`: the
 * package's one `@aws-sdk/client-*` dependency, and the client class that it
 * exports. The SDK doesn't name either for the service's name, such as
 * `@aws-sdk/client-sfn` and `SFNClient` for Step Functions, so both are read
 * from the packages. Throws when the package doesn't depend on one SDK
 * package, or the SDK package isn't installed or exports no one client class.
 */
export function awsSdk(
  dir: string,
  pkg: PackageJson = readPackage(dir),
  load: LoadPackage = loadFrom(dir),
): AwsSdk {
  const sdks = sdkDependencies(pkg);
  if (sdks.length === 0) {
    throw new Error(`${dir}/package.json has no @aws-sdk/client-* dependency`);
  }
  if (sdks.length > 1) {
    throw new Error(
      `${dir}/package.json depends on ${sdks.join(", ")}; it must depend on exactly one @aws-sdk/client-* package`,
    );
  }
  const sdk = sdks[0]!;
  const exports = load(sdk);
  if (!exports) {
    throw new Error(
      `${dir}/package.json depends on ${sdk}, which isn't installed: run pnpm install`,
    );
  }
  // Every SDK client class extends the SDK's base class, which the package
  // exports as `__Client`. The package's aggregated class, such as `SFN`,
  // extends the client class in turn, so it isn't one.
  const base = exports.__Client;
  const clients = Object.keys(exports).filter(
    (name) =>
      typeof exports[name] === "function" &&
      Object.getPrototypeOf(exports[name]) === base,
  );
  if (base === undefined || clients.length !== 1) {
    throw new Error(
      `${sdk} exports ${clients.length === 0 ? "no client class" : `the client classes ${clients.join(", ")}`}, not one`,
    );
  }
  return {
    package: sdk,
    client: clients[0]!,
    ...(pkg.dependencies?.[SIGV4A] && { signer: SIGV4A }),
  };
}

// Loads a package as the package in `dir` imports it, from the node_modules
// that pnpm links its dependencies into.
const loadFrom =
  (dir: string): LoadPackage =>
  (name) => {
    try {
      return createRequire(path.resolve(dir, "package.json"))(name);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "MODULE_NOT_FOUND") {
        return undefined;
      }
      throw error;
    }
  };

/**
 * The errors of the package of each AWS service, such as
 * `blueprints/aws/cloudwatch-logs` for `aws/cloudwatch-logs`. The service is
 * named for its AWS SDK package, so the package must exist, be named for the
 * service, such as `@notation/blueprints-aws-cloudwatch-logs`, and depend on
 * the service's one SDK package, such as `@aws-sdk/client-cloudwatch-logs`,
 * which must be installed and export one client class, as `awsSdk` gives.
 * `read` gives the package in a directory, or undefined when it has none, and
 * `load` the exports of the SDK package that the package in a directory
 * depends on.
 */
export function awsPackageErrors(
  files: BlueprintFile[],
  read: (dir: string) => PackageJson | undefined = readPackageIfExists,
  load: (dir: string) => LoadPackage = loadFrom,
) {
  const serviceIds = new Set(
    files
      .filter((f) => f.blueprint.id.startsWith("aws/"))
      .map((f) => serviceIdOf(f.blueprint.id)),
  );
  return [...serviceIds].flatMap((serviceId) => {
    const dir = path.join("blueprints", serviceId);
    const pkg = read(dir);
    if (!pkg) return [`${dir} has no package.json`];
    const errors: string[] = [];
    const name = `@notation/blueprints-${serviceId.replace("/", "-")}`;
    if (pkg.name !== name) {
      errors.push(`${dir}/package.json is named ${pkg.name}, not ${name}`);
    }
    const sdk = `@aws-sdk/client-${path.basename(serviceId)}`;
    // The dependency's name is checked before `awsSdk` loads it: another
    // service's SDK package is usually not installed, and `awsSdk` would only
    // say that.
    const [dependency, ...others] = sdkDependencies(pkg);
    if (dependency && others.length === 0 && dependency !== sdk) {
      errors.push(
        `${dir}/package.json depends on ${dependency}, not ${sdk}: an AWS service's directory has the name of its SDK package`,
      );
      return errors;
    }
    try {
      awsSdk(dir, pkg, load(dir));
    } catch (error) {
      errors.push((error as Error).message);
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
