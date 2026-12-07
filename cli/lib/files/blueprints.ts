import fs from "node:fs";
import path from "node:path";
import type { Blueprint } from "../../../schema/index.d.ts";
import { formatAs } from "../../utils/prettier.ts";
import { readJson } from "../../utils/json.ts";

const BLUEPRINTS_DIR = "blueprints";

export type BlueprintFile = { filePath: string; blueprint: Blueprint };

// A provider's directory is its package, such as
// `@notation/blueprints-cloudflare` in `blueprints/cloudflare`, or each of its
// services' directories is, such as `@notation/blueprints-aws-logs` in
// `blueprints/aws/logs`.
const EXCLUDE = [
  `${BLUEPRINTS_DIR}/**/dist/**`,
  `${BLUEPRINTS_DIR}/**/node_modules/**`,
];

// The JSON files of a package, in a provider's directory or a service's, that
// aren't blueprints.
const isPackageFile = (filePath: string) =>
  [2, 3].includes(
    path.relative(BLUEPRINTS_DIR, filePath).split(path.sep).length,
  ) && ["package.json", "tsconfig.json"].includes(path.basename(filePath));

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

export function readBlueprints(): BlueprintFile[] {
  return listBlueprintFiles().map((filePath) => ({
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

/** The id that a blueprint file's path gives, such as `aws/logs/log-group`. */
export function idFromPath(filePath: string) {
  return path
    .relative(BLUEPRINTS_DIR, filePath)
    .replace(/\.json$/, "")
    .split(path.sep)
    .join("/");
}
