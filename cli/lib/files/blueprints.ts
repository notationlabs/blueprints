import fs from "node:fs";
import path from "node:path";
import type { Blueprint } from "../../../schema/index.d.ts";
import { formatAs } from "../../utils/prettier.ts";
import { readJson } from "../../utils/json.ts";
import { isProviderPackageDir } from "./packages.ts";

const BLUEPRINTS_DIR = "blueprints";

/** The first line of every generated module. */
export const BANNER =
  /^\/\/ Generated from .+ by `pok generate`\. Do not edit\.$/;

export type BlueprintFile = { filePath: string; blueprint: Blueprint };

// A provider's directory is its package, such as
// `@notation/blueprints-cloudflare` in `blueprints/cloudflare`, or each of its
// services' directories is, such as `@notation/blueprints-aws-cloudwatch-logs` in
// `blueprints/aws/cloudwatch-logs`.
const EXCLUDE = [
  `${BLUEPRINTS_DIR}/**/dist/**`,
  `${BLUEPRINTS_DIR}/**/node_modules/**`,
];

// The JSON files at the root of a provider package that aren't blueprints. A
// Cloudflare blueprint can have the name of one, such as
// `blueprints/cloudflare/r2/package.json`, as its service's directory isn't
// a package.
const isPackageFile = (filePath: string) =>
  ["package.json", "tsconfig.json"].includes(path.basename(filePath)) &&
  isProviderPackageDir(path.dirname(filePath));

/** The blueprints' files, each at `blueprints/<provider>/<service>/<resource>.json`. */
export function listBlueprintFiles() {
  return fs
    .globSync(`${BLUEPRINTS_DIR}/*/*/*.json`, { exclude: EXCLUDE })
    .filter((filePath) => !isPackageFile(filePath))
    .sort();
}

/**
 * The JSON files in `blueprints` that aren't at the path of a blueprint, other
 * than the packages' files. The CLI reads no blueprint from them.
 */
export function misplacedBlueprintFiles() {
  const placed = new Set(listBlueprintFiles());
  return fs
    .globSync(`${BLUEPRINTS_DIR}/**/*.json`, { exclude: EXCLUDE })
    .filter((filePath) => !placed.has(filePath) && !isPackageFile(filePath))
    .sort();
}

export function scopedFiles(scope?: string) {
  const files = listBlueprintFiles();
  if (scope === undefined) return files;
  const selected = files.filter(
    (file) =>
      idFromPath(file) === scope || idFromPath(file).startsWith(scope + "/"),
  );
  if (
    !selected.length ||
    !/^[a-z0-9-]+\/[a-z0-9-]+(?:\/[a-z0-9-]+)?$/.test(scope)
  )
    throw new Error("Unknown service or blueprint: " + scope);
  return selected;
}

export function readBlueprints(scope?: string): BlueprintFile[] {
  return scopedFiles(scope).map((filePath) => ({
    filePath,
    blueprint: readJson(filePath),
  }));
}

export async function writeBlueprint(filePath: string, blueprint: Blueprint) {
  fs.writeFileSync(
    filePath,
    await formatAs(filePath, JSON.stringify(blueprint)),
  );
}

/** The id that a blueprint file's path gives, such as `aws/cloudwatch-logs/log-group`. */
export function idFromPath(filePath: string) {
  return path
    .relative(BLUEPRINTS_DIR, filePath)
    .replace(/\.json$/, "")
    .split(path.sep)
    .join("/");
}
