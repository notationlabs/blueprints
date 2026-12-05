import fs from "node:fs";
import path from "node:path";
import { readJson } from "../../utils/json.ts";

// The directories of the workspace's packages, as pnpm-workspace.yaml lists
// them.
const PACKAGE_DIRS = ["schema", "core", "blueprints/*"];

type PackageJson = {
  name: string;
  version: string;
  dependencies?: Record<string, string>;
};

const readPackage = (dir: string): PackageJson =>
  readJson(path.join(dir, "package.json"));

/** The workspace's packages, by name. */
function workspacePackages() {
  const dirs = fs
    .globSync(PACKAGE_DIRS)
    .filter((dir) => fs.existsSync(path.join(dir, "package.json")));
  return new Map(
    dirs.map((dir) => {
      const pkg = readPackage(dir);
      return [pkg.name, pkg] as const;
    }),
  );
}

/**
 * The package in `dir`, and the name and version of each workspace package
 * that it depends on. Publishing replaces `workspace:^` with the version that
 * the dependency has in the workspace.
 */
export function workspaceDependencies(dir: string) {
  const pkg = readPackage(dir);
  const packages = workspacePackages();
  const dependencies = Object.entries(pkg.dependencies ?? {})
    .filter(([, spec]) => spec.startsWith("workspace:"))
    .map(([name]) => {
      const dependency = packages.get(name);
      if (!dependency) throw new Error(`${name} isn't in the workspace`);
      return { name, version: dependency.version };
    });
  return { name: pkg.name, dependencies };
}
