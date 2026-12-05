import path from "node:path";
import { readJson } from "../../utils/json.ts";

type PackageJson = {
  name: string;
  version: string;
  dependencies?: Record<string, string>;
};

const readPackage = (dir: string): PackageJson =>
  readJson(path.join(dir, "package.json"));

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
      const { version } = readPackage(path.join(dir, "node_modules", name));
      return { name, version };
    });
  return { name: pkg.name, dependencies };
}
